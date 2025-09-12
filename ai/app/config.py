from pathlib import Path
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent

class Settings(BaseSettings):
    # 기본값은 코드로, 키는 .env/환경변수로
    chroma_persist_dir: str = "./storage/chroma/chroma_db"
    embedding_model: str = "intfloat/multilingual-e5-base"

    # 키들은 .env에서 자동 주입 (예: API_KEY=..., GEMINI_API_KEY=...)
    api_key: SecretStr | None = None

    # Gemini
    gemini_base_url: str = "https://gms.ssafy.io/gmsapi/generativelanguage.googleapis.com"
    gemini_model: str = "gemini-2.5-pro"
    gemini_embedding_model: str = "gemini-embedding-exp-03-07"
    gemini_api_key: str  = "AIzaSyBuEGZ7e87HLfliNAZy-4hMSp5yUqhkqSU"
    gemini_live_model: str = "gemini-live-2.5-flash-preview"
    gemini_live_ws_url: str = (
        "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent"
    )

    # OpenAI
    openai_base_url: str = "https://gms.ssafy.io/gmsapi/api.openai.com/v1"
    openai_model: str = "gpt-5"
    openai_embedding_model: str = "text-embedding-3-small"

    # 선택 프로바이더
    llm_provider: str = "gemini"

    # .env 로딩 설정 (프로젝트 루트의 .env를 확실히 집어주고 싶다면 BASE_DIR 활용)
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        # env_prefix=""  # 필요시 공통 프리픽스 사용
    )

settings = Settings()
