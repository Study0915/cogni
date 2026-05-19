"""
Image parser with OCR support
"""

from typing import Dict, List, Optional
from .base import BaseParser, ParsedContent


class ImageParser(BaseParser):
    """Image parser with OCR text extraction"""
    
    def parse(self, file_path: str) -> ParsedContent:
        """Parse an image file"""
        with open(file_path, 'rb') as f:
            content = f.read()
        return self.parse_bytes(content, file_path)
    
    def parse_bytes(self, content: bytes, filename: str = "image.png") -> ParsedContent:
        """Parse image content from bytes"""
        # Extract text using OCR
        text = self._extract_text_ocr(content)
        
        # Extract metadata
        metadata = self._extract_metadata(content, filename)
        
        # Chunk the text if any
        chunks = self.chunk_text(text) if text else []
        
        return ParsedContent(
            title=filename.split('/')[-1].split('\\')[-1],
            content_type="image",
            text=text,
            metadata=metadata,
            chunks=chunks
        )
    
    def _extract_text_ocr(self, content: bytes) -> str:
        """Extract text from image using OCR"""
        try:
            # Try using PaddleOCR
            from paddleocr import PaddleOCR
            import numpy as np
            from PIL import Image
            import io
            
            # Convert bytes to image
            image = Image.open(io.BytesIO(content))
            img_array = np.array(image)
            
            # Initialize OCR
            ocr = PaddleOCR(use_angle_cls=True, lang='en')
            
            # Run OCR
            result = ocr.ocr(img_array, cls=True)
            
            # Extract text
            text_parts = []
            if result and result[0]:
                for line in result[0]:
                    if line and len(line) > 1:
                        text_parts.append(line[1][0])
            
            return '\n'.join(text_parts)
            
        except ImportError:
            # Fallback: return empty text with metadata
            print("PaddleOCR not available, skipping OCR")
            return ""
        except Exception as e:
            print(f"OCR failed: {e}")
            return ""
    
    def _extract_metadata(self, content: bytes, filename: str) -> Dict:
        """Extract image metadata"""
        metadata = {
            'filename': filename,
            'format': filename.split('.')[-1].lower() if '.' in filename else 'unknown',
        }
        
        try:
            from PIL import Image
            import io
            
            image = Image.open(io.BytesIO(content))
            
            metadata.update({
                'width': image.width,
                'height': image.height,
                'mode': image.mode,
                'format': image.format or metadata['format'],
            })
            
            # Extract EXIF data if available
            if hasattr(image, '_getexif') and image._getexif():
                exif = image._getexif()
                if exif:
                    metadata['exif'] = {
                        'Make': exif.get(271, ''),
                        'Model': exif.get(272, ''),
                        'DateTime': exif.get(306, ''),
                    }
            
        except Exception as e:
            print(f"Metadata extraction failed: {e}")
        
        return metadata
    
    def extract_faces(self, content: bytes, output_dir: str) -> List[str]:
        """Extract faces from image (placeholder)"""
        # This would use a face detection model
        return []
