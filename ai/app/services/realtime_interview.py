# app/services/realtime_interview.py
from __future__ import annotations

import asyncio
import time
import json
from typing import Any

from fastapi import WebSocket, WebSocketDisconnect

from app.config import settings
from app.services.live_gemini import GeminiLiveWS, GeminiQuotaError, GeminiConnectionError, GeminiSetupTimeoutError, GeminiNotConnectedError
from app.services.api_key_pool import AsyncApiKeyPool
from app.services.state import SessionState
from app.prompts.realtime_interview import build_system_instruction

class RealtimeInterviewService:
    """웹소켓 세션 동안 Gemini Live와의 상호작용을 관리하는 서비스."""

    def __init__(self) -> None:
        pass

    async def run_interview(self, websocket: WebSocket, session: SessionState) -> None:
        session.client_ws = websocket

        ready_evt = asyncio.Event()
        model_output_buffer: list[str] = []

        async def on_gem_event(evt: dict[str, Any]) -> None:
            t = evt.get("type")

            if t == "setup_complete":
                await websocket.send_json({"type": "ready"})
                ready_evt.set()
                model_output_buffer.clear()

            elif t == "audio_chunk":
                # 녹음 중이 아닐 때만 모델 오디오를 그대로 통과
                if not session.runtime.recording:
                    await websocket.send_json({"type": "audio_chunk", "base64": evt["base64"]})

            elif t == "transcript":
                who = evt.get("who")
                text = evt.get("text") or ""
                await websocket.send_json({"type": "transcript", "who": who, "text": text})
                if who == "output":
                    model_output_buffer.append(text)

            elif t == "model_turn_complete":
                await websocket.send_json({"type": "model_turn_complete"})

                if model_output_buffer:
                    full_text = ("".join(model_output_buffer)).strip()
                    model_output_buffer.clear()

                    await websocket.send_json({
                        "type": "output_text",
                        "text": full_text,
                    })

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
        voice = "Orus" # Puck, Charon, Kore, Fenrir, Aoede, Leda, Orus, Zephyr
        lang = "ko-KR"

        # 동적 시스템 프롬프트(전체 seed 리스트 포함)
        seed_texts = [str(q.get("text") or "").strip() for q in (session.seed_questions or [])]
        system_text = build_system_instruction(seed_texts)

        # 키 풀 생성: 우선순위대로 쉼표로 나열된 키 사용, 비어있으면 단일 키로 동작
        keys_csv = (settings.gemini_api_keys_csv or "").strip()
        key_list = [k.strip() for k in keys_csv.split(",") if k.strip()]
        key_pool = AsyncApiKeyPool(key_list) if key_list else None

        glive = GeminiLiveWS(
            api_key=api_key or (key_list[0] if key_list else ""),
            on_event=on_gem_event,
            model=model_id,
            voice_name=voice,
            language_code=lang,
            system_instruction=system_text,
            response_modality="AUDIO",
            key_pool=key_pool,
        )

        try:
            await glive.connect()
        except (GeminiQuotaError, GeminiConnectionError, GeminiSetupTimeoutError) as e:
            await websocket.send_json({"type": "end", "reason": "gemini_error", "detail": str(e)})
            return

        await asyncio.wait_for(ready_evt.wait(), timeout=8.0)

        # 세션 시작 시각 기록
        session.runtime.started_at = time.time()

        # 29분 타이머: 만료 시 마무리 멘트 유도
        async def _timer_close():
            try:
                print("타이머 시작")
                await asyncio.sleep(29 * 60) # 면접 시간 설정 부분
                print("타이머 종료")
                # 사용자가 발화 중이면(Push-To-Talk 진행 중) 종료까지 대기 후 TIMEUP 전송
                # session.runtime.recording 은 ptt_start/ptt_stop 이벤트로 갱신됨
                while session.runtime.recording:
                    await asyncio.sleep(0.2)

                # TIMEUP 신호를 모델로 직접 주입하여 마무리 진행 유도
                await glive.send_client_question("[TIMEUP]")
            except asyncio.CancelledError:
                pass

        timer_task = asyncio.create_task(_timer_close())

        # 첫 턴 트리거: 빈 turnComplete로 모델이 프롬프트에 따라 시작하도록 유도
        await glive.send_audio_end()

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

                    elif t == "ptt_stop":
                        session.runtime.recording = False
                        # 사용자 턴 종료를 모델에 알림 → 모델이 자율적으로 다음 질문/응답을 진행
                        await glive.send_audio_end()

                    elif t == "audio_chunk":
                        if not session.runtime.recording:
                            await websocket.send_json({"type": "audio_chunk", "base64": evt["base64"]})

                    elif t == "bye":
                        await glive.close()
                        break

                elif "bytes" in msg:
                    data: bytes = msg["bytes"] or b""
                    if data:
                        await glive.send_audio_chunk(data)

        except WebSocketDisconnect:
            pass
        finally:
            try:
                timer_task.cancel()
            except Exception:
                pass
            await glive.close()
