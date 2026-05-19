"""
Database initialization script
"""

import sys
import os

# Add the src directory to the path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from src.db.database import engine, SessionLocal, init_db
from src.db.models import KnowledgeItem, Chunk, Entity, Relation


def init_database():
    """Initialize the database"""
    print("Initializing database...")
    init_db()
    print("Database initialized successfully!")


def test_database():
    """Test database operations"""
    print("\nTesting database operations...")
    
    # Create session
    db = SessionLocal()
    
    try:
        # Test creating a knowledge item
        item = KnowledgeItem(
            title="Test Document",
            content_type="markdown",
            extracted_text="# Test\n\nThis is a test document.",
            metadata_json='{"author": "Test"}'
        )
        db.add(item)
        db.commit()
        db.refresh(item)
        print(f"Created knowledge item: {item.id}")
        
        # Test creating a chunk
        chunk = Chunk(
            item_id=item.id,
            content="This is a test document.",
            chunk_index=0
        )
        db.add(chunk)
        db.commit()
        db.refresh(chunk)
        print(f"Created chunk: {chunk.id}")
        
        # Test creating an entity
        entity = Entity(
            name="Test Entity",
            entity_type="CONCEPT",
            mention_count=1
        )
        db.add(entity)
        db.commit()
        db.refresh(entity)
        print(f"Created entity: {entity.id}")
        
        # Test querying
        items = db.query(KnowledgeItem).all()
        print(f"Total knowledge items: {len(items)}")
        
        chunks = db.query(Chunk).all()
        print(f"Total chunks: {len(chunks)}")
        
        entities = db.query(Entity).all()
        print(f"Total entities: {len(entities)}")
        
        # Clean up
        db.delete(chunk)
        db.delete(item)
        db.delete(entity)
        db.commit()
        print("\nCleaned up test data")
        
        print("\nDatabase tests passed!")
        return True
        
    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
        return False
    finally:
        db.close()


if __name__ == "__main__":
    init_database()
    test_database()
