"""Tests for UnifiedRetriever singleton"""

import pytest
from unittest.mock import MagicMock, patch
from src.rag.unified_retriever import UnifiedRetriever


class TestUnifiedRetrieverSingleton:
    """Test singleton behavior"""

    def setup_method(self):
        """Reset singleton before each test"""
        UnifiedRetriever._instance = None

    def test_get_instance_returns_same_object(self):
        """Calling get_instance twice returns the same object"""
        instance1 = UnifiedRetriever.get_instance()
        instance2 = UnifiedRetriever.get_instance()
        assert instance1 is instance2

    def test_get_instance_creates_embedder(self):
        """Instance has an embedder attribute"""
        instance = UnifiedRetriever.get_instance()
        assert hasattr(instance, 'embedder')

    def test_get_instance_creates_vector_store(self):
        """Instance has a vector_store attribute"""
        instance = UnifiedRetriever.get_instance()
        assert hasattr(instance, 'vector_store')


class TestUnifiedRetrieverSearch:
    """Test search functionality"""

    def setup_method(self):
        """Reset singleton before each test"""
        UnifiedRetriever._instance = None

    def test_search_returns_list(self):
        """Search returns a list even when empty"""
        instance = UnifiedRetriever.get_instance()
        instance._loaded = True  # Skip DB loading
        results = instance.search("test query")
        assert isinstance(results, list)

    def test_search_with_content_type_filter(self):
        """Search filters by content_type when specified"""
        instance = UnifiedRetriever.get_instance()
        instance._loaded = True
        # Add test documents
        instance.vector_store.add(
            "doc1", "test content", [0.1] * 384,
            {"content_type": "pdf"}
        )
        instance.vector_store.add(
            "doc2", "test content", [0.2] * 384,
            {"content_type": "markdown"}
        )
        results = instance.search("test", content_type="pdf")
        for result in results:
            assert result["metadata"]["content_type"] == "pdf"

    def test_search_pagination(self):
        """Search respects offset and n_results"""
        instance = UnifiedRetriever.get_instance()
        instance._loaded = True
        # Add 10 test documents
        for i in range(10):
            instance.vector_store.add(
                f"doc{i}", f"content {i}", [0.1 * i] * 384, {}
            )
        page1 = instance.search("content", n_results=5, offset=0)
        page2 = instance.search("content", n_results=5, offset=5)
        assert len(page1) <= 5
        assert len(page2) <= 5
        # Ensure no overlap
        page1_ids = {r["id"] for r in page1}
        page2_ids = {r["id"] for r in page2}
        assert page1_ids.isdisjoint(page2_ids)


class TestUnifiedRetrieverAddDocuments:
    """Test document addition"""

    def setup_method(self):
        """Reset singleton before each test"""
        UnifiedRetriever._instance = None

    def test_add_documents_increases_count(self):
        """Adding documents increases the count"""
        instance = UnifiedRetriever.get_instance()
        instance._loaded = True
        initial_count = instance.get_count()
        instance.add_documents([
            {"id": "test1", "text": "test content", "metadata": {}}
        ])
        assert instance.get_count() == initial_count + 1
