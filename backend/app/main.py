from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.interviews import router as interviews_router
from app.core.config import settings
from app.database import models  # noqa: F401  (registers tables on Base.metadata)
from app.database.db import Base, engine


@asynccontextmanager
async def lifespan(_: FastAPI):
    # shortcut: create_all instead of migrations, add Alembic when the schema stabilizes
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(interviews_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
