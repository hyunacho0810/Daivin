# app/services/state.py
from dataclasses import dataclass, field
from typing import Any, Dict, List
import time

@dataclass
class RuntimeState:
    seed_index: int = 0
    started_at: float = field(default_factory=time.time)
    recording: bool = False   # PTT 버튼 ON/OFF
    closing_pending: bool = False           # 종료 멘트 대기 상태(침묵 모드)

@dataclass
class SessionState:
    session_id: str
    seed_questions: List[Dict[str, Any]]
    runtime: RuntimeState = field(default_factory=RuntimeState)
    client_ws: Any = None      # 프론트 소켓
    model_ws: Any = None       # Gemini WS

# 아주 단순한 인메모리 스토어 (MVP)
SESSION_STORE: Dict[str, SessionState] = {}

def put_session(s: SessionState):
    SESSION_STORE[s.session_id] = s

def get_session(session_id: str) -> SessionState | None:
    return SESSION_STORE.get(session_id)

def del_session(session_id: str):
    SESSION_STORE.pop(session_id, None)
