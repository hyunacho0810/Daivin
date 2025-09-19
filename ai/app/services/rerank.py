import logging
from typing import List, Optional
import math
from app.schemas.questions import Question
from app.services.vector_store import ChromaVS

log = logging.getLogger(__name__)


def _sim_from_distance(distance: float) -> float:
    return max(0.0, 1.0 - float(distance))

def _cosine_sim(a: list[float], b: list[float]) -> float:
    dot = sum(x*y for x, y in zip(a, b))
    na = math.sqrt(sum(x*x for x in a)) or 1e-12
    nb = math.sqrt(sum(y*y for y in b)) or 1e-12
    return dot / (na * nb)

def _preview(s: str, max_len: int = 120) -> str:
    s = (s or "").replace("\n", " ").strip()
    if len(s) > max_len:
        s = s[:max_len - 1] + "…"
    # 따옴표가 섞여도 한 줄로 안전하게
    return s.replace('"', "'")

def rerank_with_exam_bank_mmr(
    drafts: List[Question],
    company_id: str,
    interview_type: int,
    k_per_draft: int = 3,
    final_k: int = 6,
    lambda_relevance: float = 0.7,
    min_relevance: float = 0.5,
    *,
    vs: ChromaVS,
) -> List[Question]:
    if not drafts:
        return []

    rel_scores: list[float] = []
    best_hit_ids: list[Optional[str]] = []
    best_hit_texts: list[Optional[str]] = []
    best_hit_dists: list[Optional[float]] = []

    # 1) 관련성: 기출과의 최고 유사도 + 원문 보관
    for q in drafts:
        # 역량(competency) 필터 제거: 더 넓은 후보군에서 유사도 기반으로 선택
        filters = {
            "company_id": company_id,
            "interview_type": int(interview_type),
        }

        hits = vs.search_exam_bank(
            query=q.text,
            filters=filters,
            k=k_per_draft,
        )

        log.info(f"검사중: '{_preview(q.text, 40)}...' | hits={len(hits)}")

        if hits:
            cand = []
            for h in hits:
                dist = float(h["distance"]) if h.get("distance") is not None else 1.0
                base = _sim_from_distance(dist)
                cand.append((base, dist, h["id"], h.get("text", "")))
            best = max(cand, key=lambda x: x[0])
            rel_scores.append(best[0])
            best_hit_ids.append(best[2])
            best_hit_texts.append(best[3])
            best_hit_dists.append(best[1])
        else:
            rel_scores.append(0.0)
            best_hit_ids.append(None)
            best_hit_texts.append(None)
            best_hit_dists.append(None)

    # 2) 다양성: draft 간 코사인
    vecs = vs.embed_texts([q.text for q in drafts])
    n = len(drafts)

    # 3) MMR
    selected: list[int] = []
    candidate_idx = {i for i in range(n) if rel_scores[i] >= min_relevance}
    
    # Fallback: 후보가 부족하면 임계값을 점진적으로 낮춰서 더 많은 후보 확보
    if not candidate_idx:
        for threshold in [0.2, 0.1, 0.05, 0.0]:
            candidate_idx = {i for i in range(n) if rel_scores[i] >= threshold}
            if candidate_idx:
                log.warning(f"Fallback: min_relevance를 {threshold}로 낮춰서 {len(candidate_idx)}개 후보 확보")
                break
        if not candidate_idx:
            return []

    while candidate_idx and len(selected) < final_k:
        best_idx = None
        best_score = -1e9
        for i in candidate_idx:
            sim_to_sel = max((_cosine_sim(vecs[i], vecs[j]) for j in selected), default=0.0)
            mmr = lambda_relevance * rel_scores[i] - (1 - lambda_relevance) * sim_to_sel
            if mmr > best_score:
                best_score, best_idx = mmr, i
        if best_idx is not None:
            selected.append(best_idx)
            candidate_idx.remove(best_idx)
        else:
            # 더 이상 선택할 후보가 없는 경우
            break

    # 4) 결과: source_refs에 id+sim+원문 프리뷰 기록 (단, 점수가 너무 낮으면 제외)
    result: List[Question] = []
    for i in selected:
        q = drafts[i]
        if best_hit_ids[i] is not None and rel_scores[i] > 0.3: # 최종적으로 낮은 점수(0.3)는 배제
            refs = list(q.source_refs or [])
            sim = rel_scores[i]
            dist = best_hit_dists[i] if best_hit_dists[i] is not None else 1.0
            prev = _preview(best_hit_texts[i] or "")
            refs.append(f'exam:{best_hit_ids[i]} | sim={sim:.3f} | dist={dist:.3f} | "{prev}"')
            q.source_refs = refs
        else:
            q.source_refs = [] # 매칭이 부적절하다고 판단되면 참조를 비움
        result.append(q)

    return result
