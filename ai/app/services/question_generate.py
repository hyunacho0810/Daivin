import logging
import time
import random
import re
import uuid
from typing import List

from fastapi import HTTPException
from pydantic import ValidationError

from app.schemas.questions import GenerateReq, GenerateResp, Question
from app.services.llm_gemini import GeminiLLM
from app.services.rerank import rerank_with_exam_bank_mmr
from app.services.vector_store import ChromaVS

log = logging.getLogger(__name__)
_llm = GeminiLLM()

_EXAM_ID_RE = re.compile(r"exam:([A-Za-z0-9_\-]+)")

def _extract_exam_id(refs) -> str | None:
    if not refs:
        return None
    for tag in refs:
        try:
            if isinstance(tag, str):
                m = _EXAM_ID_RE.search(tag)
                if m:
                    return m.group(1)
            elif isinstance(tag, dict):
                val = tag.get("exam_id") or tag.get("id")
                if isinstance(val, str) and val:
                    return val
        except Exception:
            continue
    return None


def generate_questions(req: GenerateReq, vs: ChromaVS) -> GenerateResp:
    try:
        trace_id = str(uuid.uuid4())
        t_start = time.perf_counter()
        timings: dict[str, float] = {}
        counts: dict[str, int] = {}

        if req.interview_type == 0: # 직무
            target_resume = 4
            target_general = 2
            target_free = 2
            target_total = target_resume + target_general
        else:                      # 인성
            target_resume = 2
            target_general = 2
            target_free = 4
            target_total = target_resume + target_general

        # 1) LLM seed
        seed_dicts = _llm.generate_seed_questions(
            interview_type=req.interview_type,
            resume_text=req.resume_text,
            cd=req.cd,
            jd=req.jd,
            n=target_total,
            n_resume=target_resume,
            n_general=target_general,
        ) or []
        if not seed_dicts:
            raise HTTPException(status_code=502, detail="LLM returned no items.")
        timings["seed"] = time.perf_counter() - t_start
        counts["seed_items"] = len(seed_dicts)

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
        counts["stage1"] = len(stage1)

        # 1.5) LLM 없이 free=1 임베딩 다양성 기반 target_free개 선발
        t_free_early_start = time.perf_counter()
        free_pool = vs.get_free_questions(
            company_id=req.company_id,
            interview_type=req.interview_type,
            k=max(12, target_free * 6),
        ) or []
        if len(free_pool) < 6:
            more = vs.get_free_questions(
                company_id=req.company_id,
                interview_type=req.interview_type,
                k=max(16, target_free * 8)
            ) or []
            seen = {h.get("id") for h in free_pool}
            for h in more:
                if h.get("id") not in seen:
                    free_pool.append(h)
                    seen.add(h.get("id"))
                if len(free_pool) >= max(16, target_free * 8):
                    break
        free_pool = free_pool[:max(16, target_free * 8)]
        free_texts = [(h.get("text") or "").strip() for h in free_pool]
        diverse_idxs: list[int] = []
        if len(free_texts) >= 2:
            try:
                vecs = vs.embed_texts(free_texts)
            except Exception:
                vecs = []

            def _cos(a, b):
                try:
                    dot = sum(x * y for x, y in zip(a, b))
                    na = (sum(x * x for x in a)) ** 0.5 or 1e-12
                    nb = (sum(y * y for y in b)) ** 0.5 or 1e-12
                    return dot / (na * nb)
                except Exception:
                    return 0.0

            if vecs and len(vecs) == len(free_texts):
                # 1) 가장 멀리 떨어진 두 점(최소 유사도)부터 시작
                min_sim = 1.0
                best_pair = (0, 1)
                for i in range(len(vecs)):
                    for j in range(i + 1, len(vecs)):
                        sim = _cos(vecs[i], vecs[j])
                        if sim < min_sim:
                            min_sim = sim
                            best_pair = (i, j)
                diverse_idxs = [best_pair[0], best_pair[1]]
                # 2) 남은 것은 '선택 집합과의 최대 유사도'가 최소인 것을 순차 추가
                def _max_sim_to_selected(idx: int, selected: list[int]) -> float:
                    return max((_cos(vecs[idx], vecs[s]) for s in selected), default=0.0)
                while len(diverse_idxs) < min(target_free, len(free_texts)):
                    best_idx = None
                    best_score = 1.0
                    for cand in range(len(vecs)):
                        if cand in diverse_idxs:
                            continue
                        score = _max_sim_to_selected(cand, diverse_idxs)
                        if score < best_score:
                            best_score = score
                            best_idx = cand
                    if best_idx is None:
                        break
                    diverse_idxs.append(best_idx)
            else:
                diverse_idxs = random.sample(list(range(len(free_texts))), k=min(target_free, len(free_texts)))
        elif free_texts:
            diverse_idxs = [0]

        early_free_qs: List[Question] = []
        for idx in diverse_idxs[:target_free]:
            h = free_pool[idx]
            early_free_qs.append(
                Question(
                    text=(h.get("text") or "").strip(),
                    competency="기출 문제",
                    source_refs=[f"exam:{h.get('id')}"]
                )
            )
        timings["free_early_pick"] = time.perf_counter() - t_free_early_start
        counts["free_early"] = len(early_free_qs)

        # 2) 벡터DB 기반 MMR rerank
        reranked: List[Question] = rerank_with_exam_bank_mmr(
            drafts=stage1,
            company_id=req.company_id,
            interview_type=req.interview_type,
            final_k=target_total,
            k_per_draft=5,
            base_min_relevance=0.4,
            dynamic_percentile=60,
            vs=vs,
        )
        timings["rerank"] = time.perf_counter() - t_start - timings.get("seed", 0.0)
        if len(reranked) < target_total:
            reranked_ids = {id(q) for q in reranked}
            for q in stage1:
                if id(q) not in reranked_ids and len(reranked) < target_total:
                    reranked.append(q)
            if len(reranked) < target_total:
                raise HTTPException(status_code=502, detail=f"Not enough relevant items after rerank: {len(reranked)}/{target_total}")
        counts["reranked"] = len(reranked)

        # 3) polish 입력 준비 (+ is_free)
        t_build_polish_start = time.perf_counter()
        polish_in: list[dict] = []
        uid_to_refs: dict[str, List[str]] = {}
        for idx, q in enumerate(reranked[:target_total]):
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
                "is_free": False,
            })
            uid_to_refs[uid] = list(q.source_refs or [])
        for fidx, q in enumerate(early_free_qs):
            uid = f"f{fidx}"
            exam_id = _extract_exam_id(q.source_refs)
            exam_text = ""
            if exam_id:
                doc = vs.get_exam_by_id(exam_id)
                exam_text = (doc["text"] if doc else "") or ""
            polish_in.append({
                "uid": uid,
                "draft": q.text,
                "matched_exam": exam_text,
                # free 항목은 competency를 고정 라벨로 유지해 폴리시 단계에서 변경되지 않게힌트
                "competency": "기출 문제",
                "is_free": True,
            })
            uid_to_refs[uid] = list(q.source_refs or [])
        timings["build_polish_input"] = time.perf_counter() - t_build_polish_start
        counts["polish_in"] = len(polish_in)

        # 4) LLM polish (free 포함 정렬)
        target_mid = target_total + min(len(early_free_qs), target_free)
        polished = _llm.polish_questions(polish_in, target_n=target_mid, interview_type=req.interview_type)
        if len(polished) < target_mid:
            raise HTTPException(status_code=502, detail=f"Polish returned fewer items: {len(polished)}/{target_mid}")
        timings["polish"] = time.perf_counter() - t_build_polish_start - timings.get("build_polish_input", 0.0)
        counts["polished"] = len(polished)

        # 5) uid 매핑 복원 (정렬 유지)
        final_items: List[Question] = []
        p_errors = []
        for i, it in enumerate(polished):
            try:
                uid = (it.get("uid") or "").strip()
                text = (it.get("text") or "").strip()
                comp = (it.get("competency") or "기본").strip()
                # free 항목의 competency는 항상 고정
                if uid.startswith("f"):
                    comp = "기출 문제"
                if not uid or not text:
                    raise ValueError("uid/text missing")
                final_items.append(
                    Question(text=text, competency=comp, source_refs=uid_to_refs.get(uid, []))
                )
            except (ValidationError, ValueError) as ve:
                p_errors.append(f"final item#{i}: {ve}")
        if p_errors:
            raise HTTPException(status_code=502, detail=f"Polish output invalid: {p_errors[:3]}{' ...' if len(p_errors)>3 else ''}")

        # 6) 앞뒤로 자기소개/마무리 추가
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
        final_with_extras = [intro_q] + final_items + [closing_q]

        counts["final_total"] = len(final_with_extras)
        timings["total"] = time.perf_counter() - t_start
        log.info("qgen[%s] timings=%s counts=%s", trace_id, timings, counts)

        return GenerateResp(stage1=reranked[:target_total], final=final_with_extras)

    except HTTPException:
        raise
    except ValidationError as e:
        errs = e.errors(include_input=False, include_url=False)
        raise HTTPException(status_code=422, detail=errs)
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        log.exception("Unhandled error in question_generate.generate_questions: %s", e)
        raise HTTPException(status_code=500, detail="서버 내부 오류")


