from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BASE_DIR.parent / ".env"
# Resolved against the backend/ directory so the DB path does not depend on the cwd.
DEFAULT_DATABASE_URL = f"sqlite:///{(BASE_DIR / 'interviewsim.db').as_posix()}"
DEFAULT_AUTH_SECRET = "dev-insecure-secret-change-me-0123456789"


def deployment_secret_error(secret: str, allow_anonymous: bool) -> str | None:
    """Return the production-blocking AUTH_SECRET problem, if there is one."""
    if not allow_anonymous and secret == DEFAULT_AUTH_SECRET:
        return (
            "AUTH_SECRET is still the default development value. "
            "Set AUTH_SECRET to a random 32+ byte value before setting "
            "ALLOW_ANONYMOUS=False."
        )
    return None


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

    @field_validator("DATABASE_URL")
    @classmethod
    def _normalise_database_url(cls, value: str) -> str:
        # Hosts hand out postgres:// or postgresql://; SQLAlchemy needs the driver.
        for prefix in ("postgres://", "postgresql://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value[len(prefix) :]
        return value


settings = Settings()
