"""
Knowledge Graph API endpoints
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Dict
from sqlalchemy.orm import Session
from ..db.database import get_db
from ..db.models import Entity, Relation

router = APIRouter()


class EntityResponse(BaseModel):
    id: str
    name: str
    entity_type: str
    mention_count: int


class RelationResponse(BaseModel):
    id: str
    source_entity_id: str
    target_entity_id: str
    relation_type: str
    weight: float


class GraphData(BaseModel):
    nodes: List[Dict]
    edges: List[Dict]


@router.get("/graph", response_model=GraphData)
async def get_graph(db: Session = Depends(get_db)):
    """Get knowledge graph data from real database only"""
    # Get all entities
    entities = db.query(Entity).all()

    # Get all relations
    relations = db.query(Relation).all()

    # Format nodes
    nodes = []
    for entity in entities:
        nodes.append({
            "id": entity.id,
            "label": entity.name,
            "type": entity.entity_type.lower(),
            "size": entity.mention_count,
        })

    # Format edges
    edges = []
    for relation in relations:
        edges.append({
            "source": relation.source_entity_id,
            "target": relation.target_entity_id,
            "label": relation.relation_type,
            "weight": relation.weight,
        })

    return GraphData(nodes=nodes, edges=edges)


@router.post("/graph/entities")
async def create_entity(name: str, entity_type: str, db: Session = Depends(get_db)):
    """Create a new entity"""
    try:
        entity = Entity(
            name=name,
            entity_type=entity_type,
            mention_count=1
        )
        db.add(entity)
        db.commit()
        db.refresh(entity)
        
        return {
            "id": entity.id,
            "name": entity.name,
            "entity_type": entity.entity_type,
            "mention_count": entity.mention_count
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/graph/relations")
async def create_relation(
    source_id: str,
    target_id: str,
    relation_type: str,
    weight: float = 1.0,
    db: Session = Depends(get_db)
):
    """Create a new relation"""
    try:
        relation = Relation(
            source_entity_id=source_id,
            target_entity_id=target_id,
            relation_type=relation_type,
            weight=weight
        )
        db.add(relation)
        db.commit()
        db.refresh(relation)
        
        return {
            "id": relation.id,
            "source_entity_id": relation.source_entity_id,
            "target_entity_id": relation.target_entity_id,
            "relation_type": relation.relation_type,
            "weight": relation.weight
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/graph/stats")
async def get_graph_stats(db: Session = Depends(get_db)):
    """Get knowledge graph statistics"""
    try:
        entity_count = db.query(Entity).count()
        relation_count = db.query(Relation).count()
        
        # Get entity type distribution
        entity_types = {}
        entities = db.query(Entity).all()
        for entity in entities:
            entity_types[entity.entity_type] = entity_types.get(entity.entity_type, 0) + 1
        
        return {
            "entity_count": entity_count,
            "relation_count": relation_count,
            "entity_types": entity_types
        }
    except Exception as e:
        return {
            "entity_count": 0,
            "relation_count": 0,
            "entity_types": {}
        }


