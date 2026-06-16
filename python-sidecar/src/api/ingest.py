"""
Ingest API endpoints
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import json
import os

from sqlalchemy.orm import Session
from ..db.database import SessionLocal, get_db
from ..db.models import KnowledgeItem, Chunk, ContentType, Entity, Relation, ItemEntityMention, _utcnow
from ..kg.extractor import EntityExtractor
from .chat import get_retriever

router = APIRouter()

# Entity extractor instance (lazy initialization)
entity_extractor = None


def get_entity_extractor() -> Optional[EntityExtractor]:
    """Get or create entity extractor. Returns None if LLM not configured."""
    global entity_extractor
    if entity_extractor is None:
        entity_extractor = EntityExtractor()
        if entity_extractor.llm_client is None:
            print("Entity extractor created but LLM not configured — extraction will be skipped")
    return entity_extractor


def reset_entity_extractor():
    """Reset the cached entity extractor so it picks up new settings."""
    global entity_extractor
    entity_extractor = None


def map_content_type(content_type: str) -> ContentType:
    """Map parser/API content type strings to database enum values."""
    content_type_map = {
        "pdf": ContentType.PDF,
        "markdown": ContentType.MARKDOWN,
        "code": ContentType.CODE,
        "web": ContentType.WEB,
        "audio": ContentType.AUDIO,
        "image": ContentType.IMAGE,
    }
    return content_type_map.get(content_type, ContentType.MARKDOWN)


def chunk_text(text: str, chunk_size: Optional[int] = None, overlap: Optional[int] = None) -> List[str]:
    """Split plain API text into RAG chunks.

    Uses configured chunk_size/overlap from settings when not explicitly provided.
    """
    from ..core.config import settings
    if chunk_size is None:
        chunk_size = settings.CHUNK_SIZE
    if overlap is None:
        overlap = settings.CHUNK_OVERLAP
    if not text:
        return []
    if len(text) <= chunk_size:
        return [text]

    chunks = []
    start = 0
    while start < len(text):
        end = min(start + chunk_size, len(text))
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
    return chunks


def persist_chunks_and_index(
    db: Session,
    item: KnowledgeItem,
    chunks: List[str],
    metadata: Optional[dict] = None,
):
    """Persist chunks to SQLite. Returns documents for indexing (caller should index after commit)."""
    if not chunks and item.extracted_text:
        chunks = chunk_text(item.extracted_text)

    documents = []
    for index, content in enumerate(chunks):
        chunk = Chunk(
            item_id=item.id,
            content=content,
            chunk_index=index,
            embedding_id=f"{item.id}:{index}",
        )
        db.add(chunk)
        documents.append({
            "id": chunk.embedding_id,
            "text": content,
            "metadata": {
                **(metadata or {}),
                "item_id": item.id,
                "title": item.title,
                "content_type": item.content_type.value,
                "chunk_index": index,
            },
        })
    return documents


def index_documents(documents: List[dict]):
    """Add documents to the retriever index. Call AFTER db.commit()."""
    if documents:
        get_retriever().add_documents(documents)


def extract_entities_background(item_id: str, text: str):
    """Background task to extract entities from document"""
    db_session = SessionLocal()
    try:
        extractor = get_entity_extractor()
        if extractor is None or extractor.llm_client is None:
            print(f"Skipping entity extraction for {item_id}: LLM not configured")
            return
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

            # Record item-entity association
            mention = ItemEntityMention(
                item_id=item_id,
                entity_id=entity_map[entity_data['name']],
                mention_text=entity_data['name'],
            )
            db_session.add(mention)
        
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
                        weight=relation_data.get('weight', 1.0),
                        source_item_id=item_id,
                    )
                    db_session.add(relation)
        
        db_session.commit()
        print(f"Extracted {len(entities)} entities and {len(relations)} relations from document {item_id}")
        
    except Exception as e:
        print(f"Error extracting entities from document {item_id}: {e}")
        db_session.rollback()
    finally:
        db_session.close()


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
    entities_extracted: bool = True


class KnowledgeItemResponse(BaseModel):
    """Knowledge item response"""
    id: str
    title: str
    content_type: str
    source_path: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


@router.post("/ingest", response_model=IngestResponse)
async def ingest_knowledge(request: IngestRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """Ingest a knowledge item"""
    content_type = map_content_type(request.content_type)
    metadata = request.metadata or {}
    
    # Create knowledge item
    item = KnowledgeItem(
        title=request.title,
        content_type=content_type,
        extracted_text=request.content,
        metadata_json=json.dumps(metadata) if metadata else None
    )
    db.add(item)
    db.flush()
    documents = persist_chunks_and_index(db, item, chunk_text(request.content), metadata)
    db.commit()
    db.refresh(item)
    index_documents(documents)

    # Extract entities in background if LLM is available
    extractor = get_entity_extractor()
    can_extract = extractor is not None and extractor.llm_client is not None
    if can_extract:
        background_tasks.add_task(extract_entities_background, item.id, request.content)

    return IngestResponse(
        id=item.id,
        title=item.title,
        content_type=item.content_type.value,
        status="success",
        created_at=item.created_at,
        entities_extracted=can_extract,
    )


@router.post("/ingest/file", response_model=IngestResponse)
async def ingest_file(file: UploadFile = File(...), background_tasks: BackgroundTasks = BackgroundTasks(), db: Session = Depends(get_db)):
    """Ingest a file"""
    content = await file.read()
    filename = file.filename or "unknown"
    parsed = None
    try:
        from ..parsers.factory import ParserFactory
        parsed = ParserFactory.parse_bytes(content, filename)
    except Exception as e:
        print(f"Parser failed for {filename}: {e}")

    if parsed:
        title = parsed.title or filename
        content_type = map_content_type(parsed.content_type)
        content_text = parsed.text
        metadata = {**(parsed.metadata or {}), "filename": filename}
        chunks = parsed.chunks or chunk_text(content_text)
    else:
        ext = os.path.splitext(filename.lower())[1]
        content_text = content.decode("utf-8", errors="ignore")
        title = filename
        content_type = map_content_type("code" if ext in {".py", ".js", ".ts", ".rs", ".go"} else "markdown")
        metadata = {"filename": filename, "parser": "plain_text_fallback"}
        chunks = chunk_text(content_text)
    
    # Create knowledge item
    item = KnowledgeItem(
        title=title,
        content_type=content_type,
        source_path=filename,
        extracted_text=content_text,
        metadata_json=json.dumps(metadata) if metadata else None
    )
    db.add(item)
    db.flush()
    documents = persist_chunks_and_index(db, item, chunks, metadata)
    db.commit()
    db.refresh(item)
    index_documents(documents)

    # Extract entities in background if LLM is available
    extractor = get_entity_extractor()
    can_extract = extractor is not None and extractor.llm_client is not None
    if can_extract:
        background_tasks.add_task(extract_entities_background, item.id, content_text)

    return IngestResponse(
        id=item.id,
        title=item.title,
        content_type=item.content_type.value,
        status="success",
        created_at=item.created_at,
        entities_extracted=can_extract,
    )


@router.get("/items", response_model=List[KnowledgeItemResponse])
async def list_items(db: Session = Depends(get_db)):
    """List all knowledge items"""
    items = db.query(KnowledgeItem).order_by(KnowledgeItem.created_at.desc()).all()
    return items


@router.get("/items/export")
async def export_items(db: Session = Depends(get_db)):
    """Export all knowledge items with metadata and chunks"""
    try:
        items = db.query(KnowledgeItem).order_by(KnowledgeItem.created_at.desc()).all()

        export_data = {
            "version": "1.0",
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "item_count": len(items),
            "items": []
        }

        for item in items:
            chunks = db.query(Chunk).filter(Chunk.item_id == item.id).all()

            item_data = {
                "id": item.id,
                "title": item.title,
                "content_type": item.content_type.value,
                "source_path": item.source_path,
                "extracted_text": item.extracted_text,
                "metadata": json.loads(item.metadata_json) if item.metadata_json else {},
                "created_at": item.created_at.isoformat() if item.created_at else None,
                "updated_at": item.updated_at.isoformat() if item.updated_at else None,
                "chunks": [
                    {
                        "content": c.content,
                        "chunk_index": c.chunk_index
                    }
                    for c in chunks
                ]
            }
            export_data["items"].append(item_data)

        return export_data

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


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
    
    chunks = db.query(Chunk).filter(Chunk.item_id == item_id).all()
    for chunk in chunks:
        if chunk.embedding_id:
            get_retriever().delete_document(chunk.embedding_id)

    db.delete(item)
    db.commit()
    
    return {"status": "success", "message": f"Item {item_id} deleted"}


class BulkDeleteRequest(BaseModel):
    """Bulk delete request"""
    item_ids: List[str]


@router.post("/items/bulk-delete")
async def bulk_delete_items(request: BulkDeleteRequest, db: Session = Depends(get_db)):
    """Bulk delete knowledge items"""
    try:
        deleted_count = 0
        for item_id in request.item_ids:
            item = db.query(KnowledgeItem).filter(KnowledgeItem.id == item_id).first()
            if item:
                chunks = db.query(Chunk).filter(Chunk.item_id == item_id).all()
                for chunk in chunks:
                    if chunk.embedding_id:
                        get_retriever().delete_document(chunk.embedding_id)
                db.delete(item)
                deleted_count += 1
        
        db.commit()
        return {
            "status": "success",
            "message": f"Deleted {deleted_count} items",
            "deleted_count": deleted_count
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


class ImportItemRequest(BaseModel):
    """Import item data"""
    id: Optional[str] = None
    title: str
    content_type: str
    source_path: Optional[str] = None
    extracted_text: Optional[str] = None
    metadata: Optional[dict] = None
    chunks: Optional[List[dict]] = None


class ImportRequest(BaseModel):
    """Import request"""
    items: List[ImportItemRequest]
    conflict_strategy: str = "skip"  # "skip" or "overwrite"


@router.post("/items/import")
async def import_items(request: ImportRequest, db: Session = Depends(get_db)):
    """Import knowledge items from JSON"""
    try:
        imported_count = 0
        skipped_count = 0
        errors = []
        
        for idx, item_data in enumerate(request.items):
            try:
                # Check if item already exists
                if item_data.id:
                    existing = db.query(KnowledgeItem).filter(
                        KnowledgeItem.id == item_data.id
                    ).first()
                    
                    if existing:
                        if request.conflict_strategy == "skip":
                            skipped_count += 1
                            continue
                        elif request.conflict_strategy == "overwrite":
                            old_chunks = db.query(Chunk).filter(Chunk.item_id == existing.id).all()
                            for old_chunk in old_chunks:
                                if old_chunk.embedding_id:
                                    get_retriever().delete_document(old_chunk.embedding_id)

                            # Update existing item
                            existing.title = item_data.title
                            existing.content_type = map_content_type(item_data.content_type)
                            existing.source_path = item_data.source_path
                            existing.extracted_text = item_data.extracted_text
                            existing.metadata_json = json.dumps(item_data.metadata) if item_data.metadata else None
                            existing.updated_at = _utcnow()
                            db.flush()
                            
                            # Delete old chunks
                            db.query(Chunk).filter(Chunk.item_id == existing.id).delete()
                            
                            chunks = [chunk_data.get("content", "") for chunk_data in (item_data.chunks or [])]
                            if not chunks and item_data.extracted_text:
                                chunks = chunk_text(item_data.extracted_text)
                            persist_chunks_and_index(db, existing, chunks, item_data.metadata)
                            
                            imported_count += 1
                            continue
                
                # Create new item
                content_type = map_content_type(item_data.content_type)
                
                item = KnowledgeItem(
                    id=item_data.id if item_data.id else None,
                    title=item_data.title,
                    content_type=content_type,
                    source_path=item_data.source_path,
                    extracted_text=item_data.extracted_text,
                    metadata_json=json.dumps(item_data.metadata) if item_data.metadata else None
                )
                db.add(item)
                db.flush()
                
                # Add chunks
                chunks = [chunk_data.get("content", "") for chunk_data in (item_data.chunks or [])]
                if not chunks and item_data.extracted_text:
                    chunks = chunk_text(item_data.extracted_text)
                persist_chunks_and_index(db, item, chunks, item_data.metadata)
                
                imported_count += 1
                
            except Exception as e:
                errors.append({
                    "index": idx,
                    "title": item_data.title,
                    "error": str(e)
                })
        
        db.commit()
        
        return {
            "status": "success",
            "imported_count": imported_count,
            "skipped_count": skipped_count,
            "error_count": len(errors),
            "errors": errors[:10]
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
