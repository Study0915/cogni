"""
PDF parser using PyMuPDF and pdfplumber
"""

import fitz  # PyMuPDF
import pdfplumber
from typing import Dict, List, Optional
from .base import BaseParser, ParsedContent


class PDFParser(BaseParser):
    """PDF document parser"""
    
    def parse(self, file_path: str) -> ParsedContent:
        """Parse a PDF file"""
        with open(file_path, 'rb') as f:
            content = f.read()
        return self.parse_bytes(content, file_path)
    
    def parse_bytes(self, content: bytes, filename: str = "document.pdf") -> ParsedContent:
        """Parse PDF content from bytes"""
        # Extract text using PyMuPDF (faster)
        text = self._extract_text_pymupdf(content)
        
        # Extract metadata using pdfplumber (more accurate)
        metadata = self._extract_metadata(content)
        
        # Extract title from metadata or filename
        title = metadata.get('title', '')
        if not title:
            title = filename.replace('.pdf', '').replace('_', ' ').strip()
        
        # Chunk the text
        chunks = self.chunk_text(text)
        
        return ParsedContent(
            title=title,
            content_type="pdf",
            text=text,
            metadata=metadata,
            chunks=chunks
        )
    
    def _extract_text_pymupdf(self, content: bytes) -> str:
        """Extract text using PyMuPDF"""
        try:
            doc = fitz.open(stream=content, filetype="pdf")
            text_parts = []
            
            for page_num in range(len(doc)):
                page = doc[page_num]
                page_text = page.get_text("text")
                if page_text.strip():
                    text_parts.append(f"--- Page {page_num + 1} ---\n{page_text}")
            
            doc.close()
            return "\n\n".join(text_parts)
        except Exception as e:
            print(f"PyMuPDF extraction failed: {e}")
            return ""
    
    def _extract_text_pdfplumber(self, content: bytes) -> str:
        """Extract text using pdfplumber (fallback)"""
        try:
            import io
            pdf_file = io.BytesIO(content)
            text_parts = []
            
            with pdfplumber.open(pdf_file) as pdf:
                for i, page in enumerate(pdf.pages):
                    page_text = page.extract_text()
                    if page_text:
                        text_parts.append(f"--- Page {i + 1} ---\n{page_text}")
            
            return "\n\n".join(text_parts)
        except Exception as e:
            print(f"pdfplumber extraction failed: {e}")
            return ""
    
    def _extract_metadata(self, content: bytes) -> Dict:
        """Extract PDF metadata"""
        metadata = {}
        
        try:
            doc = fitz.open(stream=content, filetype="pdf")
            meta = doc.metadata
            
            if meta:
                metadata = {
                    'title': meta.get('title', ''),
                    'author': meta.get('author', ''),
                    'subject': meta.get('subject', ''),
                    'keywords': meta.get('keywords', ''),
                    'creator': meta.get('creator', ''),
                    'producer': meta.get('producer', ''),
                    'creation_date': meta.get('creationDate', ''),
                    'modification_date': meta.get('modDate', ''),
                }
            
            # Add page count
            metadata['page_count'] = len(doc)
            
            doc.close()
        except Exception as e:
            print(f"Metadata extraction failed: {e}")
        
        return metadata
    
    def extract_images(self, content: bytes, output_dir: str) -> List[str]:
        """Extract images from PDF"""
        image_paths = []
        
        try:
            doc = fitz.open(stream=content, filetype="pdf")
            
            for page_num in range(len(doc)):
                page = doc[page_num]
                image_list = page.get_images(full=True)
                
                for img_index, img in enumerate(image_list):
                    xref = img[0]
                    base_image = doc.extract_image(xref)
                    
                    if base_image:
                        image_bytes = base_image["image"]
                        image_ext = base_image["ext"]
                        image_path = f"{output_dir}/page{page_num + 1}_img{img_index + 1}.{image_ext}"
                        
                        with open(image_path, 'wb') as f:
                            f.write(image_bytes)
                        
                        image_paths.append(image_path)
            
            doc.close()
        except Exception as e:
            print(f"Image extraction failed: {e}")
        
        return image_paths
