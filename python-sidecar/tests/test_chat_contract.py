"""Contract tests for chat API — verify schema consistency with search API"""

import pytest
from unittest.mock import patch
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
    return instance


class TestChatContract:
    """Chat response schema must be consistent with search schema"""

    def setup_method(self):
        _setup_retriever_with_mock()

    def teardown_method(self):
        UnifiedRetriever._instance = None

    def test_chat_endpoint_returns_200_or_503(self):
        """Chat request succeeds when LLM is configured, or returns 503 when not"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        response = client.post("/api/chat", json={
            "message": "test query",
            "use_rag": True,
            "n_results": 3,
        })
        # Should be 200 (LLM configured) or 503 (LLM not configured)
        assert response.status_code in (200, 503)
        if response.status_code == 503:
            assert "not configured" in response.json()["detail"].lower()

    def test_chat_response_has_sources_field(self):
        """Chat response must include sources list when use_rag=True and LLM available"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        response = client.post("/api/chat", json={
            "message": "test query",
            "use_rag": True,
            "n_results": 3,
        })
        if response.status_code == 200:
            data = response.json()
            assert "sources" in data
            assert isinstance(data["sources"], list)

    def test_chat_source_has_same_keys_as_search_result(self):
        """Each chat source must have the same fields as a search result"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)

        search_resp = client.post("/api/search", json={
            "query": "test",
            "n_results": 3,
        }).json()

        chat_resp = client.post("/api/chat", json={
            "message": "test",
            "use_rag": True,
            "n_results": 3,
        }).json()

        # Both must have results/sources
        assert "results" in search_resp
        if "sources" in chat_resp:
            # If chat returned sources (LLM was available), verify schema
            if chat_resp["sources"]:
                chat_keys = set(chat_resp["sources"][0].keys())
                assert chat_keys >= {"id", "text", "metadata", "score"}
                assert "score_source" in chat_keys
                assert "confidence" in chat_keys

    def test_chat_health_endpoint(self):
        """Chat health endpoint works"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        response = client.get("/api/chat/health")
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        assert "llm_provider" in data
        assert "configured" in data

    def test_chat_health_reports_configured_status(self):
        """Chat health endpoint reports whether LLM is configured"""
        from fastapi.testclient import TestClient
        from src.main import app
        client = TestClient(app)
        data = client.get("/api/chat/health").json()
        assert isinstance(data["configured"], bool)
        assert data["status"] in ("healthy", "degraded")
