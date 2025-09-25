from app.schemas.questions import Question, GenerateResp
from app.services.question_graph.state import QGenState

def node_assemble(state: QGenState) -> QGenState:
    # 프롬프트 자율 모드: intro/closing은 실시간 프롬프트에서 처리
    final_only = state["final_items"]
    state["counts"]["final_total"] = len(final_only)

    state["resp"] = GenerateResp(
        stage1=state["reranked"][: state["target_total"]],
        final=final_only,
    )
    return state


