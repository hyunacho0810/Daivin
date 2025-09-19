import requests
from typing import List
import logging
from app.config import settings

log = logging.getLogger(__name__)

class GeminiEmbeddingFunction:
    """제미나이 API를 사용한 임베딩 함수"""
    
    def __init__(self, api_key: str = None, model_name: str = None):
        self.api_key = api_key or settings.api_key
        if not self.api_key:
            raise RuntimeError("API_KEY not set")
        
        self.model_name = model_name or settings.gemini_embedding_model
        self.base_url = settings.gemini_base_url
    
    def name(self) -> str:
        """ChromaDB에서 요구하는 name 메서드"""
        return "gemini-embedding"
        
    def __call__(self, input: List[str]) -> List[List[float]]:
        """텍스트 리스트를 받아서 임베딩 벡터 리스트를 반환"""
        try:
            embeddings = []
            for text in input:
                # Gemini 임베딩 API 호출
                url = f"{self.base_url}/v1beta/models/text-embedding-004:embedContent"
                params = {"key": self.api_key}
                
                payload = {
                    "model": f"models/{self.model_name}",
                    "content": {
                        "parts": [{
                            "text": text
                        }]
                    }
                }
                
                headers = {
                    'Content-Type': 'application/json'
                }
                
                response = requests.post(url, params=params, json=payload, headers=headers)
                response.raise_for_status()
                
                result = response.json()
                embedding = result.get('embedding', {}).get('values', [])
                embeddings.append(embedding)
                
            return embeddings
        except Exception as e:
            log.error(f"Gemini embedding error: {e}")
            raise RuntimeError(f"Failed to generate embeddings: {e}")
