import json
import random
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

        self.model_name = getattr(settings, "gemini_model", None)
        self.system_job = (
            "당신은 한국어 면접관입니다. 이는 직무 면접입니다. 회사/직무 요약과 지원자 자소서를 바탕으로 기술/업무 중심의 질문을 생성합니다. "
            "질문은 한 문장, 구체적, 모호성 최소화. 출력은 JSON 배열만, 각 항목은 {text, competency}. "
            "동일/의미중복 금지. 면접관 어투."
        )
        self.system_personality = (
            "당신은 한국어 면접관입니다. 이는 인성 면접입니다. 회사/직무 맥락을 고려하되 지원자의 가치관/협업/커뮤니케이션/윤리/리더십을 평가하는 질문을 생성합니다. "
            "질문은 한 문장, 구체적, 모호성 최소화. 출력은 JSON 배열만, 각 항목은 {text, competency}. "
            "동일/의미중복 금지. 면접관 어투."
        )

        # 전형별 시스템 프롬프트를 모델 생성 시 주입
        self.model_job = genai.GenerativeModel(
            self.model_name,
            system_instruction=self.system_job,
        )
        self.model_personality = genai.GenerativeModel(
            self.model_name,
            system_instruction=self.system_personality,
        )

        # JSON 모드만 강제. (max_output_tokens는 제거)
        self.gen_cfg = {
            "temperature": 0.4,
            "top_p": 0.9,
            "response_mime_type": "application/json",
        }


    def _call(self, content: str, *, interview_type: int | None = None) -> str:
        # 전형별 모델 선택 (기본은 인성 모델)
        model = self.model_job if (interview_type is not None and int(interview_type) == 0) else self.model_personality
        resp = model.generate_content(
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
        interview_type: int,
        resume_text: str,
        cd: str,
        jd: str,
        n: int = 6,
        *,
        n_resume: int = 4,
        n_general: int = 2,
    ) -> List[Dict[str, Any]]:
        # 입력 방어: 길이/PII 간단 정리
        # 면접 유형 문자열 매핑: 0=직무, 1=인성
        itype = "직무" if int(interview_type) == 0 else "인성"

        # Few-Shot Prompting을 위한 예시 질문 리스트
        # 이 예시들은 'samsungdx_questions_full.json'과 'samsungdx_questions_personality.json'에서 가져왔습니다.
        # 실제 면접의 톤과 내용을 잘 나타내는 예시를 선택하는 것이 중요합니다.
        job_examples = [
            {"text": "대학 시절 했던 여러 프로젝트들 중에서 협업을 하면서 힘들었던 경험과 이를 극복한 경험에 대해 이야기해주세요?", "competency": "프로젝트 경험"},
            {"text": "오버라이딩과 오버로딩은 무슨 차이가 있나요?", "competency": "객체지향 프로그래밍 개념"},
            {"text": "프로젝트를 지금 와서 개선한다면, 자원 부담을 어떤 식으로 해결하고 싶은가요?", "competency": "프로젝트 경험"},
        ]
        personality_examples = [
            {"text": "친구들이 이야기하는 본인의 장단점이 무엇인가요?", "competency": "자기 인식"},
            {"text": "본인은 리더형인지 팔로워형인지 설명해 주세요.", "competency": "리더십"},
            {"text": "협업 과정에서 다른 팀원과 의견 충돌이 발생했을 때, 어떻게 해결하는 편인가요?", "competency": "협업 능력"},
        ]
        
        examples_to_use = job_examples if int(interview_type) == 0 else personality_examples
        examples_json = json.dumps(examples_to_use, ensure_ascii=False)

        user = f"""
다음 정보를 참고해 한국어 면접 질문 총 {n}개를 생성.
구성: 자소서 기반 {n_resume}개 + 일반(직무 지식/경험/상황) {n_general}개.
JSON 배열만 출력.
각 항목: {{ "text": "...", "competency": "..."}}
중복/의미중복 금지.

면접유형: {itype}

[회사 요약]
{cd}

[직무 요약]
{jd}

[지원자 자소서]
{resume_text}

---
[참고 질문 예시]
아래 예시들의 '톤/구체도/난이도'를 참고하여 질문을 생성.
{examples_json}
---

요구사항:
- 자소서 기반 문항과 일반 문항이 섞이도록 구성할 것.
- 한 문장, 면접관 어투, 모호성 최소화.
""".strip()

        txt = self._call(user, interview_type=interview_type)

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
        items: list[dict],  # [{ "uid": "q0", "draft": "...", "matched_exam": "...", "competency": "..." }, ...]
        target_n: int = 6,
        *,
        interview_type: int | None = None,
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
- draft를 기반으로 문장을 다듬되, matched_exam의 뉘앙스를 참고하세요.
- 의미중복/장황함을 피하고 면접관 어투로 정제하세요.
- 출력 개수는 {target_n}개.
- JSON 배열만 출력하세요.
- 각 항목은 {{"uid":"...", "text":"...", "competency":"..."}} 형식으로 출력하세요.
- 입력의 uid를 반드시 그대로 보존하세요(매핑용).

입력:
{seed_json}
""".strip()

        txt = self._call(prompt, interview_type=interview_type)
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
        return out[:target_n]

    def pick_free_questions(
        self,
        final_so_far: List[str],
        candidates: List[str],
        target_n: int = 2,
        *,
        interview_type: int | None = None,
    ) -> List[int]:
        if not candidates:
            return []
        fs = "\n".join([f"- {t}" for t in (final_so_far or [])])
        cs = "\n".join([f"{i}. {t}" for i, t in enumerate(candidates)])
        prompt = f"""
다음은 이미 선정된 최종 질문 목록과 free 후보 질문들입니다.
목표: 최종 질문들과 '성격/주제/톤'이 가장 다른 free 후보 {target_n}개를 고르세요.
반드시 JSON만 출력하고, 형식은 [i, j] 와 같이 후보 인덱스 정수 배열로만 출력하세요.

[최종 질문]
{fs}

[free 후보]
{cs}
""".strip()
        try:
            txt = self._call(prompt, interview_type=interview_type)
            raw = _clean_json(txt)
            data = json.loads(raw)
            idxs: list[int] = []
            if isinstance(data, dict) and "indexes" in data:
                idxs = [int(x) for x in (data.get("indexes") or [])]
            elif isinstance(data, list):
                idxs = [int(x) for x in data]
            idxs = [i for i in idxs if 0 <= i < len(candidates)]
            return idxs[: int(target_n)]
        except Exception as e:
            log.warning("pick_free_questions fallback due to parse error: %s", e)
            # 폴백: 후보에서 무작위로 고르기 (중복 없이)
            n = min(int(target_n), len(candidates))
            return random.sample(list(range(len(candidates))), k=n)
