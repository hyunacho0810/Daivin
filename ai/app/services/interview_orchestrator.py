# app/services/interview_orchestrator.py
from __future__ import annotations

import re
import time
from typing import Dict, Any, Optional

from app.services.state import SessionState


class InterviewOrchestrator:
    """
    Gemini 출력의 제어 신호([[CONTROL: ...]])를 파싱하여 시드 전환을 결정하고,
    다음 질문 전송을 담당하는 오케스트레이터.
    """

    CONTROL_RE = re.compile(r"\[\[\s*CONTROL\s*:\s*(ADVANCE|FOLLOWUP)\s*\]\]", re.IGNORECASE)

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

        total = len(self.session.seed_questions)
        current_idx = self.session.runtime.seed_index
        last_idx = max(0, total - 1)

        # 첫/마지막 seed에서는 FOLLOWUP 불허 → ADVANCE 강제
        if current_idx in (0, last_idx):
            action = "ADVANCE"

        did_advance = False
        next_idx: Optional[int] = None

        if action == "ADVANCE":
            elapsed_s = int(time.time() - self.session.runtime.started_at)
            # 28분 초과 시 마지막 질문으로 점프
            if elapsed_s > self.CUTOVER_S and current_idx < last_idx:
                next_idx = last_idx
            else:
                next_idx = min(current_idx + 1, last_idx)

            if next_idx != current_idx:
                self.session.runtime.seed_index = next_idx
                await self.send_question(glive, next_idx)
                did_advance = True

        return {
            "cleaned_text": cleaned_text,
            "control_action": action,
            "did_advance": did_advance,
        }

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


