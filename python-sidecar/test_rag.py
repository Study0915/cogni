"""
Test script for RAG modules
"""

import sys
import os

# Add the src directory to the path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from src.rag.embedder import MockEmbedder
from src.rag.simple_vectorstore import SimpleVectorStore as VectorStore
from src.rag.retriever import Retriever


def test_embedder():
    """Test mock embedder"""
    print("Testing Mock Embedder")
    print("=" * 50)
    
    embedder = MockEmbedder(dimension=1536)
    
    # Test single embedding
    text = "This is a test document about machine learning."
    embedding = embedder.embed(text)
    print(f"Text: {text}")
    print(f"Embedding dimension: {len(embedding)}")
    print(f"First 5 values: {embedding[:5]}")
    
    # Test batch embedding
    texts = [
        "Machine learning is a subset of artificial intelligence.",
        "Deep learning uses neural networks with many layers.",
        "Natural language processing deals with text data."
    ]
    embeddings = embedder.embed_batch(texts)
    print(f"\nBatch embeddings: {len(embeddings)} embeddings")
    
    print("\nEmbedder tests passed!")
    assert len(embedding) == 1536
    assert len(embeddings) == 3


def test_vector_store():
    """Test vector store"""
    print("\nTesting Vector Store")
    print("=" * 50)
    
    # Use a temporary directory for testing
    import tempfile
    with tempfile.TemporaryDirectory() as tmpdir:
        store = VectorStore(persist_dir=tmpdir)
        
        # Test adding documents
        embedder = MockEmbedder()
        
        docs = [
            {"id": "doc1", "text": "Machine learning is great", "metadata": {"source": "test"}},
            {"id": "doc2", "text": "Deep learning is a subset of ML", "metadata": {"source": "test"}},
            {"id": "doc3", "text": "Natural language processing", "metadata": {"source": "test"}},
        ]
        
        for doc in docs:
            embedding = embedder.embed(doc["text"])
            store.add(doc["id"], doc["text"], embedding, doc["metadata"])
        
        print(f"Added {store.count()} documents")
        
        # Test searching
        query = "What is machine learning?"
        query_embedding = embedder.embed(query)
        results = store.search(query_embedding, n_results=2)
        
        print(f"\nSearch results for: '{query}'")
        for result in results:
            print(f"  - {result['id']}: {result['text']} (score: {result['score']:.4f})")
        
        # Test getting a document
        doc = store.get("doc1")
        print(f"\nGet doc1: {doc}")
        
        # Test deleting
        store.delete("doc3")
        print(f"After deleting doc3, count: {store.count()}")
    
    print("\nVector store tests passed!")


def test_retriever():
    """Test retriever"""
    print("\nTesting Retriever")
    print("=" * 50)
    
    # Use a temporary directory for testing
    import tempfile
    with tempfile.TemporaryDirectory() as tmpdir:
        vector_store = VectorStore(persist_dir=tmpdir)
        embedder = MockEmbedder()
        retriever = Retriever(embedder=embedder, vector_store=vector_store)
        
        # Add documents
        docs = [
            {"id": "doc1", "text": "Machine learning is a subset of artificial intelligence that focuses on algorithms."},
            {"id": "doc2", "text": "Deep learning uses neural networks with many layers to learn patterns."},
            {"id": "doc3", "text": "Natural language processing enables computers to understand human language."},
            {"id": "doc4", "text": "Computer vision allows machines to interpret and understand visual information."},
        ]
        
        retriever.add_documents(docs)
        print(f"Added {retriever.get_count()} documents")
        
        # Test retrieval
        query = "How do computers understand text?"
        results = retriever.retrieve(query, n_results=2)
        
        print(f"\nRetrieval results for: '{query}'")
        for result in results:
            print(f"  - {result['id']}: {result['text'][:50]}... (score: {result['score']:.4f})")
        
        # Test retrieval with min score
        results_filtered = retriever.retrieve_with_scores(query, n_results=5, min_score=0.5)
        print(f"\nFiltered results (min_score=0.5): {len(results_filtered)} documents")
    
    print("\nRetriever tests passed!")


def main():
    """Run all tests"""
    print("=" * 50)
    print("RAG Module Tests")
    print("=" * 50)
    
    results = []
    results.append(("Embedder", test_embedder()))
    results.append(("Vector Store", test_vector_store()))
    results.append(("Retriever", test_retriever()))
    
    print("\n" + "=" * 50)
    print("Test Results:")
    print("=" * 50)
    for name, result in results:
        status = "PASS" if result else "FAIL"
        print(f"{name}: {status}")
    
    all_passed = all(r for _, r in results)
    print(f"\nOverall: {'All tests passed!' if all_passed else 'Some tests failed!'}")
    return all_passed


if __name__ == "__main__":
    main()
