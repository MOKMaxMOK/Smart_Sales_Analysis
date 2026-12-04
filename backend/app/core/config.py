from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str = "postgresql+psycopg2://salesai:salesai_local@localhost:5432/salesai"
    mongo_url: str = "mongodb://localhost:27017"
    redis_url: str = "redis://localhost:6379/0"
    jwt_secret: str = "local-development-only-change-me"
    deepseek_api_key: str = ""
    gemini_api_key: str = ""
    ai_provider: str = "deepseek"
    cors_origins: str = "http://localhost:3000"
    access_token_expire_minutes: int = 1440
    upload_dir: str = "/tmp/salesai_uploads"


@lru_cache
def get_settings() -> Settings:
    return Settings()
