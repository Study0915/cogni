"""Tests for tags API — CRUD and suggestions"""

import pytest
from fastapi.testclient import TestClient
from src.main import app

client = TestClient(app)


class TestGetTags:
    """Test GET /api/tags"""

    def test_get_tags_returns_200(self):
        """Tags endpoint returns 200"""
        response = client.get("/api/tags")
        assert response.status_code == 200

    def test_get_tags_returns_list(self):
        """Tags endpoint returns a list"""
        data = client.get("/api/tags").json()
        assert isinstance(data, list)


class TestTagSuggestions:
    """Test GET /api/tags/suggestions"""

    def test_suggestions_returns_200(self):
        """Suggestions endpoint returns 200"""
        response = client.get("/api/tags/suggestions")
        assert response.status_code == 200

    def test_suggestions_returns_list(self):
        """Suggestions endpoint returns a list"""
        data = client.get("/api/tags/suggestions").json()
        assert isinstance(data, list)

    def test_suggestions_with_query(self):
        """Suggestions filters by query"""
        data = client.get("/api/tags/suggestions?q=todo").json()
        assert isinstance(data, list)
        for tag in data:
            assert "todo" in tag.lower()

    def test_suggestions_default_limit(self):
        """Default suggestions returns at most 5"""
        data = client.get("/api/tags/suggestions").json()
        assert len(data) <= 5


class TestTagCRUD:
    """Test tag add/remove operations"""

    def test_add_tag_to_nonexistent_item_returns_404(self):
        """Adding tag to nonexistent item returns 404"""
        response = client.post("/api/tags/nonexistent-id", json={"name": "test-tag"})
        assert response.status_code == 404

    def test_remove_tag_from_nonexistent_item_returns_404(self):
        """Removing tag from nonexistent item returns 404"""
        response = client.delete("/api/tags/nonexistent-id/test-tag")
        assert response.status_code == 404
