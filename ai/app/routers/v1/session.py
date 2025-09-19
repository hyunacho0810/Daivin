# app/routers/v1/session.py
from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import uuid

from app.services.state import SessionState, put_session, get_session

router = APIRouter(prefix="/v1")

class CreateSessionReq(BaseModel):
    user_id: Optional[str] = None
    seed_questions: Optional[List[Dict[str, Any]]] = None

# 기본 seed (없으면 사용) — 네가 가진 final을 나중에 주입해도 됨
DEFAULT_SEEDS = [
    {"text": "먼저 간단하게 자기소개 부탁드립니다.", "time_budget_s": 150},
    {"text": "새로운 기술을 학습하고 적용한 가장 도전적인 경험은 무엇이었나요?", "time_budget_s": 210},
]

@router.get("/live/session/{sid}")
def get_session_debug(sid: str):
    s = get_session(sid)
    if not s:
        return {"exists": False}
    return {
        "exists": True,
        "seed_index": s.runtime.seed_index,
        "probe_count": s.runtime.probe_count
    }

@router.post("/live/session")
def create_session(req: CreateSessionReq):
    sid = str(uuid.uuid4())
    seeds = req.seed_questions or DEFAULT_SEEDS
    put_session(SessionState(session_id=sid, seed_questions=seeds))
    # MVP에선 session_token = session_id로 간주
    return {
        "session_token": sid,
        "ws_url": "/v1/ws/interview?token=" + sid
    }
