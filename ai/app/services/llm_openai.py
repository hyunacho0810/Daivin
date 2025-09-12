import json
import logging
import re
from typing import Any, Dict, List

import openai
from openai import OpenAI

from app.config import settings
from app.services.llm_provider import LLMProvider

log = logging.getLogger(__name__)

def _clean_json(s: str) -> str:
    s = (s or "").strip()
    s = re.sub(r"^```json\s*|\s*```$", "", s, flags=re.IGNORECASE | re.MULTILINE)
    m = re.search(r"\[.*\]", s, flags=re.DOTALL)
    return m.group(0) if m else s


class OpenAILLM(LLMProvider):
    def __init__(self):
        api_key = settings.api_key
        if not api_key:
            raise RuntimeError("API_KEY not set")

        self.client = OpenAI(
            api_key=api_key,
            base_url=settings.openai_base_url
        )
        self.model_name = getattr(settings, "openai_model", None) or "gpt-4o-mini"
        
        self.system_prompt = (
            "당신은 한국어 면접관입니다. 회사/직무 요약과 지원자 자소서를 바탕으로 전형에 맞는 질문을 생성합니다. "
            "질문은 한 문장, 구체적, 모덜성 최소화. "
            "출력은 JSON 배열만, 각 항목은 {text, competency} 필드를 포함. "
            "동일/의미중복 질문 금지. 면접관 어투."
        )

    def _call(self, content: str) -> str:
        try:
            response = self.client.chat.completions.create(
                model=self.model_name,
                messages=[
                    {"role": "system", "content": self.system_prompt},
                    {"role": "user", "content": content}
                ],
                # temperature=0.4,
                response_format={"type": "json_object"}
            )
            
            txt = response.choices[0].message.content
            if not txt:
                log.warning("OpenAI returned empty content")
                raise RuntimeError("LLM empty content")
            return txt
        except Exception as e:
            log.error(f"OpenAI API error: {e}")
            raise RuntimeError(f"OpenAI API error: {e}")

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
            log.warning("Retrying OpenAI after empty content: %s", e)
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
