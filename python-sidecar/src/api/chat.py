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
from ..rag.retriever import Retriever
from ..rag.embedder import LocalEmbedder, MockEmbedder

router = APIRouter()

# Initialize components (will be properly initialized later)
llm_client = None
retriever = None


def get_llm_client() -> LLMClient:
    """Get or create LLM client"""
    global llm_client
    if llm_client is None:
        try:
            from ..core.config import settings
            llm_client = LLMClient(
                provider=settings.DEFAULT_LLM_PROVIDER,
                model=settings.DEFAULT_LLM_MODEL
            )
            if not llm_client.is_configured():
                print("Warning: LLM API key not configured, using mock client")
                llm_client = MockLLMClient()
            else:
                print(f"Using {settings.DEFAULT_LLM_PROVIDER} with model {settings.DEFAULT_LLM_MODEL}")
        except Exception as e:
            print(f"Error initializing LLM client: {e}")
            llm_client = MockLLMClient()
    return llm_client


def get_retriever() -> Retriever:
    """Get or create retriever"""
    global retriever
    if retriever is None:
        try:
            # Try to use local embedder first
            from ..rag.embedder import LocalEmbedder
            embedder = LocalEmbedder()
            retriever = Retriever(embedder=embedder)
            print("Using local embedding model")
        except Exception as e:
            print(f"Failed to initialize local embedder: {e}")
            print("Falling back to mock embedder")
            retriever = Retriever(embedder=MockEmbedder())
    return retriever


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
            results = ret.retrieve(request.message, n_results=request.n_results)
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
            results = ret.retrieve(request.message, n_results=request.n_results)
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
    client = get_llm_client()
    return {
        "status": "healthy",
        "llm_provider": client.provider,
        "llm_model": client.model,
        "configured": client.is_configured()
    }
