from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from . import __version__
from .config import settings
from .database import init_db
from .routers import admin, ai, auth, claims, dashboard, notifications, reports
from .routers.ai import system_status_payload
from .seed import seed_database

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("findora")


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    if settings.seed_demo_data:
        try:
            seeded = seed_database()
            if seeded:
                logger.info("Demo database seeded successfully")
        except Exception:
            logger.exception("Demo seed failed; the API is still available")
    from .services.embeddings import embedding_service
    from .services.vector_store import vector_store

    status = embedding_service.status()
    logger.info("Embedding engine: %s", status["image_engine"])
    logger.info("Vector engine: %s", vector_store.status()["engine"])
    logger.info("FINDORA API ready at http://localhost:8000/docs")
    yield


app = FastAPI(
    title="FINDORA API",
    description=(
        "AI-Powered Smart Campus Lost & Found System for AWS Archathon 2026 (PS-06). "
        "Matching compares LOST reports with FOUND reports only. Ownership approval is "
        "always an administrator decision; AI assistance never grants ownership."
    ),
    version=__version__,
    lifespan=lifespan,
    contact={"name": "Team ABHEDYA", "url": "https://github.com/"},
    license_info={"name": "MIT"},
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_origin_regex=settings.cors_origin_regex or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(settings.upload_dir)), name="uploads")

for router in (
    auth.router,
    reports.router,
    claims.router,
    dashboard.router,
    notifications.router,
    admin.router,
    ai.router,
):
    app.include_router(router, prefix=settings.api_prefix)


@app.get("/", tags=["System"])
def root():
    return {
        "app": "FINDORA",
        "version": __version__,
        "team": "ABHEDYA",
        "event": "AWS Archathon 2026 · PS-06",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health", tags=["System"])
def health():
    return {"status": "ok", "app": "FINDORA", "version": __version__}


@app.get("/api/system/status", tags=["System"])
def system_status():
    return system_status_payload()
