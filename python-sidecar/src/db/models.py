"""
SQLAlchemy models for Cogni
"""

from sqlalchemy import Column, String, Text, DateTime, Enum, Float, Integer, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import uuid
import enum

from .database import Base


def _utcnow():
    """Return current naive UTC time (replacement for deprecated datetime.utcnow)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class ContentType(str, enum.Enum):
    """Content type enum"""
    PDF = "pdf"
    MARKDOWN = "markdown"
    CODE = "code"
    WEB = "web"
    AUDIO = "audio"
    IMAGE = "image"


def generate_uuid():
    """Generate UUID"""
    return str(uuid.uuid4())


class KnowledgeItem(Base):
    """Knowledge item model"""
    __tablename__ = "knowledge_items"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    content_type = Column(Enum(ContentType), nullable=False)
    source_path = Column(String, nullable=True)
    extracted_text = Column(Text, nullable=True)
    metadata_json = Column(Text, nullable=True)  # JSON string
    created_at = Column(DateTime, default=_utcnow)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow)

    # Relationships
    chunks = relationship("Chunk", back_populates="item", cascade="all, delete-orphan")
    entity_mentions = relationship("ItemEntityMention", back_populates="item", cascade="all, delete-orphan")


class Chunk(Base):
    """Text chunk model for RAG"""
    __tablename__ = "chunks"

    id = Column(String, primary_key=True, default=generate_uuid)
    item_id = Column(String, ForeignKey("knowledge_items.id"), nullable=False)
    content = Column(Text, nullable=False)
    chunk_index = Column(Integer, nullable=False)
    embedding_id = Column(String, nullable=True)  # ChromaDB ID

    # Relationships
    item = relationship("KnowledgeItem", back_populates="chunks")


class Entity(Base):
    """Knowledge graph entity"""
    __tablename__ = "entities"
    __table_args__ = (UniqueConstraint("name", name="uq_entity_name"),)

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    entity_type = Column(String, nullable=False)  # PERSON, CONCEPT, TOOL, ORGANIZATION, TECHNOLOGY
    mention_count = Column(Integer, default=1)
    created_at = Column(DateTime, default=_utcnow)

    # Relationships
    source_relations = relationship("Relation", foreign_keys="Relation.source_entity_id", back_populates="source_entity")
    target_relations = relationship("Relation", foreign_keys="Relation.target_entity_id", back_populates="target_entity")
    mentions = relationship("ItemEntityMention", back_populates="entity")


class Relation(Base):
    """Knowledge graph relation"""
    __tablename__ = "relations"

    id = Column(String, primary_key=True, default=generate_uuid)
    source_entity_id = Column(String, ForeignKey("entities.id"), nullable=False)
    target_entity_id = Column(String, ForeignKey("entities.id"), nullable=False)
    relation_type = Column(String, nullable=False)
    weight = Column(Float, default=1.0)
    source_item_id = Column(String, ForeignKey("knowledge_items.id"), nullable=True)
    created_at = Column(DateTime, default=_utcnow)

    # Relationships
    source_entity = relationship("Entity", foreign_keys=[source_entity_id], back_populates="source_relations")
    target_entity = relationship("Entity", foreign_keys=[target_entity_id], back_populates="target_relations")


class ItemEntityMention(Base):
    """Association between knowledge items and entities (many-to-many)"""
    __tablename__ = "item_entity_mentions"

    id = Column(String, primary_key=True, default=generate_uuid)
    item_id = Column(String, ForeignKey("knowledge_items.id"), nullable=False)
    entity_id = Column(String, ForeignKey("entities.id"), nullable=False)
    mention_text = Column(String, nullable=True)
    created_at = Column(DateTime, default=_utcnow)

    # Relationships
    item = relationship("KnowledgeItem", back_populates="entity_mentions")
    entity = relationship("Entity", back_populates="mentions")
