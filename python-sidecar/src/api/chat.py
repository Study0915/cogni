"""
Chat API endpoints with RAG support
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
import json

from ..db.database import get_db

from ..llm.client import LLMClient
from ..llm.prompts import create_rag_messages, create_simple_messages
from ..rag.unified_retriever import UnifiedRetriever, normalize_score
from .settings import load_settings

router = APIRouter()

# Initialize components (will be properly initialized later)
llm_client = None


def get_llm_client() -> Optional[LLMClient]:
    """Get or create LLM client. Returns None if not configured."""
    global llm_client
    if llm_client is None:
        saved_settings = load_settings()
        llm_client = LLMClient(
            api_key=saved_settings.api_key or None,
            provider=saved_settings.llm_provider,
            model=saved_settings.llm_model,
        )
        if llm_client.is_configured():
            print(f"Using {saved_settings.llm_provider} with model {saved_settings.llm_model}")
        else:
            print("Warning: LLM API key not configured")
            llm_client = None
    return llm_client


def reset_llm_client():
    """Force the next chat request to reload saved LLM settings."""
    global llm_client
    llm_client = None


def get_retriever() -> UnifiedRetriever:
    """Get the unified retriever singleton"""
    return UnifiedRetriever.get_instance()


class ChatMessage(BaseModel):
    """Chat message model"""
    role: str
    content: str


class ChatRequest(BaseModel):
    """Chat request model"""
    message: str
    use_rag: bool = True
    chat_history: Optional[List[ChatMessage]] = None
    n_results: int = 3


class ChatResponse(BaseModel):
    """Chat response model"""
    response: str
    sources: Optional[List[Dict]] = None


def _normalize_sources(raw_results: List[Dict]) -> List[Dict]:
    """Normalize scores in raw retrieval results to match search contract"""
    from ..rag.simple_vectorstore import SimpleVectorStore

    ret = get_retriever()
    if isinstance(ret.vector_store, SimpleVectorStore):
        score_source = "simple_vector"
    else:
        score_source = "chromadb"

    normalized = []
    for result in raw_results:
        raw_score = result.get("score", 0.0)
        norm = normalize_score(raw_score, score_source)
        normalized.append({
            "id": result.get("id", ""),
            "text": result.get("text", ""),
            "metadata": result.get("metadata", {}),
            "score": norm["score"],
            "score_source": norm["source"],
            "confidence": norm["confidence"],
        })
    return normalized


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest, db: Session = Depends(get_db)):
    """Send a chat message with optional RAG"""
    try:
        client = get_llm_client()
        if client is None:
            raise HTTPException(
                status_code=503,
                detail="LLM API key not configured. Please configure an API key in Settings."
            )

        ret = get_retriever()
        ret.ensure_loaded(db_session=db)

        # Convert chat history
        history = None
        if request.chat_history:
            history = [{"role": msg.role, "content": msg.content} for msg in request.chat_history]

        # Get relevant documents if using RAG
        sources = None
        if request.use_rag:
            raw_results, _ = ret.search(request.message, n_results=request.n_results)
            sources = _normalize_sources(raw_results)
            messages = create_rag_messages(request.message, sources, history)
        else:
            messages = create_simple_messages(request.message, history)

        # Get response from LLM
        response = client.chat(messages)

        return ChatResponse(
            response=response,
            sources=sources
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat/stream")
async def chat_stream(request: ChatRequest, db: Session = Depends(get_db)):
    """Stream a chat response"""
    try:
        client = get_llm_client()
        if client is None:
            raise HTTPException(
                status_code=503,
                detail="LLM API key not configured. Please configure an API key in Settings."
            )

        ret = get_retriever()
        ret.ensure_loaded(db_session=db)

        # Convert chat history
        history = None
        if request.chat_history:
            history = [{"role": msg.role, "content": msg.content} for msg in request.chat_history]

        # Get relevant documents if using RAG
        sources = []
        if request.use_rag:
            raw_results, _ = ret.search(request.message, n_results=request.n_results)
            sources = _normalize_sources(raw_results)
            messages = create_rag_messages(request.message, sources, history)
        else:
            messages = create_simple_messages(request.message, history)
        
        # Stream response
        async def generate():
            # First send sources
            if sources:
                yield f"data: {json.dumps({'type': 'sources', 'data': sources})}\n\n"
            
            # Then stream response
            for chunk in client.chat_stream(messages):
                yield f"data: {json.dumps({'type': 'content', 'data': chunk})}\n\n"
            
            # End signal
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
        
        return StreamingResponse(generate(), media_type="text/event-stream")

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chat/health")
async def chat_health():
    """Check chat service health"""
    saved_settings = load_settings()
    client = get_llm_client()
    configured = client is not None
    return {
        "status": "healthy" if configured else "degraded",
        "llm_provider": saved_settings.llm_provider,
        "llm_model": saved_settings.llm_model,
        "configured": configured,
    }
