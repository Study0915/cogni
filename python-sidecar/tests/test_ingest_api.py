"""Tests for ingest API — text ingest, file upload, bulk delete, export, import"""

import pytest
from unittest.mock import patch, MagicMock
from src.rag.embedder import MockEmbedder
from src.rag.retriever import Retriever
from src.rag.simple_vectorstore import SimpleVectorStore
from src.rag.unified_retriever import UnifiedRetriever


def _setup_retriever_with_mock():
    """Set up a retriever with mock embedder for testing."""
    UnifiedRetriever._instance = None
    embedder = MockEmbedder(dimension=384)
    retriever = Retriever(embedder=embedder, vector_store=SimpleVectorStore())
    instance = UnifiedRetriever.__new__(UnifiedRetriever)
    instance._retriever = retriever
    instance._loaded = True
    UnifiedRetriever._instance = instance


@pytest.fixture(autouse=True)
def _mock_retriever():
    """Auto-use fixture to set up mock retriever for all ingest tests."""
    _setup_retriever_with_mock()
    yield
    UnifiedRetriever._instance = None


class TestIngestText:
    """Test POST /api/ingest"""

    def test_ingest_text_returns_200(self):
        """Text ingest returns 200"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        response = client.post("/api/ingest", json={
            "title": "Test Document",
            "content_type": "markdown",
            "content": "This is test content for ingestion."
        })
        assert response.status_code == 200

    def test_ingest_response_has_required_fields(self):
        """Ingest response has id, title, content_type, status, created_at"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        data = client.post("/api/ingest", json={
            "title": "Test Doc Fields",
            "content_type": "markdown",
            "content": "Content for field check."
        }).json()
        assert "id" in data
        assert "title" in data
        assert "content_type" in data
        assert "status" in data
        assert "created_at" in data
        assert "entities_extracted" in data

    def test_ingest_sets_entities_extracted_flag(self):
        """Ingest response includes entities_extracted boolean"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        data = client.post("/api/ingest", json={
            "title": "Entity Flag Test",
            "content_type": "markdown",
            "content": "Content for entity flag test."
        }).json()
        assert isinstance(data["entities_extracted"], bool)


class TestIngestFile:
    """Test POST /api/ingest/file"""

    def test_ingest_file_returns_200(self):
        """File ingest returns 200"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        response = client.post(
            "/api/ingest/file",
            files={"file": ("test.md", b"# Test\nHello world", "text/markdown")}
        )
        assert response.status_code == 200

    def test_ingest_file_response_has_fields(self):
        """File ingest response has required fields"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        data = client.post(
            "/api/ingest/file",
            files={"file": ("test2.md", b"# Test File\nContent here", "text/markdown")}
        ).json()
        assert "id" in data
        assert "title" in data
        assert "status" in data
        assert "entities_extracted" in data


class TestListItems:
    """Test GET /api/items"""

    def test_list_items_returns_200(self):
        """List items returns 200"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        response = client.get("/api/items")
        assert response.status_code == 200

    def test_list_items_returns_list(self):
        """List items returns a list"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        data = client.get("/api/items").json()
        assert isinstance(data, list)


class TestGetItem:
    """Test GET /api/items/{item_id}"""

    def test_get_nonexistent_item_returns_404(self):
        """Getting nonexistent item returns 404"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        response = client.get("/api/items/nonexistent-id")
        assert response.status_code == 404


class TestDeleteItem:
    """Test DELETE /api/items/{item_id}"""

    def test_delete_nonexistent_item_returns_404(self):
        """Deleting nonexistent item returns 404"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        response = client.delete("/api/items/nonexistent-id")
        assert response.status_code == 404


class TestBulkDelete:
    """Test POST /api/items/bulk-delete"""

    def test_bulk_delete_returns_200(self):
        """Bulk delete with empty list returns 200"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        response = client.post("/api/items/bulk-delete", json={"item_ids": []})
        assert response.status_code == 200

    def test_bulk_delete_response_fields(self):
        """Bulk delete response has required fields"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        data = client.post("/api/items/bulk-delete", json={"item_ids": []}).json()
        assert "status" in data
        assert "deleted_count" in data


class TestExportImport:
    """Test export and import endpoints"""

    def test_export_returns_200(self):
        """Export endpoint returns 200"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        response = client.get("/api/items/export")
        assert response.status_code == 200

    def test_export_has_required_fields(self):
        """Export response has version, items, item_count"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        data = client.get("/api/items/export").json()
        assert "version" in data
        assert "items" in data
        assert "item_count" in data
        assert isinstance(data["items"], list)

    def test_import_empty_list_returns_200(self):
        """Import with empty list returns 200"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        response = client.post("/api/items/import", json={"items": []})
        assert response.status_code == 200

    def test_import_response_fields(self):
        """Import response has required fields"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        data = client.post("/api/items/import", json={"items": []}).json()
        assert "status" in data
        assert "imported_count" in data
        assert "skipped_count" in data
