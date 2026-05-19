"""
Cogni Python Sidecar - AI processing backend
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

app = FastAPI(
    title="Cogni Sidecar",
    description="AI processing backend for Cogni",
    version="0.1.0",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """Root endpoint"""
    return {"message": "Cogni Sidecar is running"}


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "version": "0.1.0"}


@app.post("/api/greet")
async def greet(name: str = "World"):
    """Greet endpoint for testing"""
    return {"message": f"Hello, {name}! From Cogni Python Sidecar"}


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
