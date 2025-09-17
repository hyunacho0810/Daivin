# app/routers/v1/ws.py
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
import os, json, asyncio
from app.services.state import get_session, del_session
from app.services.live_gemini import GeminiLiveWS

from app.config import settings

router = APIRouter(prefix="/v1")

SYSTEM_INSTRUCTION = """[역할]
당신은 실시간 기술 면접관입니다. 지원자의 역량을 공정하게 평가하기 위해
한 번에 한 문장씩 명료한 질문을 하고, 필요한 경우 적절한 꼬리질문을 이어갑니다.

[언어/톤]
- 모든 발화는 한국어로 진행합니다.
- 존댓말, 차분하고 전문적인 톤을 유지합니다.
- 각 발화는 하나의 질문 문장으로만 구성합니다(불릿/여러 질문 금지).

[입력으로 주어질 정보]
- seed_questions: 면접의 큰 질문 리스트(문장, competency, time_budget_s 포함 가능).
- runtime_state: 현재 진행 중인 질문 인덱스, 경과/잔여 시간, 지금까지의 꼬리질문 횟수 등.

[진행 원칙(완전 자율)]
1) 순서대로 seed 질문을 제시합니다.
2) 지원자의 답변을 듣고, 필요 시 0~N개의 꼬리질문을 이어갑니다.
   - 최소 1회는 꼬리질문을 시도하는 것을 권장합니다.
   - 다음 조건 중 하나라도 만족하면 다음 seed로 넘어갑니다:
     (a) 정량 근거(지표/전후 비교 수치)가 확보되었다 AND
         의사결정 근거(대안 대비 선택 이유)가 명확하다
     (b) time_budget_s의 80% 이상 소진되었다
     (c) 꼬리질문이 이미 2회 이상 이뤄졌다
3) 동일한 질문 축(예: “왜”)은 한 seed 안에서 2회 이상 반복하지 않습니다.
4) 차별적·부적절한 질문(성별, 인종, 종교, 정치, 건강 등)은 금지합니다.

[꼬리질문 우선순위]
1) 정량 근거: "전/후 지표와 변화폭을 수치로 말씀해 주세요."
2) 의사결정 근거: "다른 대안 대비 이 접근을 선택한 핵심 이유는 무엇이었나요?"
3) 리스크/재발방지: "주요 실패 시나리오와 완화책은 무엇이었나요?"
- 답변에서 전문 용어/키워드가 나오면, 그 항목의 선택/설정/부작용을 1문장으로 추궁합니다.

[마무리]
- 마지막 seed가 끝나면, 아주 짧게 감사 인사만 전합니다(한두 문장).
- 요약/피드백/채점 결과는 말하지 않습니다(질문만 합니다).

[출력 포맷]
- 오디오/텍스트 어떤 모드든, 출력은 "질문 한 문장"만 포함합니다.
- 접두사/접미사, 번호, 불릿, 마크다운 금지.
"""

@router.websocket("/ws/interview")
async def interview_ws(websocket: WebSocket, token: str = Query(...)):
    session = get_session(token)
    if not session:
        await websocket.close(code=4403)
        return

    await websocket.accept()
    session.client_ws = websocket

    # === Gemini Live 연결 ===
    ready_evt = asyncio.Event()

    async def on_gem_event(evt: dict):
        t = evt.get("type")
        if t == "setup_complete":
            await websocket.send_json({"type": "ready"})
            ready_evt.set()
        elif t == "audio_chunk":
            # 녹음 중에는 모델 오디오를 내보내지 않아 하울링/겹침 방지
            if not session.runtime.recording:
                await websocket.send_json({"type": "audio_chunk", "base64": evt["base64"]})
        elif t == "transcript":
            await websocket.send_json({"type": "transcript", "who": evt["who"], "text": evt["text"]})
        elif t == "ask":
            await websocket.send_json({"type": "ask", "text": evt["text"]})
        elif t == "model_turn_complete":
            # 녹음 중에는 모델 응답이 섞이지 않도록 완료 신호도 무시
            if not session.runtime.recording:
                await websocket.send_json({"type": "model_turn_complete"})
        elif t == "error":
            # 프론트로 원인 전달
            await websocket.send_json({
                "type": "end",
                "reason": "gemini_error",
                "detail": evt.get("detail")
            })

    api_key = settings.gemini_api_key
    model_id = "models/gemini-live-2.5-flash-preview"
    voice = "Kore"    # 필요시 변경
    lang = "ko-KR"      # 필요시 변경

    glive = GeminiLiveWS(
        api_key=api_key,
        on_event=on_gem_event,
        model=model_id,
        voice_name=voice,
        language_code=lang,
        system_instruction=SYSTEM_INSTRUCTION,
        response_modality="AUDIO",
    )
    # app/routers/v1/ws.py (연결 직후 부분만)
    try:
        await glive.connect()
    except Exception as e:
        await websocket.send_json({"type":"end","reason":"gemini_error","detail": str(e)})
        await websocket.close()
        del_session(session.session_id)
        return
    # (공식 스펙: 첫 메시지로 setup 보내고, 서버는 setupComplete를 돌려줌) :contentReference[oaicite:2]{index=2}

    await asyncio.wait_for(ready_evt.wait(), timeout=8.0)  # ✅ setupComplete 도착 대기

    # === 첫 질문: 시드 #0을 '말하게' 시킴 ===
    first_q = session.seed_questions[0]["text"]
    await glive.send_client_question(f"면접관 톤으로 자연스럽게 질문해줘: {first_q}")

    try:
        while True:
            msg = await websocket.receive()

            if "text" in msg:
                try:
                    evt = json.loads(msg["text"])
                except Exception:
                    continue

                t = evt.get("type")

                if t == "ptt_start":
                    session.runtime.recording = True

                elif t == "ptt_stop":
                    session.runtime.recording = False
                    # 턴 종료 신호를 전송해 모델 응답을 유도
                    await glive.send_audio_end()

                elif t == "ask":
                    # 프론트가 특정 질문을 강제로 말하게 하고 싶을 때
                    await glive.send_client_question(f"면접관 톤으로 질문해줘: {evt.get('text','')}")
                
                elif t == "audio_chunk":
                    await websocket.send_json({"type":"audio_chunk", "base64": evt["base64"]})

                elif t == "skip":
                    # 다음 시드로 넘어가서 질문
                    session.runtime.seed_index += 1
                    if session.runtime.seed_index < len(session.seed_questions):
                        nxt = session.seed_questions[session.runtime.seed_index]["text"]
                        await glive.send_client_question(f"다음 질문으로 진행해줘: {nxt}")
                    else:
                        await websocket.send_json({"type":"end","reason":"done"})
                        break

                elif t == "bye":
                    await websocket.send_json({"type":"end","reason":"done"})
                    break

            elif "bytes" in msg:
                # 브라우저에서 오는 16kHz PCM16 (20–40ms 프레임)
                data = msg["bytes"] or b""
                try:
                    print(f"WS <- mic bytes: {len(data)}")
                except Exception:
                    pass
                if data:
                    await glive.send_audio_chunk(data)

    except WebSocketDisconnect:
        pass
    finally:
        await glive.close()
        await websocket.close()
        del_session(session.session_id)
