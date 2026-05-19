"""
Ingest API endpoints
"""

from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

router = APIRouter()


class IngestRequest(BaseModel):
    """Ingest request model"""
    title: str
    content_type: str
    content: str
    metadata: Optional[dict] = None


class IngestResponse(BaseModel):
    """Ingest response model"""
    id: str
    title: str
    content_type: str
    status: str
    created_at: datetime


class KnowledgeItemResponse(BaseModel):
    """Knowledge item response"""
    id: str
    title: str
    content_type: str
    source_path: Optional[str]
    created_at: datetime


# In-memory storage for testing (will be replaced with SQLite)
knowledge_store: dict = {}


@router.post("/ingest", response_model=IngestResponse)
async def ingest_knowledge(request: IngestRequest):
    """Ingest a knowledge item"""
    import uuid
    from datetime import datetime
    
    item_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Store in memory (temporary)
    knowledge_store[item_id] = {
        "id": item_id,
        "title": request.title,
        "content_type": request.content_type,
        "content": request.content,
        "metadata": request.metadata,
        "created_at": now,
    }
    
    return IngestResponse(
        id=item_id,
        title=request.title,
        content_type=request.content_type,
        status="success",
        created_at=now
    )


@router.post("/ingest/file")
async def ingest_file(file: UploadFile = File(...)):
    """Ingest a file"""
    import uuid
    from datetime import datetime
    
    # Read file content
    content = await file.read()
    content_text = content.decode("utf-8", errors="ignore")
    
    # Determine content type from filename
    filename = file.filename or "unknown"
    if filename.endswith(".pdf"):
        content_type = "pdf"
    elif filename.endswith(".md"):
        content_type = "markdown"
    elif filename.endswith((".py", ".js", ".ts", ".rs", ".go")):
        content_type = "code"
    else:
        content_type = "text"
    
    item_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    knowledge_store[item_id] = {
        "id": item_id,
        "title": filename,
        "content_type": content_type,
        "content": content_text,
        "source_path": filename,
        "created_at": now,
    }
    
    return IngestResponse(
        id=item_id,
        title=filename,
        content_type=content_type,
        status="success",
        created_at=now
    )


@router.get("/items", response_model=List[KnowledgeItemResponse])
async def list_items():
    """List all knowledge items"""
    items = []
    for item_id, item in knowledge_store.items():
        items.append(KnowledgeItemResponse(
            id=item["id"],
            title=item["title"],
            content_type=item["content_type"],
            source_path=item.get("source_path"),
            created_at=item["created_at"]
        ))
    return items


@router.get("/items/{item_id}")
async def get_item(item_id: str):
    """Get a knowledge item by ID"""
    if item_id not in knowledge_store:
        raise HTTPException(status_code=404, detail="Item not found")
    return knowledge_store[item_id]
