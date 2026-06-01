"""
Parser factory for selecting the right parser
"""

from importlib import import_module
from typing import Optional
from .base import BaseParser, ParsedContent


class ParserFactory:
    """Factory for creating parsers"""

    PARSER_CLASSES = {
        "PDFParser": (".pdf_parser", "PDFParser"),
        "MarkdownParser": (".markdown_parser", "MarkdownParser"),
        "CodeParser": (".code_parser", "CodeParser"),
        "ImageParser": (".image_parser", "ImageParser"),
        "AudioParser": (".audio_parser", "AudioParser"),
        "DocxParser": (".office_parser", "DocxParser"),
        "XlsxParser": (".office_parser", "XlsxParser"),
        "PptxParser": (".office_parser", "PptxParser"),
        "NotebookParser": (".notebook_parser", "NotebookParser"),
        "HtmlParser": (".web_parser", "HtmlParser"),
    }
    
    # File extension to parser mapping
    PARSERS = {
        # Documents
        '.pdf': "PDFParser",
        '.md': "MarkdownParser",
        '.markdown': "MarkdownParser",
        
        # Office
        '.docx': "DocxParser",
        '.doc': "DocxParser",
        '.xlsx': "XlsxParser",
        '.xls': "XlsxParser",
        '.pptx': "PptxParser",
        '.ppt': "PptxParser",
        
        # Notebooks
        '.ipynb': "NotebookParser",
        
        # Web
        '.html': "HtmlParser",
        '.htm': "HtmlParser",
        
        # Code
        '.py': "CodeParser",
        '.js': "CodeParser",
        '.ts': "CodeParser",
        '.jsx': "CodeParser",
        '.tsx': "CodeParser",
        '.rs': "CodeParser",
        '.go': "CodeParser",
        '.java': "CodeParser",
        '.cpp': "CodeParser",
        '.c': "CodeParser",
        '.h': "CodeParser",
        '.rb': "CodeParser",
        '.php': "CodeParser",
        '.swift': "CodeParser",
        '.kt': "CodeParser",
        '.scala': "CodeParser",
        '.r': "CodeParser",
        '.m': "CodeParser",
        '.sql': "CodeParser",
        '.sh': "CodeParser",
        '.bash': "CodeParser",
        '.zsh': "CodeParser",
        '.yml': "CodeParser",
        '.yaml': "CodeParser",
        '.toml': "CodeParser",
        '.json': "CodeParser",
        '.xml': "CodeParser",
        '.css': "CodeParser",
        '.scss': "CodeParser",
        '.less': "CodeParser",
        
        # Images
        '.jpg': "ImageParser",
        '.jpeg': "ImageParser",
        '.png': "ImageParser",
        '.gif': "ImageParser",
        '.bmp': "ImageParser",
        '.tiff': "ImageParser",
        '.webp': "ImageParser",
        '.svg': "ImageParser",
        
        # Audio
        '.mp3': "AudioParser",
        '.wav': "AudioParser",
        '.ogg': "AudioParser",
        '.flac': "AudioParser",
        '.m4a': "AudioParser",
        '.aac': "AudioParser",
        '.wma': "AudioParser",
    }

    @classmethod
    def _load_parser_class(cls, parser_name: str):
        module_name, class_name = cls.PARSER_CLASSES[parser_name]
        module = import_module(module_name, package=__package__)
        return getattr(module, class_name)
    
    @classmethod
    def get_parser(cls, filename: str) -> Optional[BaseParser]:
        """Get parser for file type"""
        for ext, parser_name in cls.PARSERS.items():
            if filename.lower().endswith(ext):
                parser_class = cls._load_parser_class(parser_name)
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
    
    @classmethod
    def get_supported_categories(cls) -> dict:
        """Get supported file categories"""
        return {
            'Documents': ['.pdf', '.md', '.markdown'],
            'Office': ['.docx', '.doc', '.xlsx', '.xls', '.pptx', '.ppt'],
            'Notebooks': ['.ipynb'],
            'Web': ['.html', '.htm'],
            'Code': ['.py', '.js', '.ts', '.jsx', '.tsx', '.rs', '.go', '.java', '.cpp', '.c', '.h'],
            'Images': ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.webp', '.svg'],
            'Audio': ['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac', '.wma'],
        }
