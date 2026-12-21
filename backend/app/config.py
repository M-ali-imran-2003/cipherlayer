from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Comma-separated list of frontend origins allowed by CORS (no trailing slash).
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    # How many encrypt/decrypt jobs may run at once (protects the small free-tier server).
    max_concurrent_jobs: int = 2
    busy_timeout_seconds: float = 20.0
    # Used from Phase 5 (Supabase Postgres connection string).
    database_url: str | None = None

    @property
    def origins(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.allowed_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
