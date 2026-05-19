"""
Ingest API endpoints
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import json

from sqlalchemy.orm import Session
from ..db.database import get_db
from ..db.models import KnowledgeItem, Chunk, ContentType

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

    class Config:
        from_attributes = True


@router.post("/ingest", response_model=IngestResponse)
async def ingest_knowledge(request: IngestRequest, db: Session = Depends(get_db)):
    """Ingest a knowledge item"""
    # Map content type string to enum
    content_type_map = {
        "pdf": ContentType.PDF,
        "markdown": ContentType.MARKDOWN,
        "code": ContentType.CODE,
        "web": ContentType.WEB,
        "audio": ContentType.AUDIO,
        "image": ContentType.IMAGE,
    }
    
    content_type = content_type_map.get(request.content_type, ContentType.MARKDOWN)
    
    # Create knowledge item
    item = KnowledgeItem(
        title=request.title,
        content_type=content_type,
        extracted_text=request.content,
        metadata_json=json.dumps(request.metadata) if request.metadata else None
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    
    return IngestResponse(
        id=item.id,
        title=item.title,
        content_type=item.content_type.value,
        status="success",
        created_at=item.created_at
    )


@router.post("/ingest/file", response_model=IngestResponse)
async def ingest_file(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Ingest a file"""
    # Read file content
    content = await file.read()
    content_text = content.decode("utf-8", errors="ignore")
    
    # Determine content type from filename
    filename = file.filename or "unknown"
    if filename.endswith(".pdf"):
        content_type = ContentType.PDF
    elif filename.endswith(".md"):
        content_type = ContentType.MARKDOWN
    elif filename.endswith((".py", ".js", ".ts", ".rs", ".go")):
        content_type = ContentType.CODE
    else:
        content_type = ContentType.MARKDOWN
    
    # Create knowledge item
    item = KnowledgeItem(
        title=filename,
        content_type=content_type,
        source_path=filename,
        extracted_text=content_text
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    
    return IngestResponse(
        id=item.id,
        title=item.title,
        content_type=item.content_type.value,
        status="success",
        created_at=item.created_at
    )


@router.get("/items", response_model=List[KnowledgeItemResponse])
async def list_items(db: Session = Depends(get_db)):
    """List all knowledge items"""
    items = db.query(KnowledgeItem).order_by(KnowledgeItem.created_at.desc()).all()
    return items


@router.get("/items/{item_id}")
async def get_item(item_id: str, db: Session = Depends(get_db)):
    """Get a knowledge item by ID"""
    item = db.query(KnowledgeItem).filter(KnowledgeItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Get associated chunks
    chunks = db.query(Chunk).filter(Chunk.item_id == item_id).all()
    
    return {
        "id": item.id,
        "title": item.title,
        "content_type": item.content_type.value,
        "source_path": item.source_path,
        "extracted_text": item.extracted_text,
        "metadata": json.loads(item.metadata_json) if item.metadata_json else None,
        "created_at": item.created_at,
        "updated_at": item.updated_at,
        "chunks": [{"id": c.id, "content": c.content, "chunk_index": c.chunk_index} for c in chunks]
    }


@router.delete("/items/{item_id}")
async def delete_item(item_id: str, db: Session = Depends(get_db)):
    """Delete a knowledge item"""
    item = db.query(KnowledgeItem).filter(KnowledgeItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    db.delete(item)
    db.commit()
    
    return {"status": "success", "message": f"Item {item_id} deleted"}
