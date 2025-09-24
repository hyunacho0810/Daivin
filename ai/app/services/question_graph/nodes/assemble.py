from app.schemas.questions import Question, GenerateResp
from app.services.question_graph.state import QGenState

def node_assemble(state: QGenState) -> QGenState:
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
    final_with_extras = [intro_q] + state["final_items"] + [closing_q]
    state["counts"]["final_total"] = len(final_with_extras)

    state["resp"] = GenerateResp(
        stage1=state["reranked"][: state["target_total"]],
        final=final_with_extras,
    )
    return state


