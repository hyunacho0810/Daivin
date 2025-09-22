import logging
import math
from typing import List, Optional, Dict, Tuple
from functools import lru_cache

import numpy as np

from app.schemas.questions import Question
from app.services.vector_store import ChromaVS

log = logging.getLogger(__name__)


# -----------------------------
# 전처리/유틸
# -----------------------------
_HONORIFICS = (
    "지원자께서는", "지원자께서", "설명해 주십시오", "설명하십시오", "말씀해 주시겠습니까",
    "말씀해 주세요", "생각하시나요", "생각하십니까", "소개해 주세요", "소개해 주십시오",
)

def _strip_boilerplate(s: str) -> str:
    """존칭/양념어를 걷어내 내용 비교 신뢰도를 높임."""
    s = (s or "").replace("\n", " ").strip()
    for tok in _HONORIFICS:
        s = s.replace(tok, "")
    return " ".join(s.split())

def _preview(s: str, max_len: int = 120) -> str:
    s = (s or "").replace("\n", " ").strip()
    if len(s) > max_len:
        s = s[:max_len - 1] + "…"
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
    """
    distance_type:
      - "cosine": distance = 1 - cosine_sim
      - "euclidean": (L2 정규화된 임베딩 가정 시) d^2 ≈ 2*(1-cos) -> cos ≈ 1 - d^2/2
      - "ip": inner product (이미 similarity)
    """
    d = float(distance)
    if distance_type == "cosine":
        return max(0.0, 1.0 - d)
    elif distance_type == "euclidean":
        cos_approx = 1.0 - (d * d) / 2.0
        return max(0.0, min(1.0, cos_approx))
    elif distance_type == "ip":
        return max(0.0, min(1.0, d))
    # 알 수 없는 타입이면 보수적으로 낮게
    return 0.0


# -----------------------------
# 임베딩 캐시 (문장 단위)
# -----------------------------
@lru_cache(maxsize=4096)
def _embed_one_cached(vs_id: int, text: str) -> Tuple[float, ...]:
    """
    vs.embed_texts를 호출하면 리스트 기준으로 처리되므로,
    문장별 캐시가 필요할 때는 내부적으로 단건 호출용 헬퍼를 둔다.
    vs 객체를 캐시 키에 직접 쓸 수 없으니 id(vs)로 대체.
    """
    vec = vs_registry[vs_id].embed_texts([text])[0]  # type: ignore[index]
    # numpy/리스트 여부와 무관하게 튜플로 고정해 캐시 가능하게
    return tuple(float(x) for x in vec)

# vs 레지스트리: id(vs) -> vs 객체
vs_registry: Dict[int, ChromaVS] = {}


