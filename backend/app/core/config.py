from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BASE_DIR.parent / ".env"
# Resolved against the backend/ directory so the DB path does not depend on the cwd.
DEFAULT_DATABASE_URL = f"sqlite:///{(BASE_DIR / 'interviewsim.db').as_posix()}"
DEFAULT_AUTH_SECRET = "dev-insecure-secret-change-me-0123456789"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ENV_FILE, env_file_encoding="utf-8")

    APP_NAME: str = "InterviewSim"
    FRONTEND_ORIGIN: str = "http://localhost:5173"
    # SQLite by default; set a Postgres URL to deploy, no code changes needed.
    DATABASE_URL: str = DEFAULT_DATABASE_URL
    LLM_BASE_URL: str = "https://openrouter.ai/api/v1"
    # No default: evaluation is unavailable until a model is configured.
    LLM_MODEL: str = ""
    LLM_API_KEY: str = ""
    AUTH_SECRET: str = DEFAULT_AUTH_SECRET
    AUTH_TOKEN_TTL_HOURS: int = 168
    ALLOW_ANONYMOUS: bool = True


settings = Settings()
