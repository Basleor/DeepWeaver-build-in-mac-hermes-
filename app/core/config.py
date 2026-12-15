from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    # DeepSeek API (OpenAI-compatible)
    # Optional at startup: core CRUD and the cognitive map work without a key;
    # AI-assisted endpoints return HTTP 503 until a key is configured.
    deepseek_api_key: str = ""
    deepseek_model: str = "deepseek-chat"
    deepseek_base_url: str = "https://api.deepseek.com/v1"
    deepseek_max_tokens_default: int = 2048
    deepseek_max_tokens_chapter: int = 4096

    # Database (SQLite, local-first)
    database_url: str = "sqlite:///./deepweaver.db"

    # Service
    backend_port: int = 8000
    allowed_origins: str = "http://localhost:5173,http://localhost:3000"

    @property
    def allowed_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",")]


settings = Settings()
