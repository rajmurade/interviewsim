from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ENV_FILE, env_file_encoding="utf-8")

    APP_NAME: str = "InterviewSim"
    FRONTEND_ORIGIN: str = "http://localhost:5173"
    # SQLite by default; point this at a Postgres URL to deploy, no code changes needed.
    DATABASE_URL: str = "sqlite:///./interviewsim.db"
    LLM_API_KEY: str = ""


settings = Settings()
