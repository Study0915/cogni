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
        """Search returns a (results, total_count) tuple"""
        instance = UnifiedRetriever.get_instance()
        instance._loaded = True  # Skip DB loading
        results, total = instance.search("test query")
        assert isinstance(results, list)
        assert isinstance(total, int)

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
        results, total = instance.search("test", content_type="pdf")
        for result in results:
            assert result["metadata"]["content_type"] == "pdf"

    def test_search_pagination(self):
        """Search respects offset and n_results and returns total count"""
        instance = UnifiedRetriever.get_instance()
        instance._loaded = True
        instance.vector_store.clear()
        # Add 10 test documents with unique prefix
        import uuid
        prefix = uuid.uuid4().hex[:8]
        for i in range(10):
            instance.vector_store.add(
                f"{prefix}_doc{i}", f"pagination test {i}", [0.1 * i] * 384, {"index": str(i)}
            )
        results, total = instance.search("pagination test", n_results=5, offset=0)
        # Verify page size is respected
        assert len(results) <= 5
        # Verify total count is at least as many as returned
        assert total >= len(results)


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
        # Use a unique ID to avoid conflicts with previous test runs
        import uuid
        unique_id = f"test_add_{uuid.uuid4().hex[:8]}"
        instance.add_documents([
            {"id": unique_id, "text": "test content", "metadata": {"type": "test"}}
        ])
        assert instance.get_count() == initial_count + 1


class TestScoreNormalization:
    """Test score normalization across backends"""

    def test_normalize_chromadb_score(self):
        """ChromaDB distance 0.3 → similarity 70"""
        from src.rag.unified_retriever import normalize_score
        result = normalize_score(0.3, "chromadb")
        assert result["score"] == 70.0
        assert result["source"] == "chromadb"
        assert result["confidence"] == "high"

    def test_normalize_simple_vector_score(self):
        """SimpleVectorStore cosine 0.8 → score 80"""
        from src.rag.unified_retriever import normalize_score
        result = normalize_score(0.8, "simple_vector")
        assert result["score"] == 80.0
        assert result["source"] == "simple_vector"
        assert result["confidence"] == "high"

    def test_normalize_text_fallback_score(self):
        """Text fallback 0.5 → score 50"""
        from src.rag.unified_retriever import normalize_score
        result = normalize_score(0.5, "text_fallback")
        assert result["score"] == 50.0
        assert result["source"] == "text_fallback"
        assert result["confidence"] == "medium"

    def test_normalize_clamps_to_0_100(self):
        """Scores are clamped to 0-100 range"""
        from src.rag.unified_retriever import normalize_score
        result_high = normalize_score(2.0, "simple_vector")
        assert result_high["score"] == 100.0
        result_low = normalize_score(-0.5, "simple_vector")
        assert result_low["score"] == 0.0

    def test_confidence_levels(self):
        """Confidence levels are correct"""
        from src.rag.unified_retriever import normalize_score
        high = normalize_score(0.8, "simple_vector")
        assert high["confidence"] == "high"
        medium = normalize_score(0.5, "simple_vector")
        assert medium["confidence"] == "medium"
        low = normalize_score(0.2, "simple_vector")
        assert low["confidence"] == "low"


class TestRelatedEntities:
    """Test related entity retrieval"""

    def setup_method(self):
        UnifiedRetriever._instance = None

    def test_get_related_entities_returns_list(self):
        """get_related_entities returns a list"""
        instance = UnifiedRetriever.get_instance()
        result = instance.get_related_entities("nonexistent_id")
        assert isinstance(result, list)

    def test_get_related_entities_with_mock_db(self):
        """get_related_entities queries DB for shared entities"""
        instance = UnifiedRetriever.get_instance()
        # Mock DB session
        mock_db = MagicMock()
        mock_db.query.return_value.filter.return_value.all.return_value = []
        result = instance.get_related_entities("item123", db_session=mock_db)
        assert isinstance(result, list)
