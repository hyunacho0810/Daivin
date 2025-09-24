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
    best_refs: List[Optional[Dict]] = []

    for q in drafts:
        filters = {
            "company_id": company_id,
            "interview_type": int(interview_type),
        }
        hits = vs.search_exam_bank(query=q.text, filters=filters, k=k_per_draft)

        log.info(f"[search] '{_preview(q.text, 48)}' -> hits={len(hits)}")

        if not hits:
            rel_scores.append(0.0)
            best_refs.append(None)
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
        if picked:
            sim, dist, hit_id, hit_text = picked
            best_refs.append(
                {
                    "id": hit_id,
                    "sim_top1": float(sim),
                    "dist_top1": float(dist),
                    "preview": _preview(hit_text or ""),
                }
            )
        else:
            best_refs.append(None)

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
        ref = best_refs[i]

        if exclude_generic and is_generic:
            q.source_refs = []
        elif ref and rel_scores[i] > 0.30:
            refs = list(q.source_refs or [])
            refs.append(
                {
                    "id": ref["id"],
                    "sim_fused": float(rel_scores[i]),
                    "sim_top1": float(ref["sim_top1"]),
                    "dist_top1": float(ref["dist_top1"]),
                    "preview": ref["preview"],
                }
            )
            q.source_refs = refs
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

    reranked: List[Question] = _rerank_with_exam_bank_mmr(
        drafts=state["stage1"],
        company_id=req.company_id,
        interview_type=req.interview_type,
        final_k=state["target_total"],
        k_per_draft=5,
        base_min_relevance=0.4,
        dynamic_percentile=60,
        vs=vs,
    )
    if len(reranked) < state["target_total"]:
        reranked_ids = {id(q) for q in reranked}
        for q in state["stage1"]:
            if id(q) not in reranked_ids and len(reranked) < state["target_total"]:
                reranked.append(q)
        if len(reranked) < state["target_total"]:
            raise HTTPException(status_code=502, detail=f"Not enough relevant items after rerank: {len(reranked)}/{state['target_total']}")
    counts["reranked"] = len(reranked)

    state.update({"reranked": reranked, "counts": counts})
    return state


