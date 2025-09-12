from typing import List
import logging
from openai import OpenAI
from app.config import settings

log = logging.getLogger(__name__)

class OpenAIEmbeddingFunction:
    """OpenAI API를 사용한 임베딩 함수"""
    
    def __init__(self, api_key: str = None, model_name: str = None):
        self.api_key = api_key or settings.api_key
        if not self.api_key:
            raise RuntimeError("API_KEY not set")
        
        self.client = OpenAI(
            api_key=self.api_key,
            base_url=settings.openai_base_url
        )
        self.model_name = model_name or settings.openai_embedding_model
    
    def name(self) -> str:
        """ChromaDB에서 요구하는 name 메서드"""
        return "openai-embedding"
        
    def __call__(self, input: List[str]) -> List[List[float]]:
        """텍스트 리스트를 받아서 임베딩 벡터 리스트를 반환"""
        try:
            response = self.client.embeddings.create(
                model=self.model_name,
                input=input
            )
            return [data.embedding for data in response.data]
        except Exception as e:
            log.error(f"OpenAI embedding error: {e}")
            raise RuntimeError(f"Failed to generate embeddings: {e}")
