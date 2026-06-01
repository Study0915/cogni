"""
Cogni Python Sidecar - AI processing backend
"""

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import uvicorn
import os
from typing import List

from .api.health import router as health_router
from .api.ingest import router as ingest_router
from .api.chat import router as chat_router
from .api.graph import router as graph_router
from .api.insights import router as insights_router
from .api.tags import router as tags_router
from .api.settings import router as settings_router
from .api.search import router as search_router
from .db.database import init_db
from .core.auth import verify_api_key
from .core.logging import setup_logging, get_logger

# Setup logging
log_level = os.getenv("COGNI_LOG_LEVEL", "INFO")
log_file = os.getenv("COGNI_LOG_FILE", None)
setup_logging(log_level=log_level, log_file=log_file)
logger = get_logger(__name__)


def get_allowed_origins() -> List[str]:
    """Get allowed CORS origins from environment variable"""
    origins_str = os.getenv("COGNI_CORS_ORIGINS", "http://localhost:1420,http://127.0.0.1:1420")
    return [origin.strip() for origin in origins_str.split(",")]


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database on startup"""
    logger.info("Initializing database...")
    init_db()
    logger.info("Database initialized!")
    yield


app = FastAPI(
    title="Cogni Sidecar",
    description="AI processing backend for Cogni",
    version="0.1.0",
    lifespan=lifespan,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-API-Key"],
)

# Include routers with authentication
app.include_router(health_router, tags=["health"])
app.include_router(
    ingest_router,
    prefix="/api",
    tags=["ingest"],
    dependencies=[Depends(verify_api_key)]
)
app.include_router(
    chat_router,
    prefix="/api",
    tags=["chat"],
    dependencies=[Depends(verify_api_key)]
)
app.include_router(
    graph_router,
    prefix="/api",
    tags=["graph"],
    dependencies=[Depends(verify_api_key)]
)
app.include_router(
    insights_router,
    prefix="/api",
    tags=["insights"],
    dependencies=[Depends(verify_api_key)]
)
app.include_router(
    tags_router,
    prefix="/api",
    tags=["tags"],
    dependencies=[Depends(verify_api_key)]
)
app.include_router(
    settings_router,
    prefix="/api",
    tags=["settings"],
    dependencies=[Depends(verify_api_key)]
)
app.include_router(
    search_router,
    prefix="/api",
    tags=["search"],
    dependencies=[Depends(verify_api_key)]
)


@app.get("/")
async def root():
    """Root endpoint"""
    logger.info("Root endpoint accessed")
    return {
        "message": "Cogni Sidecar is running",
        "version": "0.1.0",
        "docs": "/docs"
    }


@app.post("/api/greet")
async def greet(name: str = "World"):
    """Greet endpoint for testing"""
    return {"message": f"Hello, {name}! From Cogni Python Sidecar"}


if __name__ == "__main__":
    host = os.getenv("COGNI_HOST", "127.0.0.1")
    port = int(os.getenv("COGNI_PORT", "8000"))
    uvicorn.run(app, host=host, port=port)