# -----------------------------
# 메인: Rerank with MMR(+개선)
# -----------------------------
def rerank_with_exam_bank_mmr(
    drafts: List[Question],
    company_id: str,
    interview_type: int,
    *,
    vs: ChromaVS,
    # 검색/관련성
    k_per_draft: int = 50,           # 넓게 뽑고 내부에서 압축
    k_fuse: int = 5,                 # 상위 k개 가중 결합으로 관련성 안정화
    distance_type: str = "cosine",   # chroma 설정에 맞춰 지정
    # 선택/다양성(MMR)
    final_k: int = 6,
    lambda_relevance: float = 0.7,   # 관련성 비중
    alpha_overlap: float = 0.3,      # 다양성 항에서 Jaccard 가중 (0~1), 나머지는 코사인
    # 컷오프
    base_min_relevance: float = 0.5, # 절대 컷오프의 하한
    dynamic_percentile: int = 60,    # rel 분포의 p-퍼센타일과 base 중 더 높은 값을 사용
    # 로그/정책
    exclude_generic: bool = True,    # "자기소개/성격/마지막 한마디"류는 참조 붙이지 않기
) -> List[Question]:
    """
    개선점 요약:
      - 상위 k 가중결합(RRF풍)으로 관련성 점수 안정화
      - 관련성 점수 정규화 후 MMR
      - 다양성 항: 코사인 + Jaccard 혼합
      - 동적 임계값: max(base_min_relevance, percentile(rel))
      - distance 타입 안전 변환
      - source_refs 구조화
      - 임베딩 캐시
    """
    if not drafts:
        return []

    # vs 레지스트리에 등록 (임베딩 캐시 키로 사용)
    vs_id = id(vs)
    vs_registry[vs_id] = vs

    # -------------------------
    # 1) 관련성 계산: 기출 hit 상위 k_fuse 가중결합
    # -------------------------
    rel_scores: List[float] = []
    best_refs: List[Optional[Dict]] = []

    for q in drafts:
        filters = {
            "company_id": company_id,
            "interview_type": int(interview_type),
        }
        hits = vs.search_exam_bank(
            query=q.text,
            filters=filters,
            k=k_per_draft,
        )

        log.info(f"[search] '{_preview(q.text, 48)}' -> hits={len(hits)}")

        if not hits:
            rel_scores.append(0.0)
            best_refs.append(None)
            continue

        # distance -> similarity 변환 및 정렬
        cands = []
        for h in hits:
            dist = float(h.get("distance", 1.0))
            sim = _distance_to_similarity(dist, distance_type=distance_type)
            cands.append((sim, dist, h.get("id"), h.get("text", "")))

        cands.sort(key=lambda x: x[0], reverse=True)

        # 상위 k_fuse 가중결합 (RRF-ish)
        fuse_k = min(k_fuse, len(cands))
        rel = 0.0
        picked = None
        for rank, (sim, dist, hit_id, hit_text) in enumerate(cands[:fuse_k], start=1):
            # rrf 계열: 1/(rank+c) 또는 sim/(rank+c) 등 다양—여기선 sim 가중
            rel += sim / (rank + 60)  # 60은 경험치—데이터로 조정 가능
            # best preview용 대표(1등)만 보관
            if rank == 1:
                picked = (sim, dist, hit_id, hit_text)

        rel_scores.append(rel)
        if picked:
            sim, dist, hit_id, hit_text = picked
            best_refs.append({
                "id": hit_id,
                "sim_top1": float(sim),
                "dist_top1": float(dist),
                "preview": _preview(hit_text or ""),
            })
        else:
            best_refs.append(None)

    # -------------------------
    # 2) 관련성 정규화
    # -------------------------
    r = np.asarray(rel_scores, dtype=float)
    if len(r) and r.max() > r.min():
        r = (r - r.min()) / (r.ptp() + 1e-12)  # 0~1 정규화
    rel_scores = r.tolist()

    # -------------------------
    # 3) 초안 임베딩 (캐시 사용)
    # -------------------------
    # vs.embed_texts를 한 번에 호출 (속도↑), 동시에 캐시도 채워둔다.
    clean_texts = [q.text for q in drafts]
    vecs = vs.embed_texts(clean_texts)  # List[List[float]]
    # 캐시도 채우기
    for i, t in enumerate(clean_texts):
        try:
            _ = _embed_one_cached(vs_id, t)
        except Exception:
            pass  # 캐시 실패는 무시

    n = len(drafts)

    # -------------------------
    # 4) 동적 임계값으로 후보군 선택
    # -------------------------
    # p-퍼센타일과 base_min 중 더 높은 값을 사용
    dyn_thr = float(np.percentile(rel_scores, dynamic_percentile)) if rel_scores else 0.0
    thr = max(base_min_relevance, dyn_thr)

    candidate_idx = {i for i, s in enumerate(rel_scores) if s >= thr}
    if not candidate_idx:
        # 단계적 완화 (로그 남김)
        for fallback_thr in [0.2, 0.1, 0.05, 0.0]:
            candidate_idx = {i for i, s in enumerate(rel_scores) if s >= fallback_thr}
            if candidate_idx:
                log.warning(f"[fallback] min_relevance->{fallback_thr}, candidates={len(candidate_idx)}")
                break
        if not candidate_idx:
            log.error("[abort] no candidates")
            return []

    # -------------------------
    # 5) MMR 선택 (코사인 + Jaccard 혼합으로 다양성)
    # -------------------------
    selected: List[int] = []
    def _diversity_sim(i: int, j: int) -> float:
        cos = _cosine_sim(vecs[i], vecs[j])
        jac = _jaccard(drafts[i].text, drafts[j].text)
        return (1 - alpha_overlap) * cos + alpha_overlap * jac

    while candidate_idx and len(selected) < final_k:
        best_idx = None
        best_mmr = -1e9
        for i in candidate_idx:
            # 선택된 항목들과의 최대 유사도 (겹치면 패널티)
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

    # -------------------------
    # 6) 결과 구성: source_refs 구조화 + 정책 필터
    # -------------------------
    result: List[Question] = []
    for i in selected:
        q = drafts[i]
        # generic 문항은 참조 안 붙이는 정책(옵션)
        is_generic = any(key in q.text for key in ("자기소개", "성격", "마지막", "하고 싶은 말"))
        ref = best_refs[i]

        if exclude_generic and is_generic:
            q.source_refs = []
        elif ref and rel_scores[i] > 0.30:  # 너무 낮은건 배제
            # 문자열 대신 dict로 저장(운영/분석에 유리)
            refs = list(q.source_refs or [])
            refs.append({
                "id": ref["id"],
                "sim_fused": float(rel_scores[i]),   # 정규화된 fused score
                "sim_top1": float(ref["sim_top1"]),
                "dist_top1": float(ref["dist_top1"]),
                "preview": ref["preview"],
            })
            q.source_refs = refs
        else:
            q.source_refs = []

        result.append(q)

    # -------------------------
    # 7) 모니터링용 로그
    # -------------------------
    if result:
        sel_scores = [rel_scores[i] for i in selected]
        log.info(
            "[mmr] selected=%d | rel(min/med/max)=%.3f/%.3f/%.3f | thr(base/dyn/final)=%.3f/%.3f/%.3f",
            len(selected),
            float(np.min(sel_scores)), float(np.median(sel_scores)), float(np.max(sel_scores)),
            base_min_relevance, dyn_thr, thr
        )
    else:
        log.warning("[mmr] nothing selected")

    return result
