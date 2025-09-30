from typing import List
from fastapi import HTTPException
from pydantic import ValidationError

from app.schemas.questions import Question
from app.services.question_graph.llm_gemini import GeminiLLM
from app.services.question_graph.state import QGenState
from app.services.question_graph.utils import extract_exam_id
from app.services.question_graph.vector_store import get_vs

_llm = GeminiLLM()


def node_polish(state: QGenState) -> QGenState:
    req = state["req"]
    vs = get_vs()
    counts = state.get("counts", {})

    # 인터뷰 타입이 0/1이 아니면 polish 단계를 건너뜁니다.
    try:
        itype = int(req.interview_type)
    except Exception:
        itype = -1
    if itype not in (0, 1):
        # reranked 그대로 최종으로 간주
        state.update({
            "polish_in": [],
            "polished": [],
            "final_items": list(state.get("reranked", [])),
            "counts": counts,
        })
        return state

    polish_in: list[dict] = []
    uid_to_refs: dict[str, List[str]] = {}
    for idx, q in enumerate(state["reranked"][:state["target_total"]]):
        uid = f"q{idx}"
        exam_id = extract_exam_id(q.source_refs)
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
    for fidx, q in enumerate(state.get("early_free_qs", [])):
        uid = f"f{fidx}"
        exam_id = extract_exam_id(q.source_refs)
        exam_text = ""
        if exam_id:
            doc = vs.get_exam_by_id(exam_id)
            exam_text = (doc["text"] if doc else "") or ""
        polish_in.append({
            "uid": uid,
            "draft": q.text,
            "matched_exam": exam_text,
            "competency": "기출 문제",
            "is_free": True,
        })
        uid_to_refs[uid] = list(q.source_refs or [])
    counts["polish_in"] = len(polish_in)

    target_mid = state["target_total"] + min(len(state.get("early_free_qs", [])), state["target_free"])
    # rerank 단계에서 기출 Top-2만 전달하는 경우 등, 입력(polish_in) 수를 초과하면 목표를 입력 수로 제한
    target_mid = min(target_mid, len(polish_in))

    # 최종 목표 개수가 0이면 LLM 호출 없이 건너뜁니다.
    if target_mid <= 0:
        state.update({
            "polish_in": polish_in,
            "polished": [],
            "final_items": [],
            "counts": counts,
        })
        return state
    polished = _llm.polish_questions(polish_in, target_n=target_mid, interview_type=req.interview_type)
    if len(polished) < target_mid:
        raise HTTPException(status_code=502, detail=f"Polish returned fewer items: {len(polished)}/{target_mid}")
    counts["polished"] = len(polished)

    # uid 매핑 복원 (정렬 유지)
    final_items: List[Question] = []
    p_errors = []
    for i, it in enumerate(polished):
        try:
            uid = (it.get("uid") or "").strip()
            text = (it.get("text") or "").strip()
            comp = (it.get("competency") or "기본").strip()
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

    state.update({"polish_in": polish_in, "polished": polished, "final_items": final_items, "counts": counts})
    return state


