"""
Base parser class
"""

from abc import ABC, abstractmethod
from typing import Dict, List, Optional
from dataclasses import dataclass


@dataclass
class ParsedContent:
    """Parsed content data structure"""
    title: str
    content_type: str
    text: str
    metadata: Dict
    chunks: List[str] = None
    
    def __post_init__(self):
        if self.chunks is None:
            self.chunks = []


class BaseParser(ABC):
    """Base parser interface"""
    
    @abstractmethod
    def parse(self, file_path: str) -> ParsedContent:
        """
        Parse a file and extract content
        
        Args:
            file_path: Path to the file
            
        Returns:
            ParsedContent with extracted text and metadata
        """
        pass
    
    @abstractmethod
    def parse_bytes(self, content: bytes, filename: str) -> ParsedContent:
        """
        Parse content from bytes
        
        Args:
            content: File content as bytes
            filename: Original filename
            
        Returns:
            ParsedContent with extracted text and metadata
        """
        pass
    
    def chunk_text(self, text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
        """
        Split text into chunks with overlap
        
        Args:
            text: Text to chunk
            chunk_size: Maximum chunk size
            overlap: Overlap between chunks
            
        Returns:
            List of text chunks
        """
        if len(text) <= chunk_size:
            return [text]
        
        chunks = []
        start = 0
        while start < len(text):
            end = start + chunk_size
            
            # Try to break at sentence boundary
            if end < len(text):
                # Look for sentence end
                for sep in ['. ', '.\n', '!\n', '?\n', '!\n', '?\n']:
                    last_sep = text[start:end].rfind(sep)
                    if last_sep > chunk_size * 0.5:
                        end = start + last_sep + len(sep)
                        break
            
            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)
            
            start = end - overlap
            if start >= len(text):
                break
        
        return chunks
