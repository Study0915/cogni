"""
Cogni Python Sidecar - AI processing backend
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import uvicorn

from .api.health import router as health_router
from .api.ingest import router as ingest_router
from .api.chat import router as chat_router
from .api.graph import router as graph_router
from .api.insights import router as insights_router
from .api.tags import router as tags_router
from .db.database import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database on startup"""
    print("Initializing database...")
    init_db()
    print("Database initialized!")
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
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health_router, tags=["health"])
app.include_router(ingest_router, prefix="/api", tags=["ingest"])
app.include_router(chat_router, prefix="/api", tags=["chat"])
app.include_router(graph_router, prefix="/api", tags=["graph"])
app.include_router(insights_router, prefix="/api", tags=["insights"])
app.include_router(tags_router, prefix="/api", tags=["tags"])


@app.get("/")
async def root():
    """Root endpoint"""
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
    uvicorn.run(app, host="127.0.0.1", port=8000)
