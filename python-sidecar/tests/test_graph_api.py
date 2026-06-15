"""Tests for graph API — must only return real data, never mock fallback"""

import pytest
from fastapi.testclient import TestClient
from src.main import app

client = TestClient(app)


class TestGraphAPI:
    def test_graph_endpoint_returns_200(self):
        """Graph endpoint returns 200"""
        response = client.get("/api/graph")
        assert response.status_code == 200

    def test_graph_returns_nodes_and_edges(self):
        """Response has nodes and edges arrays"""
        data = client.get("/api/graph").json()
        assert "nodes" in data
        assert "edges" in data
        assert isinstance(data["nodes"], list)
        assert isinstance(data["edges"], list)

    def test_graph_has_no_mock_marker(self):
        """Response must not contain mock/demo markers"""
        data = client.get("/api/graph").json()
        assert "is_mock" not in data
        assert "demo" not in data

    def test_graph_node_has_required_fields(self):
        """Each node must have id, label, type"""
        data = client.get("/api/graph").json()
        for node in data["nodes"]:
            assert "id" in node
            assert "label" in node
            assert "type" in node

    def test_graph_edge_has_required_fields(self):
        """Each edge must have source, target"""
        data = client.get("/api/graph").json()
        for edge in data["edges"]:
            assert "source" in edge
            assert "target" in edge

    def test_graph_stats_endpoint(self):
        """Stats endpoint returns entity and relation counts"""
        data = client.get("/api/graph/stats").json()
        assert "entity_count" in data
        assert "relation_count" in data
        assert isinstance(data["entity_count"], int)
        assert isinstance(data["relation_count"], int)
