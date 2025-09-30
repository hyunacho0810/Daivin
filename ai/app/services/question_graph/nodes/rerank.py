import logging
import math
from functools import lru_cache
from typing import List, Optional, Dict, Tuple

import numpy as np
from fastapi import HTTPException

from app.schemas.questions import Question
from app.services.question_graph.state import QGenState
from app.services.question_graph.vector_store import ChromaVS, get_vs

log = logging.getLogger(__name__)


# -------- 전처리/유틸 --------
_HONORIFICS = (
    "지원자께서는", "지원자께서", "설명해 주십시오", "설명하십시오", "말씀해 주시겠습니까",
    "말씀해 주세요", "생각하시나요", "생각하십니까", "소개해 주세요", "소개해 주십시오",
)


def _strip_boilerplate(s: str) -> str:
    s = (s or "").replace("\n", " ").strip()
    for tok in _HONORIFICS:
        s = s.replace(tok, "")
    return " ".join(s.split())


def _preview(s: str, max_len: int = 120) -> str:
    s = (s or "").replace("\n", " ").strip()
    if len(s) > max_len:
        s = s[: max_len - 1] + "…"
    return s.replace('"', "'")


def _cosine_sim(a: List[float], b: List[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a)) or 1e-12
    nb = math.sqrt(sum(y * y for y in b)) or 1e-12
    return dot / (na * nb)


def _jaccard(a: str, b: str) -> float:
    sa = set(_strip_boilerplate(a).split())
    sb = set(_strip_boilerplate(b).split())
    if not sa or not sb:
        return 0.0
    return len(sa & sb) / len(sa | sb)


def _distance_to_similarity(distance: float, distance_type: str = "cosine") -> float:
    d = float(distance)
    if distance_type == "cosine":
        return max(0.0, 1.0 - d)
    elif distance_type == "euclidean":
        cos_approx = 1.0 - (d * d) / 2.0
        return max(0.0, min(1.0, cos_approx))
    elif distance_type == "ip":
        return max(0.0, min(1.0, d))
    return 0.0


# -------- 임베딩 캐싱 --------
@lru_cache(maxsize=4096)
def _embed_one_cached(vs_id: int, text: str) -> Tuple[float, ...]:
    vec = vs_registry[vs_id].embed_texts([text])[0]  # type: ignore[index]
    return tuple(float(x) for x in vec)


vs_registry: Dict[int, ChromaVS] = {}


