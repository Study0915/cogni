"""
Parser factory for selecting the right parser
"""

from typing import Optional
from .base import BaseParser, ParsedContent
from .pdf_parser import PDFParser
from .markdown_parser import MarkdownParser
from .code_parser import CodeParser
from .image_parser import ImageParser
from .audio_parser import AudioParser


class ParserFactory:
    """Factory for creating parsers"""
    
    # File extension to parser mapping
    PARSERS = {
        # Documents
        '.pdf': PDFParser,
        '.md': MarkdownParser,
        '.markdown': MarkdownParser,
        
        # Code
        '.py': CodeParser,
        '.js': CodeParser,
        '.ts': CodeParser,
        '.jsx': CodeParser,
        '.tsx': CodeParser,
        '.rs': CodeParser,
        '.go': CodeParser,
        '.java': CodeParser,
        '.cpp': CodeParser,
        '.c': CodeParser,
        '.h': CodeParser,
        
        # Images
        '.jpg': ImageParser,
        '.jpeg': ImageParser,
        '.png': ImageParser,
        '.gif': ImageParser,
        '.bmp': ImageParser,
        '.tiff': ImageParser,
        '.webp': ImageParser,
        
        # Audio
        '.mp3': AudioParser,
        '.wav': AudioParser,
        '.ogg': AudioParser,
        '.flac': AudioParser,
        '.m4a': AudioParser,
        '.aac': AudioParser,
    }
    
    @classmethod
    def get_parser(cls, filename: str) -> Optional[BaseParser]:
        """Get parser for file type"""
        for ext, parser_class in cls.PARSERS.items():
            if filename.lower().endswith(ext):
                return parser_class()
        return None
    
    @classmethod
    def parse_file(cls, file_path: str) -> Optional[ParsedContent]:
        """Parse a file using the appropriate parser"""
        parser = cls.get_parser(file_path)
        if parser:
            return parser.parse(file_path)
        return None
    
    @classmethod
    def parse_bytes(cls, content: bytes, filename: str) -> Optional[ParsedContent]:
        """Parse content from bytes using the appropriate parser"""
        parser = cls.get_parser(filename)
        if parser:
            return parser.parse_bytes(content, filename)
        return None
    
    @classmethod
    def get_supported_extensions(cls) -> list:
        """Get list of supported file extensions"""
        return list(cls.PARSERS.keys())
