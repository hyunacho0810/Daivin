# app/routers/v1/questions.py (핵심 부분 교체/추가)
import logging
import re
from typing import List

from fastapi import APIRouter, HTTPException
from pydantic import ValidationError

from app.schemas.questions import GenerateReq, GenerateResp, Question
from app.services.llm_provider import get_llm_provider
from app.services.rerank import rerank_with_exam_bank_mmr
from app.services.vector_store import ChromaVS

log = logging.getLogger(__name__)
router = APIRouter(prefix="/v1/questions", tags=["questions"])
_llm = get_llm_provider()
_vs = ChromaVS()

_EXAM_ID_RE = re.compile(r"exam:([A-Za-z0-9_\-]+)")

def _extract_exam_id(refs: List[str]) -> str | None:
    for tag in refs or []:
        m = _EXAM_ID_RE.search(tag)
        if m:
            return m.group(1)
    return None


@router.post("/generate", response_model=GenerateResp)
def generate(req: GenerateReq):
    try:
        # 1) LLM seed - 더 많은 질문 생성으로 선택의 폭 확대
        seed_count = max(req.n_drafts * 2, 6)  # 최소 6개, 요청 개수의 2배
        seed_dicts = _llm.generate_seed_questions(
            panel=req.panel,
            resume_text=req.resume_text,
            summary_text=req.summary_text,
            n=seed_count,
        )
        if not seed_dicts:
            raise HTTPException(status_code=502, detail="LLM returned no items.")

        print(f"LLM seed 생성: {len(seed_dicts)}개 (요청: {req.n_drafts}개)")

        stage1: List[Question] = []
        errors = []
        for i, d in enumerate(seed_dicts):
            try:
                text = (d.get("text") or "").strip()
                comp = (d.get("competency") or "기본").strip()
                if not text:
                    raise ValueError("text missing/empty")
                stage1.append(Question(text=text, competency=comp, source_refs=[]))
            except (ValidationError, ValueError) as ve:
                errors.append(f"seed item#{i}: {ve}")
        if errors:
            raise HTTPException(status_code=502, detail=f"LLM output schema invalid: {errors[:3]}{' ...' if len(errors)>3 else ''}")

        # 2) 벡터DB 기반 MMR rerank → 이 시점에 stage1 질문마다 source_refs에 exam 태그가 들어감
        # 더 많은 후보에서 선택하도록 파라미터 조정
        reranked: List[Question] = rerank_with_exam_bank_mmr(
            drafts=stage1,
            company_id=req.company_id,
            job_id=req.job_id,
            panel=req.panel,
            final_k=req.n_drafts,
            k_per_draft=5,  # 기존 3에서 5로 증가 (더 많은 관련 질문 검색)
            min_relevance=0.4,  # 기존 0.5에서 0.4로 낮춤 (더 많은 후보 허용)
        )
        
        # Fallback: rerank 결과가 부족하면 원본 질문들로 보완
        if len(reranked) < req.n_drafts:
            print(f"Rerank 결과 부족: {len(reranked)}/{req.n_drafts}, 원본 질문들로 보완")
            # 원본 질문들 중에서 rerank에 포함되지 않은 것들 추가
            reranked_ids = {id(q) for q in reranked}
            for q in stage1:
                if id(q) not in reranked_ids and len(reranked) < req.n_drafts:
                    reranked.append(q)
            
            # 여전히 부족하면 에러 발생
            if len(reranked) < req.n_drafts:
                raise HTTPException(status_code=502, detail=f"Not enough relevant items after rerank: {len(reranked)}/{req.n_drafts}")
        
        print(f"rerank 완료: {len(reranked)}개 선택 (후보: {len(stage1)}개)")

        # 3) polish 입력 준비: draft + matched_exam 원문 + uid
        polish_in: list[dict] = []
        uid_to_refs: dict[str, List[str]] = {}
        for idx, q in enumerate(reranked):
            uid = f"q{idx}"
            exam_id = _extract_exam_id(q.source_refs)
            exam_text = ""
            if exam_id:
                doc = _vs.get_exam_by_id(exam_id)
                exam_text = (doc["text"] if doc else "") or ""
            polish_in.append({
                "uid": uid,
                "draft": q.text,
                "matched_exam": exam_text,
                "competency": q.competency,
            })
            uid_to_refs[uid] = list(q.source_refs or [])

        # 4) LLM polish (draft + matched_exam)
        polished = _llm.polish_questions(polish_in, target_n=req.n_drafts)
        if len(polished) < req.n_drafts:
            raise HTTPException(status_code=502, detail=f"Polish returned fewer items: {len(polished)}/{req.n_drafts}")

        # 5) uid로 source_refs 재부착
        final_items: List[Question] = []
        p_errors = []
        for i, it in enumerate(polished):
            try:
                uid = (it.get("uid") or "").strip()
                text = (it.get("text") or "").strip()
                comp = (it.get("competency") or "기본").strip()
                if not uid or not text:
                    raise ValueError("uid/text missing")
                final_items.append(
                    Question(text=text, competency=comp, source_refs=uid_to_refs.get(uid, []))
                )
            except (ValidationError, ValueError) as ve:
                p_errors.append(f"final item#{i}: {ve}")
        if p_errors:
            raise HTTPException(status_code=502, detail=f"Polish output invalid: {p_errors[:3]}{' ...' if len(p_errors)>3 else ''}")

        return GenerateResp(stage1=reranked[:req.n_drafts], final=final_items[:req.n_drafts+1])

    except HTTPException:
        raise
    except ValidationError as e:
        errs = e.errors(include_input=False, include_url=False)
        raise HTTPException(status_code=422, detail=errs)
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        log.exception("Unhandled error in /v1/questions/generate: %s", e)
        raise HTTPException(status_code=500, detail="서버 내부 오류")
