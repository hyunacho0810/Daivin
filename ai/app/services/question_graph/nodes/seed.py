from typing import List
from fastapi import HTTPException
from pydantic import ValidationError

from app.schemas.questions import Question
from app.services.question_graph.llm_gemini import GeminiLLM
from app.services.question_graph.state import QGenState

_llm = GeminiLLM()

def node_seed(state: QGenState) -> QGenState:
    req = state["req"]
    counts = state.get("counts", {})

    # target_total 이 0이면 시드 단계 전체를 건너뜁니다.
    if state.get("target_total", 0) <= 0:
        state.update({"seed_dicts": [], "stage1": [], "counts": counts})
        return state

    seed_dicts = _llm.generate_seed_questions(
        interview_type=req.interview_type if req.interview_type == 1 else 0,
        resume_text=req.resume_text,
        cd=req.cd,
        jd=req.jd,
        n=state["target_total"],
        n_resume=state["target_resume"],
        n_general=state["target_general"],
    ) or []
    if not seed_dicts:
        raise HTTPException(status_code=502, detail="LLM returned no items.")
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

    state.update({"seed_dicts": seed_dicts, "stage1": stage1, "counts": counts})
    return state


