"""
Tags API endpoints
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from sqlalchemy.orm import Session
from ..db.database import get_db
from ..db.models import KnowledgeItem
import json

router = APIRouter()


class TagCreate(BaseModel):
    name: str
    color: Optional[str] = None


class TagResponse(BaseModel):
    id: str
    name: str
    color: str
    count: int


# In-memory tag storage (would be database in production)
tags_db = {}


@router.get("/tags", response_model=List[TagResponse])
async def get_tags(db: Session = Depends(get_db)):
    """Get all tags"""
    try:
        # Get all items and extract tags
        items = db.query(KnowledgeItem).all()
        
        tag_counts = {}
        for item in items:
            if item.metadata_json:
                try:
                    metadata = json.loads(item.metadata_json)
                    item_tags = metadata.get("tags", [])
                    for tag in item_tags:
                        tag_counts[tag] = tag_counts.get(tag, 0) + 1
                except (json.JSONDecodeError, AttributeError):
                    pass
        
        # Format response
        tags = []
        for name, count in tag_counts.items():
            tags.append(TagResponse(
                id=name.lower().replace(" ", "-"),
                name=name,
                color=get_tag_color(name),
                count=count
            ))
        
        return sorted(tags, key=lambda t: t.count, reverse=True)
        
    except Exception:
        return []


@router.post("/tags/{item_id}")
async def add_tag_to_item(
    item_id: str,
    tag: TagCreate,
    db: Session = Depends(get_db)
):
    """Add a tag to a knowledge item"""
    try:
        item = db.query(KnowledgeItem).filter(KnowledgeItem.id == item_id).first()
        if not item:
            raise HTTPException(status_code=404, detail="Item not found")
        
        # Update metadata with new tag
        metadata = {}
        if item.metadata_json:
            try:
                metadata = json.loads(item.metadata_json)
            except (json.JSONDecodeError, AttributeError):
                pass
        
        tags = metadata.get("tags", [])
        if tag.name not in tags:
            tags.append(tag.name)
            metadata["tags"] = tags
            item.metadata_json = json.dumps(metadata)
            db.commit()
        
        return {"status": "success", "tags": tags}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/tags/{item_id}/{tag_name}")
async def remove_tag_from_item(
    item_id: str,
    tag_name: str,
    db: Session = Depends(get_db)
):
    """Remove a tag from a knowledge item"""
    try:
        item = db.query(KnowledgeItem).filter(KnowledgeItem.id == item_id).first()
        if not item:
            raise HTTPException(status_code=404, detail="Item not found")
        
        # Update metadata to remove tag
        metadata = {}
        if item.metadata_json:
            try:
                metadata = json.loads(item.metadata_json)
            except (json.JSONDecodeError, AttributeError):
                pass
        
        tags = metadata.get("tags", [])
        if tag_name in tags:
            tags.remove(tag_name)
            metadata["tags"] = tags
            item.metadata_json = json.dumps(metadata)
            db.commit()
        
        return {"status": "success", "tags": tags}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tags/suggestions")
async def get_tag_suggestions(q: str = ""):
    """Get tag suggestions based on query"""
    # Common tags
    common_tags = [
        "research", "tutorial", "reference", "project", "idea",
        "important", "todo", "review", "archive", "favorite"
    ]
    
    if not q:
        return common_tags[:5]
    
    return [tag for tag in common_tags if q.lower() in tag.lower()][:5]


def get_tag_color(tag_name: str) -> str:
    """Get color for a tag"""
    colors = [
        "#00d4ff",  # cyan
        "#a855f7",  # purple
        "#ec4899",  # pink
        "#10b981",  # green
        "#f59e0b",  # amber
        "#ef4444",  # red
        "#3b82f6",  # blue
        "#8b5cf6",  # violet
    ]
    # Simple hash to pick a color
    hash_val = sum(ord(c) for c in tag_name)
    return colors[hash_val % len(colors)]
