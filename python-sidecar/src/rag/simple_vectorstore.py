"""
Simple in-memory vector store using numpy (fallback when ChromaDB is not available)
"""

from typing import List, Dict, Optional
from pathlib import Path
import numpy as np
import json


class SimpleVectorStore:
    """Simple in-memory vector store using numpy"""

    def __init__(self, persist_dir: Optional[str] = None):
        """
        Initialize simple vector store

        Args:
            persist_dir: Directory to persist data (optional)
        """
        self.persist_dir = Path(persist_dir) if persist_dir else None
        self.vectors: List[List[float]] = []
        self.documents: List[str] = []
        self.ids: List[str] = []
        self.metadatas: List[Dict] = []

        # Load from disk if exists
        if self.persist_dir:
            self._load()
    
    def add(self, id: str, text: str, embedding: List[float], metadata: Optional[Dict] = None):
        """
        Add a document to the vector store
        
        Args:
            id: Document ID
            text: Document text
            embedding: Document embedding
            metadata: Optional metadata
        """
        self.ids.append(id)
        self.documents.append(text)
        self.vectors.append(embedding)
        self.metadatas.append(metadata or {})
        
        # Persist to disk
        if self.persist_dir:
            self._save()
    
    def add_batch(self, ids: List[str], texts: List[str], embeddings: List[List[float]], metadatas: Optional[List[Dict]] = None):
        """
        Add multiple documents to the vector store
        
        Args:
            ids: List of document IDs
            texts: List of document texts
            embeddings: List of document embeddings
            metadatas: Optional list of metadata dicts
        """
        self.ids.extend(ids)
        self.documents.extend(texts)
        self.vectors.extend(embeddings)
        self.metadatas.extend(metadatas or [{} for _ in ids])
        
        # Persist to disk
        if self.persist_dir:
            self._save()
    
    def search(self, embedding: List[float], n_results: int = 5) -> List[Dict]:
        """
        Search for similar documents using cosine similarity
        
        Args:
            embedding: Query embedding
            n_results: Number of results to return
            
        Returns:
            List of matching documents with scores
        """
        if not self.vectors:
            return []
        
        # Convert to numpy arrays
        query_vec = np.array(embedding)
        doc_vecs = np.array(self.vectors)
        
        # Compute cosine similarity
        similarities = self._cosine_similarity(query_vec, doc_vecs)
        
        # Get top k indices
        k = min(n_results, len(similarities))
        top_indices = np.argsort(similarities)[::-1][:k]
        
        # Format results
        results = []
        for idx in top_indices:
            results.append({
                'id': self.ids[idx],
                'text': self.documents[idx],
                'metadata': self.metadatas[idx],
                'score': float(similarities[idx])
            })
        
        return results
    
    def _cosine_similarity(self, query: np.ndarray, documents: np.ndarray) -> np.ndarray:
        """Compute cosine similarity between query and documents"""
        # Normalize query vector
        query_norm_val = np.linalg.norm(query)
        if query_norm_val == 0:
            return np.zeros(documents.shape[0])
        query_norm = query / query_norm_val

        # Normalize document vectors (guard against zero vectors)
        doc_norm_vals = np.linalg.norm(documents, axis=1, keepdims=True)
        doc_norm_vals[doc_norm_vals == 0] = 1  # avoid division by zero
        doc_norms = documents / doc_norm_vals

        # Compute similarity
        similarities = np.dot(doc_norms, query_norm)

        return similarities
    
    def delete(self, id: str):
        """Delete a document from the vector store"""
        if id in self.ids:
            idx = self.ids.index(id)
            self.ids.pop(idx)
            self.documents.pop(idx)
            self.vectors.pop(idx)
            self.metadatas.pop(idx)
            
            # Persist to disk
            if self.persist_dir:
                self._save()
    
    def get(self, id: str) -> Optional[Dict]:
        """Get a document by ID"""
        if id in self.ids:
            idx = self.ids.index(id)
            return {
                'id': self.ids[idx],
                'text': self.documents[idx],
                'metadata': self.metadatas[idx]
            }
        return None
    
    def count(self) -> int:
        """Get the number of documents in the store"""
        return len(self.ids)
    
    def clear(self):
        """Clear all documents from the store"""
        self.ids.clear()
        self.documents.clear()
        self.vectors.clear()
        self.metadatas.clear()
        
        # Persist to disk
        if self.persist_dir:
            self._save()
    
    def _save(self):
        """Save to disk"""
        if not self.persist_dir:
            return

        self.persist_dir.mkdir(parents=True, exist_ok=True)

        data = {
            'ids': self.ids,
            'documents': self.documents,
            'vectors': self.vectors,
            'metadatas': self.metadatas
        }

        filepath = self.persist_dir / 'vectorstore.json'
        with filepath.open('w', encoding='utf-8') as f:
            json.dump(data, f)

    def _load(self):
        """Load from disk"""
        if not self.persist_dir:
            return

        filepath = self.persist_dir / 'vectorstore.json'
        if filepath.exists():
            with filepath.open('r', encoding='utf-8') as f:
                data = json.load(f)

            self.ids = data.get('ids', [])
            self.documents = data.get('documents', [])
            self.vectors = data.get('vectors', [])
            self.metadatas = data.get('metadatas', [])
