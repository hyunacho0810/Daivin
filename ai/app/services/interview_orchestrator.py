# app/services/interview_orchestrator.py
from __future__ import annotations

import re
import time
from typing import Dict, Any

from app.services.state import SessionState

class InterviewOrchestrator:
    """
    Gemini 출력의 제어 신호([[CONTROL: ...]])를 파싱하여 시드 전환을 결정하고,
    다음 질문 전송을 담당하는 오케스트레이터.
    """

    CONTROL_RE = re.compile(r"\[\[\s*CONTROL\s*:\s*(ADVANCE|FOLLOWUP)\s*\]\]", re.IGNORECASE)
    RUNTIME_RE = re.compile(r"^\s*\[RUNTIME\][^\n]*\n?", re.MULTILINE)
    LIMIT_S = 1800
    CUTOVER_S = 1680

    def __init__(self, session: SessionState):
        self.session = session

    # ====== Public API ======
    async def send_question(self, glive: Any, seed_index: int) -> None:
        """현재 세션의 seed_index 질문을 런타임 메타와 함께 전송."""
        total = len(self.session.seed_questions)
        elapsed_s = int(time.time() - self.session.runtime.started_at)
        meta = self._build_runtime_meta(seed_index, total, elapsed_s)
        q = self.session.seed_questions[seed_index]["text"]
        await glive.send_client_question(f"{meta}\n면접관 톤으로 자연스럽게 질문해줘: {q}")

    async def handle_model_turn_complete(self, full_text: str, glive: Any) -> Dict[str, Any]:
        """
        - Gemini 전사 텍스트에서 CONTROL 토큰을 파싱
        - 시드 전환 결정 및 필요 시 다음 질문 송출
        - 클라이언트 노출용 텍스트는 CONTROL 토큰 제거 후 반환
        """
        cleaned_text, action = self._extract_action(full_text)
        cleaned_text = self.strip_runtime_meta(cleaned_text)

        # 결정 요청 중일 때만 CONTROL을 세션에 반영
        if getattr(self.session.runtime, "decision_pending", False):
            self.session.runtime.last_control_action = action

        # 질문 생성 후에는 바로 다음 질문으로 넘어가지 않고 클라이언트 응답을 기다림
        # ADVANCE는 클라이언트가 실제로 응답한 후에만 실행됨
        return {
            "cleaned_text": cleaned_text,
            "control_action": action,
            "did_advance": False,
        }

    async def handle_client_response(self, glive: Any) -> None:
        """클라이언트 응답 종료(PTT stop) 후 CONTROL/규칙에 따라 분기."""
        total = len(self.session.seed_questions)
        current_idx = self.session.runtime.seed_index
        last_idx = max(0, total - 1)

        # 컷오버 시간 경과 시 바로 마지막 시드로 점프
        if await self._handle_cutover_if_needed(glive):
            return

        # 첫/마지막 시드는 규칙상 무조건 ADVANCE
        force_advance = (current_idx == 0) or (current_idx == last_idx)

        # FOLLOWUP은 설정값까지 허용
        max_follows = 2
        too_many_followups = (self.session.runtime.followup_count >= max_follows)

        action = (self.session.runtime.last_control_action or "FOLLOWUP").upper()

        if force_advance or too_many_followups or action == "ADVANCE":
            await self._advance_to_next_seed(glive)
        else:
            await self.send_followup(glive)

    async def request_control_decision(self, glive: Any) -> None:
        """모델에게 텍스트 전사에만 [[CONTROL: ...]] 한 줄을 출력하도록 요청."""
        # 컷오버 시간 경과 시 판단 요청 없이 마지막 시드로 점프
        if await self._handle_cutover_if_needed(glive):
            return
        idx = self.session.runtime.seed_index
        total = len(self.session.seed_questions)
        elapsed_s = int(time.time() - self.session.runtime.started_at)
        meta = self._build_runtime_meta(idx, total, elapsed_s)

        prompt = (
            f"{meta}\n방금 사용자의 답변을 평가하여 다음 중 하나만 텍스트로 한 줄 출력하세요: "
            f"[[CONTROL: ADVANCE]] 또는 [[CONTROL: FOLLOWUP]]. 음성 출력 금지."
        )
        await glive.send_client_question(prompt)

    async def send_followup(self, glive: Any) -> None:
        """현재 seed에 대해 1문장 꼬리질문을 유도."""
        idx = self.session.runtime.seed_index
        total = len(self.session.seed_questions)
        elapsed_s = int(time.time() - self.session.runtime.started_at)
        meta = self._build_runtime_meta(idx, total, elapsed_s)

        # followup 카운트 증가
        self.session.runtime.followup_count += 1

        prompt = (
            f"{meta}\n바로 직전 답변을 바탕으로 현재 주제에서 1문장 꼬리질문만 해줘."
        )
        await glive.send_client_question(prompt)

    async def send_closing(self, glive: Any) -> None:
        """마지막 시드 종료 멘트(아주 짧게 감사 인사 1문장)를 유도."""
        idx = self.session.runtime.seed_index
        total = len(self.session.seed_questions)
        elapsed_s = int(time.time() - self.session.runtime.started_at)
        meta = self._build_runtime_meta(idx, total, elapsed_s)

        prompt = (
            f"{meta}\n면접을 마무리하는 아주 짧은 감사 인사 한 문장만 한국어로 말해줘."
        )
        await glive.send_client_question(prompt)

    async def _advance_to_next_seed(self, glive: Any) -> None:
        total = len(self.session.seed_questions)
        current_idx = self.session.runtime.seed_index
        last_idx = max(0, total - 1)
        next_idx = min(current_idx + 1, last_idx)
        if next_idx != current_idx:
            # 새 시드로 이동 시 꼬리질문 카운터 리셋
            self.session.runtime.seed_index = next_idx
            self.session.runtime.followup_count = 0
            await self.send_question(glive, next_idx)
            print(f"다음 seed 질문 전송: {current_idx} -> {next_idx}")

    async def _jump_to_last_seed(self, glive: Any) -> None:
        total = len(self.session.seed_questions)
        last_idx = max(0, total - 1)
        if self.session.runtime.seed_index != last_idx:
            self.session.runtime.seed_index = last_idx
            self.session.runtime.followup_count = 0
            await self.send_question(glive, last_idx)
            print("컷오버: 마지막 seed 질문으로 점프")

    async def _handle_cutover_if_needed(self, glive: Any) -> bool:
        """28분 컷오버 시 마지막 시드로 이동. 이동했으면 True."""
        total = len(self.session.seed_questions)
        if total <= 0:
            return False
        current_idx = self.session.runtime.seed_index
        last_idx = max(0, total - 1)
        elapsed_s = int(time.time() - self.session.runtime.started_at)
        if elapsed_s > self.CUTOVER_S and current_idx != last_idx:
            await self._jump_to_last_seed(glive)
            return True
        return False

    # ====== Helpers ======
    def _build_runtime_meta(self, idx: int, total: int, elapsed_s: int) -> str:
        return (
            f"[RUNTIME] seed_index={idx} total={total} "
            f"elapsed_s={elapsed_s} limit_s={self.LIMIT_S} cutover_s={self.CUTOVER_S}"
        )

    def _extract_action(self, full_text: str) -> tuple[str, str]:
        """CONTROL 토큰을 제거한 텍스트와 액션 문자열(ADVANCE/FOLLOWUP)을 반환."""
        m = self.CONTROL_RE.search(full_text or "")
        cleaned = self.CONTROL_RE.sub("", full_text or "").strip()
        action = (m.group(1).upper() if m else "FOLLOWUP")
        return cleaned, action

    def extract_control_only(self, full_text: str) -> str:
        """CONTROL 토큰에서 액션만 추출하여 반환."""
        m = self.CONTROL_RE.search(full_text or "")
        return m.group(1).upper() if m else "FOLLOWUP"

    def strip_control(self, full_text: str) -> str:
        """CONTROL 토큰을 제거한 텍스트만 반환."""
        return self.CONTROL_RE.sub("", full_text or "").strip()

    def strip_runtime_meta(self, full_text: str) -> str:
        """[RUNTIME] 메타 라인을 제거."""
        return self.RUNTIME_RE.sub("", full_text or "").strip()

    def sanitize_for_client(self, full_text: str) -> str:
        """클라이언트로 보낼 텍스트에서 CONTROL과 RUNTIME을 제거."""
        return self.strip_runtime_meta(self.strip_control(full_text or ""))
