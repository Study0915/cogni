"""Integration tests for the full search flow"""

import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from src.main import app

client = TestClient(app)


class TestFullSearchFlow:
    """Test the complete search pipeline"""

    def test_search_returns_structured_response(self):
        """Search returns all expected fields"""
        response = client.post("/api/search", json={
            "query": "test",
            "n_results": 5
        })
        assert response.status_code == 200
        data = response.json()

        # Check response structure
        assert "results" in data
        assert "query" in data
        assert "total_results" in data
        assert "offset" in data
        assert "limit" in data
        assert "has_more" in data
        assert "index_status" in data
        assert "search_mode" in data

    def test_search_health_endpoint(self):
        """Health endpoint returns status"""
        response = client.get("/api/search/health")
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        assert "backend" in data

    def test_search_with_pagination(self):
        """Pagination parameters are respected"""
        response = client.post("/api/search", json={
            "query": "test",
            "n_results": 3,
            "offset": 0
        })
        assert response.status_code == 200
        data = response.json()
        assert data["offset"] == 0
        assert data["limit"] == 3

    def test_search_with_content_type_filter(self):
        """Content type filter is applied when using vector search.

        Note: text_fallback mode does not support content_type filtering,
        so this test only asserts filtering when search_mode is 'vector'.
        """
        response = client.post("/api/search", json={
            "query": "test",
            "n_results": 10,
            "content_type": "pdf"
        })
        assert response.status_code == 200
        data = response.json()
        if data.get("search_mode") == "vector":
            for result in data["results"]:
                assert result["metadata"].get("content_type") == "pdf"

    def test_search_result_has_all_fields(self):
        """Each result has all required fields"""
        response = client.post("/api/search", json={
            "query": "test",
            "n_results": 1
        })
        assert response.status_code == 200
        data = response.json()
        if data["results"]:
            result = data["results"][0]
            assert "id" in result
            assert "text" in result
            assert "metadata" in result
            assert "score" in result
            assert "score_source" in result
            assert "confidence" in result
            assert "related_entities" in result

    def test_search_score_range(self):
        """Scores are normalized to 0-100"""
        response = client.post("/api/search", json={
            "query": "test",
            "n_results": 10
        })
        assert response.status_code == 200
        data = response.json()
        for result in data["results"]:
            assert 0 <= result["score"] <= 100
            assert result["confidence"] in ["high", "medium", "low"]
