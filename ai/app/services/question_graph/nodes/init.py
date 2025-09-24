import uuid
from app.services.question_graph.state import QGenState


def node_init(state: QGenState) -> QGenState:
    req = state["req"]
    if req.interview_type == 0:
        target_resume = 4
        target_general = 2
        target_free = 2
        target_total = target_resume + target_general
    elif req.interview_type == 1:
        target_resume = 2
        target_general = 2
        target_free = 4
        target_total = target_resume + target_general
    else:
        target_resume = 1
        target_general = 0
        target_free = 0
        target_total = target_resume + target_general

    state.update({
        "trace_id": str(uuid.uuid4()),
        "counts": {},
        "target_resume": target_resume,
        "target_general": target_general,
        "target_free": target_free,
        "target_total": target_total,
    })
    return state


