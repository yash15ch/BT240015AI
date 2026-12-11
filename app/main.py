"""FastAPI application entrypoint, database initialization, CORS, and routers."""

import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

load_dotenv(override=False)

from app.ai_service import get_active_ai_status  # noqa: E402
from app.database import Base, DATABASE_URL, engine  # noqa: E402
from app.routes import assessment, auth, copilot, resume  # noqa: E402


def _ensure_sqlite_migrations() -> None:
    """Safely add newly introduced JSON columns when upgrading an existing SQLite DB."""
    if not DATABASE_URL.startswith("sqlite"):
        return
    with engine.begin() as conn:
        cols = {
            row[1]
            for row in conn.execute(text("PRAGMA table_info(mock_interview_sessions)")).fetchall()
        }
        if cols:
            for col_name in ("questions_asked", "candidate_transcripts", "ai_feedback"):
                if col_name not in cols:
                    conn.execute(
                        text(
                            f"ALTER TABLE mock_interview_sessions ADD COLUMN {col_name} JSON NOT NULL DEFAULT '[]'"
                        )
                    )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure database tables and incremental SQLite columns exist on startup."""
    Base.metadata.create_all(bind=engine)
    _ensure_sqlite_migrations()
    yield


app = FastAPI(
    title="CareerCoPilot API",
    description="AI ATS Resume Analyzer & Placement Prediction Platform",
    version="1.0.0",
    lifespan=lifespan,
)

raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(resume.router)
app.include_router(assessment.router)
app.include_router(copilot.router)


@app.get("/api/health", tags=["System"])
def health_check() -> dict[str, str]:
    """Liveness check endpoint reporting active AI engine status."""
    return {
        "status": "ok",
        "service": "CareerCoPilot API",
        "ai_engine": get_active_ai_status(),
    }
