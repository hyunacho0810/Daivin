import random
from typing import List

from app.schemas.questions import Question
from app.services.question_graph.state import QGenState
from app.services.question_graph.vector_store import get_vs

def node_free_pool(state: QGenState) -> QGenState:
    req = state["req"]
    vs = get_vs()
    counts = state.get("counts", {})
    target_free = state["target_free"]

    # target_free 가 0이면 free_pool 단계 전체를 건너뜁니다.
    if target_free <= 0:
        state.update({"free_pool": [], "early_free_qs": [], "counts": counts})
        return state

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
            min_sim = 1.0
            best_pair = (0, 1)
            for i in range(len(vecs)):
                for j in range(i + 1, len(vecs)):
                    sim = _cos(vecs[i], vecs[j])
                    if sim < min_sim:
                        min_sim = sim
                        best_pair = (i, j)
            diverse_idxs = [best_pair[0], best_pair[1]]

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
    counts["free_early"] = len(early_free_qs)

    state.update({"free_pool": free_pool, "early_free_qs": early_free_qs, "counts": counts})
    return state


