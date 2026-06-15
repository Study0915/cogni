"""
Tests for vector store persistence and basic operations
"""

import pytest
from src.rag.simple_vectorstore import SimpleVectorStore


def test_vector_store_persists_to_explicit_pytest_tmp_path(tmp_path):
    """Vector store correctly persists data to an explicit directory"""
    store = SimpleVectorStore(persist_dir=str(tmp_path / "vectorstore"))
    store.add("doc-1", "hello world", [0.1, 0.2, 0.3], {"source": "test"})
    assert (tmp_path / "vectorstore" / "vectorstore.json").exists()


def test_vector_store_add_and_count():
    """Adding documents increases count"""
    store = SimpleVectorStore()
    store.add("doc1", "content 1", [0.1, 0.2, 0.3])
    store.add("doc2", "content 2", [0.4, 0.5, 0.6])
    assert store.count() == 2


def test_vector_store_search_returns_results():
    """Search returns matching documents with scores"""
    store = SimpleVectorStore()
    store.add("doc1", "machine learning", [1.0, 0.0, 0.0])
    store.add("doc2", "deep learning", [0.0, 1.0, 0.0])

    results = store.search([1.0, 0.0, 0.0], n_results=2)
    assert len(results) == 2
    assert results[0]["id"] == "doc1"
    assert "score" in results[0]


def test_vector_store_get_document():
    """Getting a document by ID returns correct data"""
    store = SimpleVectorStore()
    store.add("doc1", "test content", [0.1, 0.2, 0.3], {"key": "value"})

    doc = store.get("doc1")
    assert doc is not None
    assert doc["id"] == "doc1"
    assert doc["text"] == "test content"
    assert doc["metadata"]["key"] == "value"


def test_vector_store_delete_document():
    """Deleting a document reduces count"""
    store = SimpleVectorStore()
    store.add("doc1", "content 1", [0.1, 0.2, 0.3])
    store.add("doc2", "content 2", [0.4, 0.5, 0.6])
    assert store.count() == 2

    store.delete("doc1")
    assert store.count() == 1
    assert store.get("doc1") is None


def test_vector_store_persistence_roundtrip(tmp_path):
    """Data persists across store instances"""
    persist_dir = str(tmp_path / "store")

    # Create store and add data
    store1 = SimpleVectorStore(persist_dir=persist_dir)
    store1.add("doc1", "persistent content", [0.1, 0.2, 0.3], {"key": "value"})

    # Create new store from same directory
    store2 = SimpleVectorStore(persist_dir=persist_dir)
    assert store2.count() == 1
    doc = store2.get("doc1")
    assert doc["text"] == "persistent content"


def test_vector_store_empty_search():
    """Searching empty store returns empty list"""
    store = SimpleVectorStore()
    results = store.search([0.1, 0.2, 0.3], n_results=5)
    assert results == []