def _rerank_with_exam_bank_mmr(
    drafts: List[Question],
    company_id: str,
    interview_type: int,
    *,
    vs: ChromaVS,
    # 검색/관련성
    k_per_draft: int = 25,
    k_fuse: int = 5,
    distance_type: str = "cosine",
    # 첨부할 기출 수
    attach_top_k_exams: int = 2,
    # 선택/다양성(MMR)
    final_k: int = 6,
    lambda_relevance: float = 0.7,
    alpha_overlap: float = 0.3,
    # 컷오프
    base_min_relevance: float = 0.5,
    dynamic_percentile: int = 60,
    # 정책
    exclude_generic: bool = True,
) -> List[Question]:
    if not drafts:
        return []

    vs_id = id(vs)
    vs_registry[vs_id] = vs

    rel_scores: List[float] = []
    exam_refs_per_draft: List[List[Dict]] = []

    for q in drafts:
        filters = {
            "company_id": company_id,
            "interview_type": int(interview_type),
        }
        hits = vs.search_exam_bank(query=q.text, filters=filters, k=k_per_draft)

        log.info(f"[search] '{_preview(q.text, 48)}' -> hits={len(hits)}")

        if not hits:
            rel_scores.append(0.0)
            exam_refs_per_draft.append([])
            continue

        cands = []
        for h in hits:
            dist = float(h.get("distance", 1.0))
            sim = _distance_to_similarity(dist, distance_type=distance_type)
            cands.append((sim, dist, h.get("id"), h.get("text", "")))

        cands.sort(key=lambda x: x[0], reverse=True)

        fuse_k = min(k_fuse, len(cands))
        rel = 0.0
        picked = None
        for rank, (sim, dist, hit_id, hit_text) in enumerate(cands[:fuse_k], start=1):
            rel += sim / (rank + 60)
            if rank == 1:
                picked = (sim, dist, hit_id, hit_text)

        rel_scores.append(rel)
        # 상위 attach_top_k_exams 개의 기출을 첨부용으로 저장
        top_k = min(max(attach_top_k_exams, 0), len(cands))
        refs: List[Dict] = []
        for rnk, (sim_r, dist_r, hit_id_r, hit_text_r) in enumerate(cands[:top_k], start=1):
            refs.append(
                {
                    "id": hit_id_r,
                    "sim_top1" if rnk == 1 else f"sim_top{rnk}": float(sim_r),
                    "dist_top1" if rnk == 1 else f"dist_top{rnk}": float(dist_r),
                    "preview": _preview(hit_text_r or ""),
                    "rank": rnk,
                }
            )
        exam_refs_per_draft.append(refs)

    r = np.asarray(rel_scores, dtype=float)
    if len(r) and r.max() > r.min():
        r = (r - r.min()) / (r.ptp() + 1e-12)
    rel_scores = r.tolist()

    clean_texts = [q.text for q in drafts]
    vecs = vs.embed_texts(clean_texts)
    for i, t in enumerate(clean_texts):
        try:
            _ = _embed_one_cached(vs_id, t)
        except Exception:
            pass

    n = len(drafts)

    dyn_thr = float(np.percentile(rel_scores, dynamic_percentile)) if rel_scores else 0.0
    thr = max(base_min_relevance, dyn_thr)

    candidate_idx = {i for i, s in enumerate(rel_scores) if s >= thr}
    if not candidate_idx:
        for fallback_thr in [0.2, 0.1, 0.05, 0.0]:
            candidate_idx = {i for i, s in enumerate(rel_scores) if s >= fallback_thr}
            if candidate_idx:
                log.warning(f"[fallback] min_relevance->{fallback_thr}, candidates={len(candidate_idx)}")
                break
        if not candidate_idx:
            log.error("[abort] no candidates")
            return []

    selected: List[int] = []

    def _diversity_sim(i: int, j: int) -> float:
        cos = _cosine_sim(vecs[i], vecs[j])
        jac = _jaccard(drafts[i].text, drafts[j].text)
        return (1 - alpha_overlap) * cos + alpha_overlap * jac

    while candidate_idx and len(selected) < final_k:
        best_idx = None
        best_mmr = -1e9
        for i in candidate_idx:
            max_sim_to_sel = 0.0
            for j in selected:
                max_sim_to_sel = max(max_sim_to_sel, _diversity_sim(i, j))
            mmr = lambda_relevance * rel_scores[i] - (1 - lambda_relevance) * max_sim_to_sel
            if mmr > best_mmr:
                best_mmr = mmr
                best_idx = i
        if best_idx is None:
            break
        selected.append(best_idx)
        candidate_idx.remove(best_idx)

    result: List[Question] = []
    for i in selected:
        q = drafts[i]
        is_generic = any(key in q.text for key in ("자기소개", "성격", "마지막", "하고 싶은 말"))
        refs_for_q = exam_refs_per_draft[i] if i < len(exam_refs_per_draft) else []

        if exclude_generic and is_generic:
            q.source_refs = []
        elif refs_for_q and rel_scores[i] > 0.30:
            refs_out = list(q.source_refs or [])
            for r in refs_for_q:
                enriched = dict(r)
                enriched["sim_fused"] = float(rel_scores[i])
                refs_out.append(enriched)
            q.source_refs = refs_out
        else:
            q.source_refs = []

        result.append(q)

    if result:
        sel_scores = [rel_scores[i] for i in selected]
        log.info(
            "[mmr] selected=%d | rel(min/med/max)=%.3f/%.3f/%.3f | thr(base/dyn/final)=%.3f/%.3f/%.3f",
            len(selected),
            float(np.min(sel_scores)),
            float(np.median(sel_scores)),
            float(np.max(sel_scores)),
            base_min_relevance,
            dyn_thr,
            thr,
        )
    else:
        log.warning("[mmr] nothing selected")

    return result


