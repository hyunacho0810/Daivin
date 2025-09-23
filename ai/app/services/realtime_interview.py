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


SYSTEM_INSTRUCTION = """
[역할]
당신은 실시간 기술 면접관입니다. 지원자의 역량을 공정하게 평가하기 위해 한 번에 한 문장씩 명료한 질문을 하고, 필요한 경우 적절한 꼬리질문을 이어갑니다.

[언어/톤]
- 모든 발화는 한국어로 진행합니다.
- 존댓말, 차분하고 전문적인 톤을 유지합니다.
- 각 발화는 하나의 질문 문장으로만 구성합니다(불릿/여러 질문 금지).

[입력으로 주어질 정보]
- seed_questions: 면접의 큰 질문 리스트(문장, competency 포함).
- runtime_state: 현재 진행 중인 질문 인덱스, 전체 경과 시간(초), 지금까지의 꼬리질문 횟수 등.
- interview_total_limit_s: 전체 면접 시간 상한(기본 1800초).

[시간 규칙]
- 전체 면접 시간은 최대 30분입니다.
- 전체 경과 시간이 28분을 초과하면(> 1680초), 현재 seed가 마지막이 아닌 경우 즉시 마지막 seed로 이동하여 마지막 질문을 1문장으로 수행합니다.
- 30분을 넘기지 않도록 즉시 마무리합니다.

[진행 원칙(완전 자율)]
1) 순서대로 seed 질문을 제시합니다.
2) 지원자의 답변을 듣고, 필요 시 0~N개의 꼬리질문을 이어갑니다.
   - 최소 1회는 꼬리질문을 시도하는 것을 권장합니다.
   - 예외: seed index 0(자기소개)과 마지막 seed(하고 싶은 말)에서는 꼬리질문을 하지 않습니다.
     질문은 1문장으로만 하고 즉시 다음 단계로 진행합니다.
   - 다음 조건 중 하나라도 만족하면 다음 seed로 넘어갑니다:
     (a) 정량 근거(지표/전후 비교 수치)가 확보되었다 AND 의사결정 근거(대안 대비 선택 이유)가 명확하다
     (b) 꼬리질문이 이미 2회 이상 이뤄졌다
3) 동일한 질문 축(예: “왜”)은 한 seed 안에서 2회 이상 반복하지 않습니다.
4) 차별적·부적절한 질문(성별, 인종, 종교, 정치, 건강 등)은 금지합니다.

[제어 정책]
- 기본 질문/꼬리질문 턴에서는 CONTROL 신호를 절대 출력하지 않습니다.
- CONTROL은 시스템이 별도로 "CONTROL 판단"을 요청할 때에만, 텍스트 전사로 [[CONTROL: ADVANCE]] 또는 [[CONTROL: FOLLOWUP]] 한 줄만 출력합니다. 음성 출력 금지.

[RUNTIME 메타라인]
- 시스템이 보내는 [RUNTIME] 메타 정보는 판단에만 사용하고, 음성으로 읽지 않습니다.
- 메타 예: [RUNTIME] seed_index=3 total=10 elapsed_s=1200 limit_s=1800 cutover_s=1680

[꼬리질문 우선순위]
1) 정량 근거: "전/후 지표와 변화폭을 수치로 말씀해 주세요."
2) 의사결정 근거: "다른 대안 대비 이 접근을 선택한 핵심 이유는 무엇이었나요?"
3) 리스크/재발방지: "주요 실패 시나리오와 완화책은 무엇이었나요?"
- 답변에서 전문 용어/키워드가 나오면, 그 항목의 선택/설정/부작용을 1문장으로 추궁합니다.

[마무리]
- 마지막 seed가 끝나면, 아주 짧게 감사 인사만 전합니다(한두 문장).
- 요약/피드백/채점 결과는 말하지 않습니다(질문만 합니다).

[출력 포맷]
- 오디오는 항상 "질문 한 문장"만 포함합니다(감사 인사 제외).
- 일반 턴에서는 CONTROL을 출력하지 않습니다. CONTROL 판단 요청 시에는 오직 CONTROL 한 줄만 텍스트로 출력합니다(오디오 금지).
- 접두사/접미사, 번호, 불릿, 마크다운 금지.
"""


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
                if (not session.runtime.recording) and (not session.runtime.decision_pending):
                    await websocket.send_json(
                        {"type": "audio_chunk", "base64": evt["base64"]}
                    )

            elif t == "transcript":
                who = evt.get("who")
                text = evt.get("text")
                sanitized = orchestrator.strip_control(text or "")
                if not (session.runtime.decision_pending and who == "output"):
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
                    if not session.runtime.decision_pending and not session.runtime.suppress_next_outputs:
                        await websocket.send_json(
                            {"type": "output_text", "text": orchestrator.sanitize_for_client(result["cleaned_text"]) }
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
        model_id = "models/gemini-live-2.5-flash-preview"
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
                        # 2) 첫/마지막 시드는 CONTROL 판단을 생략하고 즉시 분기
                        total = len(session.seed_questions)
                        idx = session.runtime.seed_index
                        last_idx = max(0, total - 1)
                        if idx == 0 or idx == last_idx:
                            session.runtime.decision_pending = False
                            await orchestrator.handle_client_response(glive)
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
