from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Application settings loaded from environment variables and .env."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = Field(default="SpecForge API")
    app_version: str = Field(default="0.1.0")
    log_level: str = Field(default="INFO")

    database_url: str = Field(default="sqlite:///var/specforge.db")
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:3000"])

    llm_provider: Literal["mock", "vertex"] = Field(default="mock")
    llm_model: str = Field(default="claude-haiku-5-5")
    llm_effort: Literal["low", "medium", "high"] = Field(default="low")
    llm_monthly_budget_usd: float = Field(default=2.0, ge=0.0)

    google_cloud_project: str = Field(default="")
    google_cloud_region: str = Field(default="global")

    def resolved_database_url(self) -> str:
        """Resolve relative SQLite file paths against the backend root directory."""
        prefix = "sqlite:///"
        if not self.database_url.startswith(prefix):
            return self.database_url
        raw_path = self.database_url[len(prefix) :]
        if raw_path == ":memory:" or raw_path.startswith("/"):
            return self.database_url
        abs_path = (BACKEND_ROOT / raw_path).resolve()
        abs_path.parent.mkdir(parents=True, exist_ok=True)
        return f"{prefix}{abs_path}"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
