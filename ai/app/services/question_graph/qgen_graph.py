import logging
from fastapi import HTTPException
from pydantic import ValidationError

try:
    from langgraph.graph import StateGraph, END
except Exception as e:  # pragma: no cover - optional dependency
    raise

from app.schemas.questions import GenerateReq, GenerateResp
from app.services.question_graph.vector_store import get_vs
from app.services.question_graph.state import QGenState
from app.services.question_graph.nodes.init import node_init
from app.services.question_graph.nodes.seed import node_seed
from app.services.question_graph.nodes.free_pool import node_free_pool
from app.services.question_graph.nodes.rerank import node_rerank
from app.services.question_graph.nodes.polish import node_polish
from app.services.question_graph.nodes.assemble import node_assemble

log = logging.getLogger(__name__)

def _node_assemble_finalize(state: QGenState) -> QGenState:
    # node_assemble가 state["resp"]를 채우므로 여기서는 종료만 보장
    return state


def _build_graph():
    g = StateGraph(QGenState)
    #1) init: 세션/흐름 메타 초기화(타겟 개수, trace_id, 카운트)
    g.add_node("init", node_init)
    #2) seed: LLM으로 시드 질문 생성 및 스키마 검증
    g.add_node("seed", node_seed)
    #3) free_pool: 벡터 스토어에서 free 질문 풀 확보 + 다양성 선택
    g.add_node("free_pool", node_free_pool)
    #4) rerank: 기출 기반 MMR 재순위화 및 후보 확정
    g.add_node("rerank", node_rerank)
    #5) polish: LLM으로 문항 다듬기(기출 매칭 포함)
    g.add_node("polish", node_polish)
    #6) assemble: 도입/마무리 추가, 최종 응답 구성(state["resp"])
    g.add_node("assemble", node_assemble)
    #7) finalize: 종단 노드(assemble 이후 그대로 종료 보장)
    g.add_node("finalize", _node_assemble_finalize)

    g.set_entry_point("init")
    # 직렬 파이프라인: init → seed → free_pool → rerank → polish → assemble → finalize → END
    g.add_edge("init", "seed")
    g.add_edge("seed", "free_pool")
    g.add_edge("free_pool", "rerank")
    g.add_edge("rerank", "polish")
    g.add_edge("polish", "assemble")
    g.add_edge("assemble", "finalize")
    g.add_edge("finalize", END)
    return g.compile()


def run_qgen_graph(req: GenerateReq) -> GenerateResp:
    """
    질문 생성 그래프 실행 진입점.
    - 입력: GenerateReq, ChromaVS
    - 내부 단계: init→seed→free_pool→rerank→polish→assemble
    - 출력: GenerateResp (stage1, final)
    실패 시 HTTPException으로 표준화된 에러를 반환.
    """
    try:
        app = _build_graph()
        # vs는 전역 싱글톤으로 관리되므로 상태 주입이 필요 없습니다.
        end_state: QGenState = app.invoke({"req": req})
        return end_state["resp"]
    except HTTPException:
        raise
    except ValidationError as e:
        errs = e.errors(include_input=False, include_url=False)
        raise HTTPException(status_code=422, detail=errs)
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        log.exception("Unhandled error in qgen_graph.run_qgen_graph: %s", e)
        raise HTTPException(status_code=500, detail="서버 내부 오류")

