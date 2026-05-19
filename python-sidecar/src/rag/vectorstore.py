"""
Vector store using ChromaDB
"""

from typing import List, Dict, Optional, Any
import chromadb
from chromadb.config import Settings as ChromaSettings
from ..core.config import settings


class VectorStore:
    """Vector store for embeddings using ChromaDB"""
    
    def __init__(self, persist_dir: Optional[str] = None):
        """
        Initialize vector store
        
        Args:
            persist_dir: Directory to persist ChromaDB data
        """
        self.persist_dir = persist_dir or settings.CHROMA_PERSIST_DIR
        
        # Initialize ChromaDB client
        self.client = chromadb.PersistentClient(
            path=self.persist_dir,
            settings=ChromaSettings(
                anonymized_telemetry=False
            )
        )
        
        # Get or create collection
        self.collection = self.client.get_or_create_collection(
            name="knowledge",
            metadata={"hnsw:space": "cosine"}
        )
    
    def add(self, id: str, text: str, embedding: List[float], metadata: Optional[Dict] = None):
        """
        Add a document to the vector store
        
        Args:
            id: Document ID
            text: Document text
            embedding: Document embedding
            metadata: Optional metadata
        """
        self.collection.add(
            ids=[id],
            documents=[text],
            embeddings=[embedding],
            metadatas=[metadata or {}]
        )
    
    def add_batch(self, ids: List[str], texts: List[str], embeddings: List[List[float]], metadatas: Optional[List[Dict]] = None):
        """
        Add multiple documents to the vector store
        
        Args:
            ids: List of document IDs
            texts: List of document texts
            embeddings: List of document embeddings
            metadatas: Optional list of metadata dicts
        """
        self.collection.add(
            ids=ids,
            documents=texts,
            embeddings=embeddings,
            metadatas=metadatas or [{} for _ in ids]
        )
    
    def search(self, embedding: List[float], n_results: int = 5) -> List[Dict]:
        """
        Search for similar documents
        
        Args:
            embedding: Query embedding
            n_results: Number of results to return
            
        Returns:
            List of matching documents with scores
        """
        results = self.collection.query(
            query_embeddings=[embedding],
            n_results=n_results,
            include=["documents", "metadatas", "distances"]
        )
        
        # Format results
        formatted_results = []
        if results and results['ids'] and results['ids'][0]:
            for i in range(len(results['ids'][0])):
                formatted_results.append({
                    'id': results['ids'][0][i],
                    'text': results['documents'][0][i],
                    'metadata': results['metadatas'][0][i] if results['metadatas'] else {},
                    'score': 1 - results['distances'][0][i]  # Convert distance to similarity
                })
        
        return formatted_results
    
    def delete(self, id: str):
        """Delete a document from the vector store"""
        self.collection.delete(ids=[id])
    
    def delete_batch(self, ids: List[str]):
        """Delete multiple documents from the vector store"""
        self.collection.delete(ids=ids)
    
    def get(self, id: str) -> Optional[Dict]:
        """Get a document by ID"""
        results = self.collection.get(
            ids=[id],
            include=["documents", "metadatas"]
        )
        
        if results and results['ids']:
            return {
                'id': results['ids'][0],
                'text': results['documents'][0],
                'metadata': results['metadatas'][0] if results['metadatas'] else {}
            }
        return None
    
    def count(self) -> int:
        """Get the number of documents in the store"""
        return self.collection.count()
    
    def clear(self):
        """Clear all documents from the store"""
        self.client.delete_collection("knowledge")
        self.collection = self.client.get_or_create_collection(
            name="knowledge",
            metadata={"hnsw:space": "cosine"}
        )
