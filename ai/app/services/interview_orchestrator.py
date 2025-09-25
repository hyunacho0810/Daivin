# app/services/interview_orchestrator.py
from __future__ import annotations

import re
import time
from typing import Dict, Any

from app.services.state import SessionState

class InterviewOrchestrator:
    """
    프롬프트 자율 진행 모드. 서버는 질문 주입만 수행하며 CONTROL 토큰을 사용하지 않습니다.
    - seed 리스트를 순차 전송
    - 첫/마지막 seed 특수 규칙만 서버에서 보조
    - 팔로업/전환은 모델 자율(서버 개입 최소화)
    """
    LIMIT_S = 1800
    CUTOVER_S = 1680

    def __init__(self, session: SessionState):
        self.session = session

    # ====== Public API ======
    async def send_question(self, glive: Any, seed_index: int) -> None:
        """현재 세션의 seed_index 질문 전송."""
        q = self.session.seed_questions[seed_index]["text"]
        await glive.send_client_question(f"면접관 톤으로 자연스럽게 질문해줘: {q}")

    async def handle_model_turn_complete(self, full_text: str, glive: Any) -> Dict[str, Any]:
        """
        모델이 낸 출력 텍스트를 그대로 반환. CONTROL 파싱/개입 없음.
        """
        return {"cleaned_text": full_text}

    async def handle_client_response(self, glive: Any) -> None:
        """
        PTT stop 이후 서버는 최소 개입: 첫/마지막 시드 특수 규칙과 컷오버만 보조.
        일반 시드에서는 모델이 스스로 다음 질문/팔로업을 이어가므로 서버는 다음 seed로의 전환 타이밍만 관리.
        """
        total = len(self.session.seed_questions)
        current_idx = self.session.runtime.seed_index
        last_idx = max(0, total - 1)

        # 컷오버 시간 경과 시 바로 마지막 시드로 점프
        if await self._handle_cutover_if_needed(glive):
            return

        # 첫/마지막 시드는 한 문장 후 다음/종료
        if current_idx == 0:
            await self._advance_to_next_seed(glive)
            return
        if current_idx == last_idx:
            await self.send_closing(glive)
            return

        # 그 외는 모델 자율에 맡기며, 서버는 아무 것도 주입하지 않음
        return

    async def request_control_decision(self, glive: Any) -> None:
        """프롬프트 자율 모드에서는 사용하지 않음(호출 시 무시)."""
        return

    async def send_followup(self, glive: Any) -> None:
        """프롬프트 자율 모드에서는 모델이 꼬리질문을 스스로 생성. 서버는 개입하지 않음."""
        return

    async def send_closing(self, glive: Any) -> None:
        """마무리 감사 인사 1문장 유도."""
        await glive.send_client_question("면접을 마무리하는 아주 짧은 감사 인사 한 문장만 한국어로 말해줘.")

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

    def extract_control_only(self, full_text: str) -> str:
        return "FOLLOWUP"

    def strip_control(self, full_text: str) -> str:
        return (full_text or "").strip()

    def strip_runtime_meta(self, full_text: str) -> str:
        return (full_text or "").strip()

    def sanitize_for_client(self, full_text: str) -> str:
        """클라이언트로 보낼 텍스트에서 CONTROL과 RUNTIME을 제거."""
        return self.strip_runtime_meta(self.strip_control(full_text or ""))
