# app/services/realtime_interview.py
from __future__ import annotations

import asyncio
import json
from typing import Any

from fastapi import WebSocket, WebSocketDisconnect

from app.config import settings
from app.services.interview_orchestrator import InterviewOrchestrator
from app.services.live_gemini import GeminiLiveWS
from app.services.state import SessionState
from app.prompts.realtime_interview import SYSTEM_INSTRUCTION

class RealtimeInterviewService:
    """웹소켓 세션 동안 Gemini Live와의 상호작용을 관리하는 서비스."""

    def __init__(self) -> None:
        pass

    async def run_interview(self, websocket: WebSocket, session: SessionState) -> None:
        session.client_ws = websocket

        ready_evt = asyncio.Event()
        model_output_buffer: list[str] = []

        orchestrator = InterviewOrchestrator(session)

        async def on_gem_event(evt: dict[str, Any]) -> None:
            t = evt.get("type")

            if t == "setup_complete":
                await websocket.send_json({"type": "ready"})
                ready_evt.set()
                model_output_buffer.clear()

            elif t == "audio_chunk":
                # closing_pending 동안에는 오디오를 통과시킨다
                if (not session.runtime.recording) and ((not session.runtime.decision_pending) or session.runtime.closing_pending):
                    await websocket.send_json(
                        {"type": "audio_chunk", "base64": evt["base64"]}
                    )

            elif t == "transcript":
                who = evt.get("who")
                text = evt.get("text")
                sanitized = orchestrator.strip_control(text or "")
                # closing_pending 동안에는 출력 전사도 통과시킨다
                if not (session.runtime.decision_pending and who == "output" and not session.runtime.closing_pending):
                    await websocket.send_json(
                        {"type": "transcript", "who": who, "text": sanitized}
                    )

                if who == "output":
                    model_output_buffer.append(text or "")

                elif who == "input":
                    # 입력 전사는 화면 표시에만 사용. 분기는 PTT stop 시점에 처리함.
                    pass

            elif t == "model_turn_complete":
                if (not session.runtime.recording) and (not session.runtime.decision_pending) and (not session.runtime.suppress_next_outputs):
                    await websocket.send_json({"type": "model_turn_complete"})

                if model_output_buffer:
                    full_text = ("".join(model_output_buffer)).strip()
                    model_output_buffer.clear()

                    result = await orchestrator.handle_model_turn_complete(
                        full_text, glive
                    )
                    # 결정 요청 중일 때는 텍스트를 프론트로 보내지 않음
                    if session.runtime.closing_pending:
                        # 종료 멘트는 바로 내보내고 즉시 종료 처리
                        await websocket.send_json(
                            {"type": "output_text", "text": orchestrator.sanitize_for_client(result["cleaned_text"]), "is_last": True }
                        )
                        session.runtime.suppress_next_outputs = True
                        session.runtime.closing_pending = False
                        # 서버는 소켓을 닫지 않음. 클라이언트가 is_last(true) 수신 후 자율 종료 가능
                    elif not session.runtime.decision_pending and not session.runtime.suppress_next_outputs:
                        # 일반 질문(마지막 시드 포함)은 항상 is_last=false
                        await websocket.send_json(
                            {"type": "output_text", "text": orchestrator.sanitize_for_client(result["cleaned_text"]), "is_last": False }
                        )
                        # 한 턴에 추가 출력 차단
                        session.runtime.suppress_next_outputs = True
                    else:
                        # CONTROL이 세션에 반영되었으므로 즉시 분기 실행
                        session.runtime.decision_pending = False
                        await orchestrator.handle_client_response(glive)

            elif t == "error":
                await websocket.send_json(
                    {
                        "type": "end",
                        "reason": "gemini_error",
                        "detail": evt.get("detail"),
                    }
                )

        api_key = settings.gemini_api_key
        model_id = settings.gemini_live_model
        voice = "Kore"
        lang = "ko-KR"

        glive = GeminiLiveWS(
            api_key=api_key,
            on_event=on_gem_event,
            model=model_id,
            voice_name=voice,
            language_code=lang,
            system_instruction=SYSTEM_INSTRUCTION,
            response_modality="AUDIO",
        )

        try:
            await glive.connect()
        except Exception as e:  # noqa: BLE001
            await websocket.send_json(
                {"type": "end", "reason": "gemini_error", "detail": str(e)}
            )
            return

        await asyncio.wait_for(ready_evt.wait(), timeout=8.0)

        # 첫 질문 송출
        session.runtime.suppress_next_outputs = False
        await orchestrator.send_question(glive, 0)

        try:
            while True:
                msg = await websocket.receive()

                if "text" in msg:
                    try:
                        evt = json.loads(msg["text"])
                    except Exception:  # noqa: BLE001
                        continue

                    t = evt.get("type")

                    if t == "ptt_start":
                        session.runtime.recording = True
                        session.runtime.suppress_next_outputs = False

                    elif t == "ptt_stop":
                        session.runtime.recording = False
                        # 1) 사용자의 발화 턴 종료를 모델에 알림
                        await glive.send_audio_end()
                        # 2) 컷오버/첫/마지막 시드 처리 포함 분기
                        total = len(session.seed_questions)
                        idx = session.runtime.seed_index
                        last_idx = max(0, total - 1)
                        # 컷오버는 오케스트레이터 내부에서 우선 처리됨
                        if idx == 0:
                            session.runtime.decision_pending = False
                            await orchestrator.handle_client_response(glive)
                        elif idx == last_idx:
                            # 마지막 시드: 침묵 모드 진입 + 종료 멘트 유도
                            session.runtime.decision_pending = True
                            session.runtime.closing_pending = True
                            session.runtime.suppress_next_outputs = False
                            await orchestrator.send_closing(glive)
                        else:
                            # 3) 그 외에는 CONTROL 판단을 별도 요청
                            session.runtime.decision_pending = True
                            await orchestrator.request_control_decision(glive)

                    elif t == "audio_chunk":
                        await websocket.send_json(
                            {"type": "audio_chunk", "base64": evt["base64"]}
                        )

                    elif t == "bye":
                        await websocket.send_json({"type": "end", "reason": "done"})
                        break

                elif "bytes" in msg:
                    data: bytes = msg["bytes"] or b""
                    if data:
                        await glive.send_audio_chunk(data)

        except WebSocketDisconnect:
            pass
        finally:
            await glive.close()
