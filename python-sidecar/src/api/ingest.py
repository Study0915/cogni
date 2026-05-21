"""
Ingest API endpoints
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import json

from sqlalchemy.orm import Session
from ..db.database import get_db
from ..db.models import KnowledgeItem, Chunk, ContentType, Entity, Relation
from ..kg.extractor import EntityExtractor

router = APIRouter()

# Entity extractor instance (lazy initialization)
entity_extractor = None


def get_entity_extractor() -> EntityExtractor:
    """Get or create entity extractor"""
    global entity_extractor
    if entity_extractor is None:
        try:
            entity_extractor = EntityExtractor()
            print("Initialized entity extractor")
        except Exception as e:
            print(f"Failed to initialize entity extractor: {e}")
            from ..kg.extractor import MockEntityExtractor
            entity_extractor = MockEntityExtractor()
    return entity_extractor


def extract_entities_background(item_id: str, text: str, db_session):
    """Background task to extract entities from document"""
    try:
        extractor = get_entity_extractor()
        entities, relations = extractor.extract_from_document(text, item_id)
        
        # Save entities to database
        entity_map = {}  # name -> entity_id
        for entity_data in entities:
            # Check if entity already exists
            existing_entity = db_session.query(Entity).filter(
                Entity.name == entity_data['name']
            ).first()
            
            if existing_entity:
                # Update mention count
                existing_entity.mention_count += 1
                entity_map[entity_data['name']] = existing_entity.id
            else:
                # Create new entity
                entity = Entity(
                    name=entity_data['name'],
                    entity_type=entity_data['type'],
                    mention_count=1
                )
                db_session.add(entity)
                db_session.flush()  # Get the ID
                entity_map[entity_data['name']] = entity.id
        
        # Save relations to database
        for relation_data in relations:
            source_id = entity_map.get(relation_data['source'])
            target_id = entity_map.get(relation_data['target'])
            
            if source_id and target_id:
                # Check if relation already exists
                existing_relation = db_session.query(Relation).filter(
                    Relation.source_entity_id == source_id,
                    Relation.target_entity_id == target_id,
                    Relation.relation_type == relation_data['relation_type']
                ).first()
                
                if not existing_relation:
                    relation = Relation(
                        source_entity_id=source_id,
                        target_entity_id=target_id,
                        relation_type=relation_data['relation_type'],
                        weight=relation_data.get('weight', 1.0)
                    )
                    db_session.add(relation)
        
        db_session.commit()
        print(f"Extracted {len(entities)} entities and {len(relations)} relations from document {item_id}")
        
    except Exception as e:
        print(f"Error extracting entities from document {item_id}: {e}")
        db_session.rollback()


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
async def ingest_knowledge(request: IngestRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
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
    
    # Extract entities in background
    background_tasks.add_task(extract_entities_background, item.id, request.content, db)
    
    return IngestResponse(
        id=item.id,
        title=item.title,
        content_type=item.content_type.value,
        status="success",
        created_at=item.created_at
    )


@router.post("/ingest/file", response_model=IngestResponse)
async def ingest_file(file: UploadFile = File(...), background_tasks: BackgroundTasks = BackgroundTasks(), db: Session = Depends(get_db)):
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
    
    # Extract entities in background
    background_tasks.add_task(extract_entities_background, item.id, content_text, db)
    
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
