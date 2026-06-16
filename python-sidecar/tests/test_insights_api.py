"""Tests for insights API — summary, gaps, recommendations"""

import pytest
from fastapi.testclient import TestClient
from src.main import app

client = TestClient(app)


class TestInsightsSummary:
    """Test /api/insights/summary endpoint"""

    def test_summary_returns_200(self):
        """Summary endpoint returns 200"""
        response = client.get("/api/insights/summary")
        assert response.status_code == 200

    def test_summary_has_required_fields(self):
        """Summary response has all required fields"""
        data = client.get("/api/insights/summary").json()
        assert "total_items" in data
        assert "total_chunks" in data
        assert "total_entities" in data
        assert "total_relations" in data
        assert "content_types" in data
        assert "recent_activity" in data
        assert "top_entities" in data

    def test_summary_counts_are_integers(self):
        """Count fields are non-negative integers"""
        data = client.get("/api/insights/summary").json()
        assert isinstance(data["total_items"], int)
        assert isinstance(data["total_chunks"], int)
        assert isinstance(data["total_entities"], int)
        assert isinstance(data["total_relations"], int)
        assert data["total_items"] >= 0

    def test_summary_content_types_is_dict(self):
        """content_types is a dict mapping type names to counts"""
        data = client.get("/api/insights/summary").json()
        assert isinstance(data["content_types"], dict)

    def test_summary_recent_activity_is_list(self):
        """recent_activity is a list"""
        data = client.get("/api/insights/summary").json()
        assert isinstance(data["recent_activity"], list)

    def test_summary_top_entities_is_list(self):
        """top_entities is a list"""
        data = client.get("/api/insights/summary").json()
        assert isinstance(data["top_entities"], list)

    def test_summary_no_mock_data(self):
        """Summary must not return hardcoded mock data (42 items, 156 chunks, etc.)"""
        data = client.get("/api/insights/summary").json()
        # The old mock returned exactly these values
        assert not (data["total_items"] == 42 and data["total_chunks"] == 156)


class TestInsightsGaps:
    """Test /api/insights/gaps endpoint"""

    def test_gaps_returns_200(self):
        """Gaps endpoint returns 200"""
        response = client.get("/api/insights/gaps")
        assert response.status_code == 200

    def test_gaps_returns_list(self):
        """Gaps endpoint returns a list"""
        data = client.get("/api/insights/gaps").json()
        assert isinstance(data, list)

    def test_gap_has_required_fields(self):
        """Each gap has topic, description, suggested_action"""
        data = client.get("/api/insights/gaps").json()
        for gap in data:
            assert "topic" in gap
            assert "description" in gap
            assert "suggested_action" in gap


class TestInsightsRecommendations:
    """Test /api/insights/recommendations endpoint"""

    def test_recommendations_returns_200(self):
        """Recommendations endpoint returns 200"""
        response = client.get("/api/insights/recommendations")
        assert response.status_code == 200

    def test_recommendations_returns_list(self):
        """Recommendations endpoint returns a list"""
        data = client.get("/api/insights/recommendations").json()
        assert isinstance(data, list)

    def test_recommendation_has_required_fields(self):
        """Each recommendation has type, title, description"""
        data = client.get("/api/insights/recommendations").json()
        for rec in data:
            assert "type" in rec
            assert "title" in rec
            assert "description" in rec
