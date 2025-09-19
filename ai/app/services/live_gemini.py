# app/services/gemini_live.py
import os, json, base64, asyncio, websockets
from typing import Callable, Optional, Dict, Any

LIVE_URL = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent"
# 설정에서 WS URL을 오버라이드할 수 있게 함
try:
    from app.config import settings  # type: ignore
    CONFIG_LIVE_URL = getattr(settings, "gemini_live_ws_url", LIVE_URL) or LIVE_URL
except Exception:
    CONFIG_LIVE_URL = LIVE_URL
# WS 엔드포인트는 v1beta 기준. (공식)  ⟶ ai.google.dev Live WS ref
# 참고: https://ai.google.dev/api/live

class GeminiLiveWS:
    """
    on_event: async 콜백. 서버가 받은 메시지를 프론트로 중계할 표준 이벤트로 전달.
      - {"type":"setup_complete"}
      - {"type":"audio_chunk","base64": "..."}          # 24kHz PCM16 (모델의 음성)
      - {"type":"transcript","who":"input|output","text": "..."}
      - {"type":"ask","text":"..."}                     # 모델이 텍스트로도 낼 때
      - {"type":"model_turn_complete"}
      - {"type":"error","detail":"..."}
    """
    def __init__(
        self,
        api_key: str,
        on_event: Callable[[Dict[str, Any]], Any],
        model: str = "models/gemini-live-2.5-flash-preview",
        voice_name: Optional[str] = None,   # 예: "Kore", "Fenrir" 등
        language_code: Optional[str] = None,
        system_instruction: Optional[str] = None,
        response_modality: str = "AUDIO"    # TEXT 또는 AUDIO (세션당 1개만)
    ):
        self.api_key = api_key
        self.on_event = on_event
        self.model = model
        self.voice_name = voice_name
        self.language_code = language_code
        self.system_instruction = system_instruction or ""
        self.response_modality = response_modality
        self.ws: Optional[websockets.WebSocketClientProtocol] = None
        self._recv_task: Optional[asyncio.Task] = None
        self._setup_event = asyncio.Event()

    async def connect(self):
        api_key = self.api_key.strip()
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY is empty")

        # ✅ 인증은 쿼리 파라미터로 (환경에 따라 헤더가 막히는 경우가 있음)
        url = CONFIG_LIVE_URL + f"?key={api_key}"
        self.ws = await websockets.connect(
            url, ping_interval=20, ping_timeout=20, max_size=10 * 1024 * 1024
        )

        # ✅ 우선 '검증된 최소 setup'으로 시작 (보이스/언어/복잡 옵션 제거)
        setup = {
            "setup": {
                "model": self.model or "models/gemini-live-2.5-flash-preview",
                "generationConfig": {
                    "responseModalities": [self.response_modality]  # "AUDIO"
                    # 처음엔 speechConfig/voice 생략하고 최소구성으로 통과부터!
                },
                "systemInstruction": {                    # ← 문자열 대신 Content 형식
                    "parts": [ { "text": self.system_instruction or "" } ]
                },
                # 전사가 필요하면 켜두기(옵션)
                "inputAudioTranscription": {},
                "outputAudioTranscription": {},
                # 자동 활동(발성) 감지: 음성 종료 시 턴 자동 종료 유도
                "realtimeInputConfig": {
                    "automaticActivityDetection": {"disabled": True}
                }
            }
        }
        await self.ws.send(json.dumps(setup))
        self._recv_task = asyncio.create_task(self._recv_loop())

        # ✅ setupComplete까지 충분히 대기(20초)
        try:
            await asyncio.wait_for(self._setup_event.wait(), timeout=20.0)
        except asyncio.TimeoutError:
            raise RuntimeError("Gemini setupComplete timeout")

    async def _recv_loop(self):
        try:
            async for raw in self.ws:
                # 디버깅용: 원문을 잠깐 찍어보면 원인 파악 빨라짐
                print(raw)
                print("GEM <-", raw[:300] if isinstance(raw, str) else f"<{type(raw)}>")

                # 일부 환경에서 JSON 프레임이 bytes로 전달되는 경우가 있어 UTF-8로 디코딩 시도
                if isinstance(raw, (bytes, bytearray)):
                    try:
                        raw = raw.decode("utf-8")
                    except Exception:
                        # 디코딩 불가한 순수 바이너리는 현재 프로토콜상 처리 대상 아님
                        continue
                try:
                    msg = json.loads(raw)
                except Exception:
                    continue

                # ✅ 서버가 보낸 표준 에러를 바로 표출
                if "error" in msg:
                    detail = msg["error"].get("message") or str(msg["error"])
                    # setup 대기중이면 깃발 올려서 wait 해제
                    self._setup_event.set()
                    await self.on_event({"type": "error", "detail": detail})
                    continue

                if "setupComplete" in msg:
                    self._setup_event.set()
                    await self.on_event({"type": "setup_complete"})
                    continue

                # Gemini Live API의 오디오 응답은 serverContent.modelTurn.parts에 있음
                # "data" 필드는 다른 용도로 사용되므로 제거

                sc = msg.get("serverContent") or {}
                if sc.get("inputTranscription"):
                    await self.on_event({"type": "transcript","who":"input",
                                         "text": sc["inputTranscription"].get("text","")})
                if sc.get("outputTranscription"):
                    await self.on_event({"type": "transcript","who":"output",
                                         "text": sc["outputTranscription"].get("text","")})

                mt = sc.get("modelTurn")
                if mt and mt.get("parts"):
                    for p in mt["parts"]:
                        if "text" in p:
                            await self.on_event({"type":"ask","text": p["text"]})
                        elif "inlineData" in p:
                            mime = (p["inlineData"].get("mimeType") or "").lower()
                            if mime.startswith("audio/pcm") or mime.startswith("audio/wav"):
                                # Gemini Live API의 오디오 응답 처리 (24k PCM16 등)
                                await self.on_event({"type": "audio_chunk", "base64": p["inlineData"]["data"]})

                if sc.get("turnComplete"):
                    await self.on_event({"type":"model_turn_complete"})
        except Exception as e:
            await self.on_event({"type": "error", "detail": str(e)})

    async def send_client_question(self, text: str):
        """모델이 '면접관 톤'으로 질문을 말하도록 clientContent + turnComplete"""
        payload = {
            "clientContent": {
                "turns": [{"role": "user", "parts": [{"text": text}]}],
                "turnComplete": True
            }
        }
        print("GEM -> send_client_question:", json.dumps(payload, ensure_ascii=False))
        await self.ws.send(json.dumps(payload))

    async def send_audio_chunk(self, pcm16_bytes_16k: bytes):
        """브라우저(16k PCM16) → base64로 감싸서 realtimeInput.audio 전송"""
        b64 = base64.b64encode(pcm16_bytes_16k).decode("ascii")
        payload = {
            "realtimeInput": {
                "mediaChunks": [
                    {"mimeType": "audio/pcm;rate=16000", "data": b64}
                ]
            }
        }
        try:
            print(f"GEM -> mic mediaChunk bytes={len(pcm16_bytes_16k)} b64len={len(b64)}")
        except Exception:
            pass
        await self.ws.send(json.dumps(payload))

    async def send_audio_end(self):
        """PTT OFF 등으로 스트림 끝 알림"""
        payload = {
            "clientContent": {
                "turns": [{"role": "user", "parts": [{"text": ""}]}],
                "turnComplete": True
            }
        }
        print("GEM -> clientContent end turn:", json.dumps(payload))
        await self.ws.send(json.dumps(payload))

    async def send_turn_complete_only(self):
        """오디오 입력 종료 후 모델 응답을 유도하기 위해 turnComplete만 전송"""
        payload = {"clientContent": {"turnComplete": True}}
        print("GEM -> turnComplete only:", json.dumps(payload))
        await self.ws.send(json.dumps(payload))

    async def close(self):
        try:
            if self._recv_task:
                self._recv_task.cancel()
            if self.ws:
                await self.ws.close()
        except:
            pass
