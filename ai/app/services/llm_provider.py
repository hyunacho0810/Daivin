from typing import List, Dict, Any
from app.config import settings

class LLMProvider:
    def generate_seed_questions(
        self,
        panel: str,
        resume_text: str,
        summary_text: str,
        n: int = 6,
    ) -> List[Dict[str, Any]]:
        """
        return: List[{"text": str, "competency": str}]
        """
        raise NotImplementedError

    def polish_questions(
        self,
        questions: List[Dict[str, Any]],
        target_n: int = 6,
    ) -> List[Dict[str, Any]]:
        raise NotImplementedError


def get_llm_provider() -> LLMProvider:
    """설정에 따라 적절한 LLM 프로바이더를 반환"""
    provider = settings.llm_provider.lower()
    
    if provider == "gemini":
        from app.services.llm_gemini import GeminiLLM
        return GeminiLLM()
    elif provider == "openai":
        from app.services.llm_openai import OpenAILLM
        return OpenAILLM()
    else:
        raise ValueError(f"Unsupported LLM provider: {provider}. Use 'gemini' or 'openai'.")


def get_embedding_function():
    """설정에 따라 적절한 임베딩 함수를 반환"""
    provider = settings.llm_provider.lower()
    
    if provider == "gemini":
        from app.services.embedding_gemini import GeminiEmbeddingFunction
        return GeminiEmbeddingFunction()
    elif provider == "openai":
        from app.services.embedding_openai import OpenAIEmbeddingFunction
        return OpenAIEmbeddingFunction()
    else:
        raise ValueError(f"Unsupported LLM provider: {provider}. Use 'gemini' or 'openai'.")
