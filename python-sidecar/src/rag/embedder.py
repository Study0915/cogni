"""
Embedding generation using OpenAI API or local models
"""

from typing import List, Optional
import openai
from ..core.config import settings


class Embedder:
    """Text embedding generator"""
    
    def __init__(self, api_key: Optional[str] = None, model: str = "text-embedding-3-small"):
        """
        Initialize embedder
        
        Args:
            api_key: OpenAI API key (optional, uses settings if not provided)
            model: Embedding model to use
        """
        self.api_key = api_key or settings.OPENAI_API_KEY
        self.model = model
        self.client = None
        
        if self.api_key:
            self.client = openai.OpenAI(api_key=self.api_key)
    
    def embed(self, text: str) -> List[float]:
        """
        Generate embedding for a single text
        
        Args:
            text: Text to embed
            
        Returns:
            List of floats representing the embedding
        """
        if not self.client:
            raise ValueError("OpenAI API key not configured")
        
        # Clean text
        text = text.replace("\n", " ").strip()
        
        # Truncate if too long (8191 tokens limit)
        if len(text) > 32000:
            text = text[:32000]
        
        response = self.client.embeddings.create(
            input=[text],
            model=self.model
        )
        
        return response.data[0].embedding
    
    def embed_batch(self, texts: List[str]) -> List[List[float]]:
        """
        Generate embeddings for multiple texts
        
        Args:
            texts: List of texts to embed
            
        Returns:
            List of embeddings
        """
        if not self.client:
            raise ValueError("OpenAI API key not configured")
        
        # Clean texts
        cleaned_texts = [t.replace("\n", " ").strip()[:32000] for t in texts]
        
        # OpenAI allows up to 2048 texts per batch
        all_embeddings = []
        batch_size = 100
        
        for i in range(0, len(cleaned_texts), batch_size):
            batch = cleaned_texts[i:i + batch_size]
            
            response = self.client.embeddings.create(
                input=batch,
                model=self.model
            )
            
            embeddings = [data.embedding for data in response.data]
            all_embeddings.extend(embeddings)
        
        return all_embeddings
    
    def get_embedding_dimension(self) -> int:
        """Get the dimension of embeddings"""
        # text-embedding-3-small produces 1536-dimensional vectors
        if self.model == "text-embedding-3-small":
            return 1536
        elif self.model == "text-embedding-3-large":
            return 3072
        elif self.model == "text-embedding-ada-002":
            return 1536
        else:
            return 1536  # Default


class LocalEmbedder(Embedder):
    """Local embedder using sentence-transformers (no API key required)"""
    
    def __init__(self, model_name: str = "all-MiniLM-L6-v2"):
        """
        Initialize local embedder
        
        Args:
            model_name: Name of the sentence-transformers model to use
        """
        self.model_name = model_name
        self.model = None
        self.dimension = None
        
        # Lazy loading - model will be loaded on first use
        self._load_model()
    
    def _load_model(self):
        """Load the sentence-transformers model"""
        try:
            from sentence_transformers import SentenceTransformer
            self.model = SentenceTransformer(self.model_name)
            # Get dimension from model
            self.dimension = self.model.get_sentence_embedding_dimension()
            print(f"Loaded local embedding model: {self.model_name} (dimension: {self.dimension})")
        except ImportError:
            print("sentence-transformers not installed. Using mock embedder.")
            self.model = None
            self.dimension = 384  # Default dimension for all-MiniLM-L6-v2
        except Exception as e:
            print(f"Error loading local embedding model: {e}")
            self.model = None
            self.dimension = 384
    
    def embed(self, text: str) -> List[float]:
        """
        Generate embedding for a single text
        
        Args:
            text: Text to embed
            
        Returns:
            List of floats representing the embedding
        """
        if not self.model:
            # Fallback to mock embedder if model not loaded
            return self._mock_embed(text)
        
        # Clean text
        text = text.replace("\n", " ").strip()
        
        # Generate embedding
        embedding = self.model.encode(text, show_progress_bar=False)
        return embedding.tolist()
    
    def embed_batch(self, texts: List[str]) -> List[List[float]]:
        """
        Generate embeddings for multiple texts
        
        Args:
            texts: List of texts to embed
            
        Returns:
            List of embeddings
        """
        if not self.model:
            # Fallback to mock embedder if model not loaded
            return [self._mock_embed(text) for text in texts]
        
        # Clean texts
        cleaned_texts = [t.replace("\n", " ").strip() for t in texts]
        
        # Generate embeddings
        embeddings = self.model.encode(cleaned_texts, show_progress_bar=False, batch_size=32)
        return embeddings.tolist()
    
    def get_embedding_dimension(self) -> int:
        """Get the dimension of embeddings"""
        return self.dimension or 384
    
    def _mock_embed(self, text: str) -> List[float]:
        """Generate a mock embedding (fallback)"""
        import hashlib
        
        # Create a deterministic but pseudo-random embedding from text
        hash_bytes = hashlib.sha256(text.encode()).digest()
        
        # Repeat hash to fill dimension
        embedding = []
        for i in range(self.dimension or 384):
            byte_idx = i % len(hash_bytes)
            # Normalize to [-1, 1]
            value = (hash_bytes[byte_idx] / 127.5) - 1.0
            embedding.append(value)
        
        return embedding


class MockEmbedder(Embedder):
    """Mock embedder for testing (no API key required)"""
    
    def __init__(self, dimension: int = 1536):
        self.dimension = dimension
        self.model = "mock"
    
    def embed(self, text: str) -> List[float]:
        """Generate a mock embedding"""
        import hashlib
        import struct
        
        # Create a deterministic but pseudo-random embedding from text
        hash_bytes = hashlib.sha256(text.encode()).digest()
        
        # Repeat hash to fill dimension
        embedding = []
        for i in range(self.dimension):
            byte_idx = i % len(hash_bytes)
            # Normalize to [-1, 1]
            value = (hash_bytes[byte_idx] / 127.5) - 1.0
            embedding.append(value)
        
        return embedding
    
    def embed_batch(self, texts: List[str]) -> List[List[float]]:
        """Generate mock embeddings for multiple texts"""
        return [self.embed(text) for text in texts]
