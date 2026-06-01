"""
Chat API endpoints with RAG support
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Dict, Optional
import json

from ..llm.client import LLMClient, MockLLMClient
from ..llm.prompts import create_rag_messages, create_simple_messages
from ..rag.unified_retriever import UnifiedRetriever
from .settings import load_settings

router = APIRouter()

# Initialize components (will be properly initialized later)
llm_client = None


def get_llm_client() -> LLMClient:
    """Get or create LLM client"""
    global llm_client
    if llm_client is None:
        try:
            saved_settings = load_settings()
            llm_client = LLMClient(
                api_key=saved_settings.api_key or None,
                provider=saved_settings.llm_provider,
                model=saved_settings.llm_model,
            )
            if not llm_client.is_configured():
                print("Warning: LLM API key not configured, using mock client")
                llm_client = MockLLMClient()
            else:
                print(f"Using {saved_settings.llm_provider} with model {saved_settings.llm_model}")
        except Exception as e:
            print(f"Error initializing LLM client: {e}")
            llm_client = MockLLMClient()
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


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Send a chat message with optional RAG"""
    try:
        client = get_llm_client()
        ret = get_retriever()
        
        # Convert chat history
        history = None
        if request.chat_history:
            history = [{"role": msg.role, "content": msg.content} for msg in request.chat_history]
        
        # Get relevant documents if using RAG
        sources = None
        if request.use_rag:
            results = ret.search(request.message, n_results=request.n_results)
            sources = results
            messages = create_rag_messages(request.message, results, history)
        else:
            messages = create_simple_messages(request.message, history)
        
        # Get response from LLM
        response = client.chat(messages)
        
        return ChatResponse(
            response=response,
            sources=sources
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat/stream")
async def chat_stream(request: ChatRequest):
    """Stream a chat response"""
    try:
        client = get_llm_client()
        ret = get_retriever()
        
        # Convert chat history
        history = None
        if request.chat_history:
            history = [{"role": msg.role, "content": msg.content} for msg in request.chat_history]
        
        # Get relevant documents if using RAG
        sources = []
        if request.use_rag:
            results = ret.search(request.message, n_results=request.n_results)
            sources = results
            messages = create_rag_messages(request.message, results, history)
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
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chat/health")
async def chat_health():
    """Check chat service health"""
    saved_settings = load_settings()
    client = get_llm_client()
    return {
        "status": "healthy",
        "llm_provider": saved_settings.llm_provider,
        "llm_model": saved_settings.llm_model,
        "configured": bool(saved_settings.api_key) and client.is_configured()
    }
