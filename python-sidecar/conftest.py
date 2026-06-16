"""Root conftest — ensure database schema is up-to-date before any test runs."""

from src.db.database import init_db

# Run once at import time so that schema migrations (e.g. new columns) are
# applied before any TestClient or DB session is created in test modules.
init_db()
