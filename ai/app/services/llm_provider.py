from typing import List, Dict, Any
from app.config import settings

class LLMProvider:
    def generate_seed_questions(
        self,
        interview_type: int,
        resume_text: str,
        cd: str,
        jd: str,
        n: int,
        *,
        n_resume: int = 4,                     # 자소서 기반 목표 개수
        n_general: int = 2,                    # 일반(지식/경험) 목표 개수
    ) -> List[Dict[str, Any]]:
        """
        return: List[{"text": str, "competency": str}]
        - n_resume: 자소서 기반 질문 수
        - n_general: 일반(직무 지식/경험/상황) 질문 수
        """
        raise NotImplementedError

    def pick_free_questions(
        self,
        final_so_far: List[str],
        candidates: List[str],
        target_n: int = 2,
        *,
        interview_type: int | None = None,
    ) -> List[int]:
        """
        최종 질문들과 '성격이 다른' free 후보들 중에서 target_n개를 선택.
        반환: 선택된 후보의 인덱스 리스트(원문 보존을 위해 인덱스로 선택).
        """
        raise NotImplementedError

    def polish_questions(
        self,
        questions: List[Dict[str, Any]],
        target_n: int,
        *,
        interview_type: int | None = None,
    ) -> List[Dict[str, Any]]:
        raise NotImplementedError


def get_llm_provider() -> LLMProvider:
    """Gemini만 사용"""
    from app.services.llm_gemini import GeminiLLM
    return GeminiLLM()


def get_embedding_function():
    """Gemini 임베딩만 사용"""
    from app.services.embedding_gemini import GeminiEmbeddingFunction
    return GeminiEmbeddingFunction()
