import json
import logging
import re
from typing import Any, Dict, List

import google.generativeai as genai
from google.generativeai.types import HarmCategory, HarmBlockThreshold

from app.config import settings
from app.services.llm_provider import LLMProvider

log = logging.getLogger(__name__)

def _clean_json(s: str) -> str:
    s = (s or "").strip()
    s = re.sub(r"^```json\s*|\s*```$", "", s, flags=re.IGNORECASE | re.MULTILINE)
    m = re.search(r"\[.*\]", s, flags=re.DOTALL)
    return m.group(0) if m else s


def _extract_text(resp) -> str:
    if not getattr(resp, "candidates", None):
        return ""
    cand = resp.candidates[0]
    parts = getattr(getattr(cand, "content", None), "parts", None)
    if not parts:
        return ""
    chunks = []
    for p in parts:
        t = getattr(p, "text", None)
        if t:
            chunks.append(t)
    return "".join(chunks).strip()


def _summarize_feedback(resp) -> str:
    finish = None
    pf = getattr(resp, "prompt_feedback", None)
    if getattr(resp, "candidates", None):
        finish = getattr(resp.candidates[0], "finish_reason", None)
    return f"finish_reason={finish}, prompt_feedback={pf}"


class GeminiLLM(LLMProvider):
    def __init__(self):
        api_key = settings.api_key
        if not api_key:
            raise RuntimeError("API_KEY not set")

        # 커스텀 엔드포인트 설정
        genai.configure(
            api_key=api_key,
            transport='rest',
            client_options={
                'api_endpoint': settings.gemini_base_url
            }
        )

        self.model_name = getattr(settings, "gemini_model", None) or "gemini-1.5-pro-002"
        system = (
            "당신은 한국어 면접관입니다. 회사/직무 요약과 지원자 자소서를 바탕으로 전형에 맞는 질문을 생성합니다. "
            "질문은 한 문장, 구체적, 모호성 최소화. "
            "출력은 JSON 배열만, 각 항목은 {text, competency} 필드를 포함. "
            "동일/의미중복 질문 금지. 면접관 어투."
        )

        self.model = genai.GenerativeModel(
            self.model_name,
            system_instruction=system,
        )

        # JSON 모드만 강제. (max_output_tokens는 제거)
        self.gen_cfg = {
            "temperature": 0.4,
            "top_p": 0.9,
            "response_mime_type": "application/json",
        }


    def _call(self, content: str) -> str:
        resp = self.model.generate_content(
            contents=[content],
            generation_config=self.gen_cfg,
        )
        txt = _extract_text(resp)
        if not txt:
            fb = _summarize_feedback(resp)
            log.warning("Gemini no content. %s", fb)
            raise RuntimeError(f"LLM empty content. {fb}")
        return txt

    def generate_seed_questions(
        self,
        panel: str,
        resume_text: str,
        summary_text: str,
        n: int = 6,
    ) -> List[Dict[str, Any]]:
        # 입력 방어: 길이/PII 간단 정리
        user = f"""
다음 정보를 참고해 한국어 면접 질문 {n}개를 생성.
JSON 배열만 출력.
각 항목: {{ "text": "...", "competency": "..."}}
중복/의미중복 금지.

panel: {panel}

[회사·직무 요약]
{summary_text}

[지원자 자소서]
{resume_text}
""".strip()

        # 1차 호출
        try:
            txt = self._call(user)
        except RuntimeError as e:
            # 지시 더 단순/축약하여 재시도 (폴백 없음, 실패 시 예외 그대로 위로)
            log.warning("Retrying Gemini after empty content: %s", e)
            retry = f"""
입력 참고해 질문 {min(n,4)}개 생성.
JSON 배열만 출력.
항목: {{ "text": "...", "competency": "..."}}

요약:{summary_text[:600]}
자소서:{resume_text[:800]}
""".strip()
            txt = self._call(retry)

        raw = _clean_json(txt)
        try:
            data = json.loads(raw)
        except Exception as e:
            raise RuntimeError(f"LLM output is not valid JSON. raw={raw[:300]}..., err={e}")

        # 스키마 정리
        out: List[Dict[str, Any]] = []
        for item in data:
            if not isinstance(item, dict):
                continue
            text = str(item.get("text") or "").strip()
            if not text:
                continue
            comp = str(item.get("competency") or "기본").strip()

            out.append({"text": text, "competency": comp})

        return out[:n]


    def polish_questions(
        self,
        items: list[dict],   # [{ "uid": "q0", "draft": "...", "matched_exam": "...", "competency": "..." }, ...]
        target_n: int = 6,
    ) -> list[dict]:
        """
        draft + matched_exam 원문을 함께 참고해서 polish.
        반환은 [{ "uid": "...", "text": "...", "competency": "..." }, ...]
        """
        if not items:
            return []

        seed_json = json.dumps(items, ensure_ascii=False)
        prompt = f"""
다음은 초안 질문(draft)과 그와 가장 유사한 기출 질문 원문(matched_exam)입니다.
- 초안과 기출 질문외에 간단한 자기소개를 부탁하는 질문을 처음에 포함시키세요.
- draft를 기반으로 문장을 다듬되, matched_exam의 뉘앙스를 참고하세요.
- 의미중복/장황함을 피하고 면접관 어투로 정제하세요.
- 출력 개수는 자기소개 질문을 제외하고 {target_n}개.
- JSON 배열만 출력하세요.
- 각 항목은 {{"uid":"...", "text":"...", "competency":"..."}} 형식으로 출력하세요.
- 입력의 uid를 반드시 그대로 보존하세요(매핑용).

입력:
{seed_json}
""".strip()

        txt = self._call(prompt)
        raw = _clean_json(txt)
        data = json.loads(raw)  # 실패 시 예외 → 라우터에서 502 처리

        out: list[dict] = []
        for it in data:
            if not isinstance(it, dict):
                continue
            uid = (it.get("uid") or "").strip()
            text = (it.get("text") or "").strip()
            comp = (it.get("competency") or "기본").strip()
            if uid and text:
                out.append({"uid": uid, "text": text, "competency": comp})
        return out[:target_n+1]