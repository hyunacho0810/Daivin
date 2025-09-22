# app/routers/v1/ws.py
from fastapi import APIRouter, WebSocket, Query
import json
from app.services.state import get_session, del_session
from app.services.realtime_interview import RealtimeInterviewService

router = APIRouter(prefix="/v1")

@router.websocket("/ws/interview")
async def interview_ws(websocket: WebSocket, token: str = Query(...)):
    session = get_session(token)
    if not session:
        await websocket.close(code=4403)
        return

    await websocket.accept()
    svc = RealtimeInterviewService()
    try:
        await svc.run_interview(websocket, session)
    finally:
        await websocket.close()
        del_session(session.session_id)
