# app/routers/v1/questions.py (핵심 부분 교체/추가)
import logging
import uuid
from fastapi import APIRouter, HTTPException, Request, Depends

from app.schemas.questions import GenerateReq, GenerateResp, GenerateAndSessionResp
from app.services.vector_store import ChromaVS
from app.services.state import put_session, SessionState
from app.services.question_generate import generate_questions

log = logging.getLogger(__name__)
router = APIRouter(prefix="/v1/questions", tags=["questions"])
_llm = None


def get_vs(request: Request) -> ChromaVS:
    vs = getattr(request.app.state, "vs", None)
    if vs is None:
        vs = ChromaVS()
        request.app.state.vs = vs
    return vs

@router.post("/generate", response_model=GenerateResp)
def generate(req: GenerateReq, vs: ChromaVS = Depends(get_vs)):
    return generate_questions(req, vs)


@router.post("/generate_and_session", response_model=GenerateAndSessionResp)
def generate_and_session(req: GenerateReq, request: Request, vs: ChromaVS = Depends(get_vs)):
    """
    질문 생성 + 웹소켓 세션 생성까지 한 번에 수행.
    반환값에 session_id, ws_url을 포함.
    """
    try:
        resp = generate(req, vs)  # 위의 로직 재사용

        # 세션 생성: 최종 질문만 시드로 저장
        sid = str(uuid.uuid4())
        seed_questions = [
            {"text": q.text} for q in resp.final
        ]
        session = SessionState(session_id=sid, seed_questions=seed_questions)
        put_session(session)

        return GenerateAndSessionResp(
            final=resp.final,
            session_id=sid,
            ws_url="/v1/ws/interview?token=" + sid,
        )
    except HTTPException:
        raise
    except Exception as e:
        log.exception("Unhandled error in /v1/questions/generate_and_session: %s", e)
        raise HTTPException(status_code=500, detail="서버 내부 오류")
