# app/services/rerank.py
from typing import List, Optional
import math
from app.schemas.questions import Question
from app.services.vector_store import ChromaVS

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

def _normalize_query(text: str) -> str:
    """불필요한 관용구/격식 표현 제거로 검색어를 간결화"""
    if not text:
        return ""
    t = text.strip()
    for pat in [
        "설명해 주십시오", "설명해 주시겠습니까", "말씀해 주십시오", "말씀해 주시겠습니까",
        "구체적으로", "구체적인", "경험이 있다면", "사례를 들어", "있나요", "있습니까",
        "어떻게", "무엇", "어떤", "해주세요", "해 주세요",
    ]:
        t = t.replace(pat, "").strip()
    return t

def _token_overlap(a: str, b: str) -> float:
    """간단 토큰 겹침 비율(Jaccard)"""
    if not a or not b:
        return 0.0
    tok_a = set(a.replace(',', ' ').replace('"', ' ').split())
    tok_b = set(b.replace(',', ' ').replace('"', ' ').split())
    if not tok_a or not tok_b:
        return 0.0
    inter = len(tok_a & tok_b)
    union = len(tok_a | tok_b)
    return inter / union if union else 0.0

def _meta_bonus(meta: dict, *, company_id: str, job_id: str, interview_type: int) -> float:
    """메타 일치 보너스(과도하지 않게 소량)"""
    if not isinstance(meta, dict):
        return 0.0
    bonus = 0.0
    if str(meta.get('company_id', '')) == str(company_id):
        bonus += 0.05
    mj = str(meta.get('job_id', ''))
    if mj == str(job_id) or mj == 'common':
        bonus += 0.05
    try:
        it = int(meta.get('interview_type'))
    except Exception:
        it = None
    if it is not None and it == int(interview_type):
        bonus += 0.03
    # 선택적으로 역량 일치도(있을 때만)
    if meta.get('competency'):
        bonus += 0.02
    return bonus

def rerank_with_exam_bank_mmr(
    drafts: List[Question],
    company_id: str,
    job_id: str,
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
    # 필터 단계적 완화: 엄격 → 점진적 완화
    filter_candidates = [
        {"company_id": company_id, "interview_type": int(interview_type)},
        {"company_id": company_id},
        {"interview_type": int(interview_type)},
        {},
    ]

    for q in drafts:
        q_norm = _normalize_query(q.text)
        hits = []
        for f in filter_candidates:
            try:
                hits = vs.search_exam_bank(
                    query=q_norm or q.text,
                    # free도 포함하여 검색 허용
                    filters=f,
                    k=k_per_draft,
                )
            except Exception:
                hits = []
            if hits:
                break

        print(f"검사중: '{(q_norm or q.text)[:40]}...' | hits={len(hits)}")

        if hits:
            # 순수 임베딩 기반 유사도만 사용하여 스코어 계산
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
        # 임계값을 0.1씩 낮춰가며 후보 찾기
        for threshold in [0.2, 0.1, 0.05, 0.0]:
            candidate_idx = {i for i in range(n) if rel_scores[i] >= threshold}
            if candidate_idx:
                print(f"Fallback: min_relevance를 {threshold}로 낮춰서 {len(candidate_idx)}개 후보 확보")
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
        selected.append(best_idx)
        candidate_idx.remove(best_idx)

    # 4) 결과: source_refs에 id+sim+원문 프리뷰 기록
    result: List[Question] = []
    for i in selected:
        q = drafts[i]
        if best_hit_ids[i] is not None:
            refs = list(q.source_refs or [])
            sim = rel_scores[i]
            dist = best_hit_dists[i] if best_hit_dists[i] is not None else 1.0
            prev = _preview(best_hit_texts[i] or "")
            # 예: exam:e4 | sim=0.812 | dist=0.188 | "최근에 해결한 기술적 난제를 설명하고…"
            refs.append(f'exam:{best_hit_ids[i]} | sim={sim:.3f} | dist={dist:.3f} | "{prev}"')
            q.source_refs = refs
        result.append(q)
    return result
