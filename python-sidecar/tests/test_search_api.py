"""Tests for enhanced search API"""

import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from src.main import app

client = TestClient(app)


class TestSearchAPIPagination:
    def test_search_accepts_offset_parameter(self):
        response = client.post("/api/search", json={"query": "test", "n_results": 5, "offset": 0})
        assert response.status_code == 200
        data = response.json()
        assert "offset" in data
        assert "limit" in data
        assert "has_more" in data

    def test_search_returns_index_status(self):
        response = client.post("/api/search", json={"query": "test", "n_results": 5})
        assert response.status_code == 200
        data = response.json()
        assert "index_status" in data
        assert "loaded" in data["index_status"]


class TestSearchAPIScoreNormalization:
    def test_search_returns_normalized_scores(self):
        response = client.post("/api/search", json={"query": "test", "n_results": 5})
        assert response.status_code == 200
        data = response.json()
        for result in data["results"]:
            assert 0 <= result["score"] <= 100

    def test_search_result_has_source(self):
        response = client.post("/api/search", json={"query": "test", "n_results": 5})
        assert response.status_code == 200
        data = response.json()
        if data["results"]:
            assert "score_source" in data["results"][0]
