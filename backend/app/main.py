import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select, text

from app.api.auth import router as auth_router
from app.api.evaluations import router as evaluations_router
from app.api.interviews import router as interviews_router
from app.api.performance import router as performance_router
from app.api.questions import router as questions_router
from app.api.reports import router as reports_router
from app.api.responses import router as responses_router
from app.core.config import DEFAULT_AUTH_SECRET, deployment_secret_error, settings
from app.database import models  # noqa: F401  (registers tables on Base.metadata)
from app.database.db import Base, SessionLocal, engine
from app.database.models import Question
from app.seed.seed import seed_questions

logger = logging.getLogger(__name__)

if settings.AUTH_SECRET == DEFAULT_AUTH_SECRET:
    logger.warning(
        "AUTH_SECRET is still the default development value. "
        "Set AUTH_SECRET before exposing this server."
    )


@asynccontextmanager
async def lifespan(_: FastAPI):
    problem = deployment_secret_error(settings.AUTH_SECRET, settings.ALLOW_ANONYMOUS)
    if problem is not None:
        raise RuntimeError(problem)
    # shortcut: create_all instead of migrations, add Alembic when the schema stabilizes
    Base.metadata.create_all(bind=engine)
    # create_all cannot add a constraint to an existing table, so back the
    # one-evaluation-per-response rule with a unique index on old databases.
    with engine.begin() as connection:
        connection.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS ux_evaluations_response_id "
                "ON evaluations (response_id)"
            )
        )
    with SessionLocal() as db:
        if db.scalar(select(func.count()).select_from(Question)) == 0:
            seed_questions(db)
    yield


app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(interviews_router)
app.include_router(questions_router)
app.include_router(responses_router)
app.include_router(evaluations_router)
app.include_router(reports_router)
app.include_router(performance_router)


@app.get("/health")
def health() -> dict[str, str | bool]:
    return {
        "status": "ok",
        "llm_configured": bool(settings.LLM_API_KEY and settings.LLM_MODEL),
    }
