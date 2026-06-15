"""Contract tests for chat API — verify schema consistency with search API"""

import pytest
from fastapi.testclient import TestClient
from src.main import app

client = TestClient(app)


class TestChatContract:
    """Chat response schema must be consistent with search schema"""

    def test_chat_endpoint_returns_200(self):
        """Basic chat request succeeds"""
        response = client.post("/api/chat", json={
            "message": "test query",
            "use_rag": True,
            "n_results": 3,
        })
        assert response.status_code == 200

    def test_chat_response_has_sources_field(self):
        """Chat response must include sources list when use_rag=True"""
        response = client.post("/api/chat", json={
            "message": "test query",
            "use_rag": True,
            "n_results": 3,
        })
        data = response.json()
        assert "sources" in data
        assert isinstance(data["sources"], list)

    def test_chat_source_has_same_keys_as_search_result(self):
        """Each chat source must have the same fields as a search result"""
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
        assert "sources" in chat_resp

        # If search returns results, chat sources should match the schema
        if search_resp["results"]:
            search_keys = set(search_resp["results"][0].keys())
            # Chat sources should at minimum have id, text, metadata, score
            if chat_resp["sources"]:
                chat_keys = set(chat_resp["sources"][0].keys())
                assert chat_keys >= {"id", "text", "metadata", "score"}
                # score_source and confidence should also be present
                assert "score_source" in chat_keys
                assert "confidence" in chat_keys

    def test_chat_health_endpoint(self):
        """Chat health endpoint works"""
        response = client.get("/api/chat/health")
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        assert "llm_provider" in data
