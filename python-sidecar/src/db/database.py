"""
Database connection and session management
"""

from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base
from sqlalchemy.orm import sessionmaker
from ..core.config import settings

# Create SQLAlchemy engine
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False}  # SQLite specific
)

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create base class for models
Base = declarative_base()


def get_db():
    """Get database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _run_schema_migrations(engine):
    """Apply lightweight schema migrations for existing databases.

    SQLite does not support ALTER TABLE ADD COLUMN IF NOT EXISTS natively,
    so we catch the OperationalError when the column already exists.
    """
    migrations = [
        # (table, column, column_def)
        ("relations", "source_item_id", "VARCHAR REFERENCES knowledge_items(id)"),
        ("item_entity_mentions", None, None),  # entire table — handled by create_all
    ]

    with engine.begin() as conn:
        for table, column, col_def in migrations:
            if column is None:
                continue  # new tables handled by create_all
            try:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {col_def}"))
            except Exception:
                pass  # column already exists


def init_db():
    """Initialize database tables and apply schema migrations"""
    Base.metadata.create_all(bind=engine)
    _run_schema_migrations(engine)