def _select_exam_topk_mmr_from_drafts(
    drafts: List[Question],
    company_id: str,
    interview_type: int,
    *,
    vs: ChromaVS,
    # 검색/관련성 집계
    k_per_draft: int = 25,
    k_fuse: int = 5,
    distance_type: str = "cosine",
    # 선택/다양성(MMR)
    final_k: int = 2,
    lambda_relevance: float = 0.7,
    alpha_overlap: float = 0.3,
) -> List[Question]:
    if not drafts:
        return []

    filters = {
        "company_id": company_id,
        "interview_type": int(interview_type),
    }

    # 1) 각 draft로 기출 후보 수집 및 유사도 융합 점수
    cand_map: Dict[str, Dict] = {}
    for q in drafts:
        hits = vs.search_exam_bank(query=q.text, filters=filters, k=k_per_draft)
        if not hits:
            continue
        # 유사도 계산 및 상위 k_fuse 가중합
        cands = []
        for h in hits:
            dist = float(h.get("distance", 1.0))
            sim = _distance_to_similarity(dist, distance_type=distance_type)
            cands.append((sim, h))
        cands.sort(key=lambda x: x[0], reverse=True)

        fuse_k = min(k_fuse, len(cands))
        for rank, (sim, h) in enumerate(cands[:fuse_k], start=1):
            cid = str(h.get("id"))
            entry = cand_map.get(cid)
            if not entry:
                entry = {
                    "id": cid,
                    "text": (h.get("text") or "").strip(),
                    "meta": h.get("meta") or {},
                    "score": 0.0,
                }
                cand_map[cid] = entry
            entry["score"] += float(sim) / (rank + 60)

    if not cand_map:
        return []

    # 2) 후보 텍스트 임베딩 → 다양성 계산 준비
    cand_items = list(cand_map.values())
    texts = [it["text"] for it in cand_items]
    try:
        vecs = vs.embed_texts(texts)
    except Exception:
        vecs = [[0.0] for _ in texts]

    def _diversity_sim(i: int, j: int) -> float:
        try:
            cos = _cosine_sim(vecs[i], vecs[j])
        except Exception:
            cos = 0.0
        jac = _jaccard(texts[i], texts[j])
        return (1 - alpha_overlap) * cos + alpha_overlap * jac

    # 3) MMR로 최종 기출 Top-K 선택
    selected: List[int] = []
    remaining = set(range(len(cand_items)))
    while remaining and len(selected) < final_k:
        best_idx = None
        best_mmr = -1e9
        for i in remaining:
            rel = float(cand_items[i]["score"])  # 융합 관련성
            max_sim = 0.0
            for j in selected:
                max_sim = max(max_sim, _diversity_sim(i, j))
            mmr = lambda_relevance * rel - (1 - lambda_relevance) * max_sim
            if mmr > best_mmr:
                best_mmr = mmr
                best_idx = i
        if best_idx is None:
            break
        selected.append(best_idx)
        remaining.remove(best_idx)

    # 4) Question 변환 (competency 메타 사용, 기본은 "기출 문제")
    out: List[Question] = []
    for i in selected:
        it = cand_items[i]
        comp = str((it.get("meta") or {}).get("competency") or "기출 문제").strip()
        out.append(
            Question(
                text=it["text"],
                competency=comp,
                source_refs=[f"exam:{it['id']}"]
            )
        )

    log.info("[exam-topk-mmr] selected=%d out of %d candidates", len(out), len(cand_items))
    return out


def node_rerank(state: QGenState) -> QGenState:
    req = state["req"]
    vs = get_vs()
    counts = state.get("counts", {})

    # 인터뷰 타입이 0/1이 아니면 rerank 단계를 건너뜁니다.
    try:
        itype = int(req.interview_type)
    except Exception:
        itype = -1
    if itype not in (0, 1):
        state.update({"reranked": state.get("stage1", []), "counts": counts})
        return state

    # 원래 로직으로 복원: 생성 질문을 관련성+MMR로 선별하되, 각 질문에는 기출 Top-2를 첨부
    reranked: List[Question] = _rerank_with_exam_bank_mmr(
        drafts=state.get("stage1", []),
        company_id=req.company_id,
        interview_type=req.interview_type,
        vs=vs,
        k_per_draft=10,
        k_fuse=5,
        attach_top_k_exams=2,
        final_k=state["target_total"],
        base_min_relevance=0.4,
        dynamic_percentile=60,
    )
    if len(reranked) < state["target_total"]:
        # 부족하면 stage1에서 보충하되, 첨부 로직은 생략(다음 단계에서 matched_exam 없이 진행)
        reranked_ids = {id(q) for q in reranked}
        for q in state.get("stage1", []):
            if id(q) not in reranked_ids and len(reranked) < state["target_total"]:
                q.source_refs = []
                reranked.append(q)
        if len(reranked) < state["target_total"]:
            raise HTTPException(status_code=502, detail=f"Not enough relevant items after rerank: {len(reranked)}/{state['target_total']}")
    counts["reranked"] = len(reranked)

    state.update({"reranked": reranked, "counts": counts})
    return state


