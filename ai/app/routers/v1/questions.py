# app/routers/v1/questions.py (핵심 부분 교체/추가)
import logging
import random
import re
from typing import List

from fastapi import APIRouter, HTTPException, Request, Depends
from pydantic import ValidationError

from app.schemas.questions import GenerateReq, GenerateResp, Question
from app.services.llm_provider import get_llm_provider
from app.services.rerank import rerank_with_exam_bank_mmr
from app.services.vector_store import ChromaVS

log = logging.getLogger(__name__)
router = APIRouter(prefix="/v1/questions", tags=["questions"])
_llm = get_llm_provider()


def get_vs(request: Request) -> ChromaVS:
    vs = getattr(request.app.state, "vs", None)
    if vs is None:
        vs = ChromaVS()
        request.app.state.vs = vs
    return vs

_EXAM_ID_RE = re.compile(r"exam:([A-Za-z0-9_\-]+)")

def _extract_exam_id(refs: List[str]) -> str | None:
    for tag in refs or []:
        m = _EXAM_ID_RE.search(tag)
        if m:
            return m.group(1)
    return None


@router.post("/generate", response_model=GenerateResp)
def generate(req: GenerateReq, vs: ChromaVS = Depends(get_vs)):
    try:
        # 목표 분포: 1(자기소개) + 4(자소서) + 2(일반) + 2(free) + 1(마무리) = 10
        target_resume = 4
        target_general = 2
        target_free = 2
        target_total = target_resume + target_general

        # 1) LLM seed - 단일 프롬프트로 섞어서 생성
        seed_mixed = _llm.generate_seed_questions(
            interview_type=req.interview_type,
            resume_text=req.resume_text,
            cd=req.cd,
            jd=req.jd,
            n=target_total,
            n_resume=target_resume,
            n_general=target_general,
        )
        seed_dicts = seed_mixed or []
        if not seed_dicts:
            raise HTTPException(status_code=502, detail="LLM returned no items.")

        print(f"LLM seed 생성: {len(seed_dicts)}개 (목표: 자소서 {target_resume}, 일반 {target_general})")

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
            interview_type=req.interview_type,
            final_k=target_total,
            k_per_draft=5,  # 기존 3에서 5로 증가 (더 많은 관련 질문 검색)
            min_relevance=0.4,  # 기존 0.5에서 0.4로 낮춤 (더 많은 후보 허용)
            vs=vs,
        )
        
        # Fallback: rerank 결과가 부족하면 원본 질문들로 보완
        if len(reranked) < target_total:
            print(f"Rerank 결과 부족: {len(reranked)}/{target_total}, 원본 질문들로 보완")
            # 원본 질문들 중에서 rerank에 포함되지 않은 것들 추가
            reranked_ids = {id(q) for q in reranked}
            for q in stage1:
                if id(q) not in reranked_ids and len(reranked) < target_total:
                    reranked.append(q)
            
            # 여전히 부족하면 에러 발생
            if len(reranked) < target_total:
                raise HTTPException(status_code=502, detail=f"Not enough relevant items after rerank: {len(reranked)}/{target_total}")
        
        print(f"rerank 완료: {len(reranked)}개 선택 (후보: {len(stage1)}개)")

        # 3) polish 입력 준비: draft + matched_exam 원문 + uid
        polish_in: list[dict] = []
        uid_to_refs: dict[str, List[str]] = {}
        for idx, q in enumerate(reranked):
            uid = f"q{idx}"
            exam_id = _extract_exam_id(q.source_refs)
            exam_text = ""
            if exam_id:
                doc = vs.get_exam_by_id(exam_id)
                exam_text = (doc["text"] if doc else "") or ""
            polish_in.append({
                "uid": uid,
                "draft": q.text,
                "matched_exam": exam_text,
                "competency": q.competency,
            })
            uid_to_refs[uid] = list(q.source_refs or [])

        # 4) LLM polish (draft + matched_exam)
        polished = _llm.polish_questions(polish_in, target_n=target_total, interview_type=req.interview_type)
        if len(polished) < target_total:
            raise HTTPException(status_code=502, detail=f"Polish returned fewer items: {len(polished)}/{target_total}")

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

        # 6) free=1 기출 2개 후보 추출 (RAG에서 중복된 exam 제외, 점진적 완화)
        free_hits = vs.get_free_questions(
            company_id=req.company_id,
            interview_type=req.interview_type,
            k=5,
        )
        # RAG로 이미 참조된 exam은 제외
        used_exam_ids = set()
        for q in final_items:
            ex = _extract_exam_id(q.source_refs)
            if ex:
                used_exam_ids.add(ex)
        free_candidates: List[dict] = [h for h in free_hits if h.get("id") not in used_exam_ids]
        if len(free_candidates) < 5:
            # 부족하면 필터를 완화해서 추가 수집
            more = vs.get_free_questions(company_id=req.company_id, interview_type=req.interview_type, k=8)
            for h in more:
                if h.get("id") not in used_exam_ids and h not in free_candidates:
                    free_candidates.append(h)
                if len(free_candidates) >= 5:
                    break

        # free 후보를 최대 5개로 제한하여 폴리시 선택 단계로 전달
        free_candidates = free_candidates[:5]
        free_qs: List[Question] = []
        for h in free_candidates:
            free_qs.append(Question(text=h.get("text", "").strip(), competency="기본", source_refs=[f"exam:{h.get('id')}"]))

        # 7) 자기소개/마무리 질문 추가하여 총 10개 구성
        intro_q = Question(
            text="간단한 자기소개를 해주세요.",
            competency="기본",
            source_refs=[],
        )
        closing_q = Question(
            text="면접을 마무리하며 마지막으로 하고 싶은 말이 있나요?",
            competency="기본",
            source_refs=[],
        )
        # 순서: 1) 자기소개 2) 자소서/일반(폴리시드) 6개 3) free 후보 5개 중 LLM/휴리스틱 2개 4) 마무리
        polished_limited = final_items[:target_total]
        # 후보 순서를 무작위로 섞어 반복 선정을 줄임
        if len(free_qs) > 1:
            random.shuffle(free_qs)
        free_candidates_texts = [q.text for q in free_qs]
        picked_idx = _llm.pick_free_questions(
            final_so_far=[q.text for q in polished_limited],
            candidates=free_candidates_texts,
            target_n=target_free,
            interview_type=req.interview_type,
        )
        picked_free = [free_qs[i] for i in picked_idx if 0 <= i < len(free_qs)]
        final_with_extras = [intro_q] + polished_limited + picked_free + [closing_q]

        return GenerateResp(stage1=reranked[:target_total], final=final_with_extras)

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
