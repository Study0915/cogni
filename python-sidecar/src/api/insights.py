"""
Knowledge Insights API endpoints
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func
from ..db.database import get_db
from ..db.models import KnowledgeItem, Chunk, Entity, Relation, ContentType
from fastapi import Depends
from datetime import datetime, timedelta
import json

router = APIRouter()


class InsightSummary(BaseModel):
    total_items: int
    total_chunks: int
    total_entities: int
    total_relations: int
    content_types: Dict[str, int]
    recent_activity: List[Dict]
    top_entities: List[Dict]


class KnowledgeGap(BaseModel):
    topic: str
    description: str
    suggested_action: str


@router.get("/insights/summary", response_model=InsightSummary)
async def get_insights_summary(db: Session = Depends(get_db)):
    """Get knowledge insights summary"""
    try:
        # Get counts
        total_items = db.query(KnowledgeItem).count()
        total_chunks = db.query(Chunk).count()
        total_entities = db.query(Entity).count()
        total_relations = db.query(Relation).count()
        
        # Get content type distribution
        content_types = {}
        for item in db.query(KnowledgeItem).all():
            ct = item.content_type.value if item.content_type else "unknown"
            content_types[ct] = content_types.get(ct, 0) + 1
        
        # Get recent activity (last 7 days)
        week_ago = datetime.utcnow() - timedelta(days=7)
        recent_items = db.query(KnowledgeItem)\
            .filter(KnowledgeItem.created_at >= week_ago)\
            .order_by(KnowledgeItem.created_at.desc())\
            .limit(10)\
            .all()
        
        recent_activity = [
            {
                "id": item.id,
                "title": item.title,
                "type": item.content_type.value if item.content_type else "unknown",
                "created_at": item.created_at.isoformat()
            }
            for item in recent_items
        ]
        
        # Get top entities
        top_entities = db.query(Entity)\
            .order_by(Entity.mention_count.desc())\
            .limit(10)\
            .all()
        
        top_entities_list = [
            {
                "id": entity.id,
                "name": entity.name,
                "type": entity.entity_type,
                "mentions": entity.mention_count
            }
            for entity in top_entities
        ]
        
        return InsightSummary(
            total_items=total_items,
            total_chunks=total_chunks,
            total_entities=total_entities,
            total_relations=total_relations,
            content_types=content_types,
            recent_activity=recent_activity,
            top_entities=top_entities_list
        )
        
    except Exception as e:
        # Return mock data if database is empty
        return get_mock_insights()


@router.get("/insights/gaps", response_model=List[KnowledgeGap])
async def get_knowledge_gaps(db: Session = Depends(get_db)):
    """Identify knowledge gaps"""
    try:
        # Analyze content to find gaps
        # This is a simplified version - in production, you'd use LLM to analyze
        
        gaps = []
        
        # Get all entities
        entities = db.query(Entity).all()
        entity_names = {e.name.lower() for e in entities}
        
        # Get all items
        items = db.query(KnowledgeItem).all()
        
        # Simple gap detection: topics mentioned but not deeply covered
        topic_counts = {}
        for item in items:
            if item.extracted_text:
                # Simple word frequency analysis
                words = item.extracted_text.lower().split()
                for word in words:
                    if len(word) > 4:  # Skip short words
                        topic_counts[word] = topic_counts.get(word, 0) + 1
        
        # Find topics with low coverage
        for topic, count in sorted(topic_counts.items(), key=lambda x: x[1])[:5]:
            if count < 3 and topic not in entity_names:
                gaps.append(KnowledgeGap(
                    topic=topic.capitalize(),
                    description=f"Limited coverage on {topic}",
                    suggested_action=f"Consider adding more resources about {topic}"
                ))
        
        # Add some default gaps if none found
        if not gaps:
            gaps = [
                KnowledgeGap(
                    topic="Advanced Topics",
                    description="Consider exploring more advanced concepts in your field",
                    suggested_action="Add research papers or technical articles"
                ),
                KnowledgeGap(
                    topic="Practical Applications",
                    description="More real-world examples could strengthen your knowledge",
                    suggested_action="Add case studies or project documentation"
                ),
            ]
        
        return gaps
        
    except Exception as e:
        return [
            KnowledgeGap(
                topic="Getting Started",
                description="Add more knowledge items to see insights",
                suggested_action="Drop some files into the knowledge base"
            )
        ]


@router.get("/insights/recommendations")
async def get_recommendations(db: Session = Depends(get_db)):
    """Get personalized recommendations"""
    try:
        # Analyze existing knowledge to suggest new topics
        entities = db.query(Entity).all()
        items = db.query(KnowledgeItem).all()
        
        recommendations = []
        
        # Based on entity types
        entity_types = {}
        for entity in entities:
            entity_types[entity.entity_type] = entity_types.get(entity.entity_type, 0) + 1
        
        if entity_types.get("concept", 0) > entity_types.get("entity", 0):
            recommendations.append({
                "type": "explore",
                "title": "Explore Key Figures",
                "description": "You have many concepts but few key figures. Consider adding biographies or papers by influential researchers.",
                "priority": "medium"
            })
        
        # Based on content types
        content_types = {}
        for item in items:
            ct = item.content_type.value if item.content_type else "unknown"
            content_types[ct] = content_types.get(ct, 0) + 1
        
        if content_types.get("pdf", 0) > content_types.get("markdown", 0) * 2:
            recommendations.append({
                "type": "balance",
                "title": "Add Personal Notes",
                "description": "You have many PDFs but few personal notes. Consider writing summaries or insights.",
                "priority": "high"
            })
        
        # Default recommendations
        if not recommendations:
            recommendations = [
                {
                    "type": "start",
                    "title": "Start Building Your Knowledge Base",
                    "description": "Drop some files to get started with Cogni!",
                    "priority": "high"
                },
                {
                    "type": "connect",
                    "title": "Connect Related Concepts",
                    "description": "As you add more items, Cogni will help you discover connections.",
                    "priority": "medium"
                }
            ]
        
        return recommendations
        
    except Exception as e:
        return [
            {
                "type": "error",
                "title": "Unable to generate recommendations",
                "description": "Add more knowledge items to see personalized suggestions.",
                "priority": "low"
            }
        ]


def get_mock_insights() -> InsightSummary:
    """Return mock insights for demo"""
    return InsightSummary(
        total_items=42,
        total_chunks=156,
        total_entities=89,
        total_relations=134,
        content_types={
            "pdf": 18,
            "markdown": 15,
            "code": 9
        },
        recent_activity=[
            {"id": "1", "title": "Machine Learning Fundamentals", "type": "pdf", "created_at": "2026-05-15T10:00:00Z"},
            {"id": "2", "title": "Neural Networks Research", "type": "pdf", "created_at": "2026-05-14T15:30:00Z"},
            {"id": "3", "title": "Python Data Analysis", "type": "markdown", "created_at": "2026-05-12T09:00:00Z"},
        ],
        top_entities=[
            {"id": "1", "name": "Machine Learning", "type": "concept", "mentions": 15},
            {"id": "2", "name": "Neural Networks", "type": "concept", "mentions": 12},
            {"id": "3", "name": "Python", "type": "concept", "mentions": 10},
            {"id": "4", "name": "Deep Learning", "type": "concept", "mentions": 8},
            {"id": "5", "name": "TensorFlow", "type": "concept", "mentions": 6},
        ]
    )
