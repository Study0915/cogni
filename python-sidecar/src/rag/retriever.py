"""
Retriever for RAG pipeline
"""

from typing import List, Dict, Optional
from .embedder import Embedder, MockEmbedder

# Try to import ChromaDB, fall back to simple vector store
try:
    from .vectorstore import VectorStore
    CHROMADB_AVAILABLE = True
except:
    CHROMADB_AVAILABLE = False

from .simple_vectorstore import SimpleVectorStore


class Retriever:
    """Retriever for finding relevant documents"""
    
    def __init__(self, embedder=None, vector_store=None):
        """
        Initialize retriever
        
        Args:
            embedder: Embedding generator
            vector_store: Vector store for embeddings
        """
        # Use mock embedder if no API key
        if embedder:
            self.embedder = embedder
        else:
            try:
                self.embedder = Embedder()
                if not self.embedder.api_key:
                    self.embedder = MockEmbedder()
            except:
                self.embedder = MockEmbedder()
        
        # Use provided vector store or create default
        if vector_store:
            self.vector_store = vector_store
        elif CHROMADB_AVAILABLE:
            try:
                self.vector_store = VectorStore()
            except:
                self.vector_store = SimpleVectorStore()
        else:
            self.vector_store = SimpleVectorStore()
    
    def add_document(self, doc_id: str, text: str, metadata: Optional[Dict] = None):
        """
        Add a document to the retriever
        
        Args:
            doc_id: Document ID
            text: Document text
            metadata: Optional metadata
        """
        embedding = self.embedder.embed(text)
        self.vector_store.add(doc_id, text, embedding, metadata)
    
    def add_documents(self, documents: List[Dict]):
        """
        Add multiple documents to the retriever
        
        Args:
            documents: List of dicts with 'id', 'text', and optional 'metadata'
        """
        if not documents:
            return
        
        ids = [doc['id'] for doc in documents]
        texts = [doc['text'] for doc in documents]
        metadatas = [doc.get('metadata', {}) for doc in documents]
        
        embeddings = self.embedder.embed_batch(texts)
        self.vector_store.add_batch(ids, texts, embeddings, metadatas)
    
    def retrieve(self, query: str, n_results: int = 5) -> List[Dict]:
        """
        Retrieve relevant documents for a query
        
        Args:
            query: Query text
            n_results: Number of results to return
            
        Returns:
            List of relevant documents with scores
        """
        query_embedding = self.embedder.embed(query)
        return self.vector_store.search(query_embedding, n_results)
    
    def retrieve_with_scores(self, query: str, n_results: int = 5, min_score: float = 0.0) -> List[Dict]:
        """
        Retrieve relevant documents with minimum score threshold
        
        Args:
            query: Query text
            n_results: Number of results to return
            min_score: Minimum similarity score (0-1)
            
        Returns:
            List of relevant documents with scores above threshold
        """
        results = self.retrieve(query, n_results)
        return [r for r in results if r.get('score', 0) >= min_score]
    
    def delete_document(self, doc_id: str):
        """Delete a document from the retriever"""
        self.vector_store.delete(doc_id)
    
    def get_document(self, doc_id: str) -> Optional[Dict]:
        """Get a document by ID"""
        return self.vector_store.get(doc_id)
    
    def get_count(self) -> int:
        """Get the number of documents in the retriever"""
        return self.vector_store.count()
