"""
Code parser for various programming languages
"""

import re
from typing import Dict, List
from .base import BaseParser, ParsedContent


class CodeParser(BaseParser):
    """Code file parser"""
    
    # Language-specific patterns
    LANGUAGE_PATTERNS = {
        '.py': {
            'name': 'python',
            'comment': '#',
            'docstring': '"""',
            'function_pattern': r'def\s+(\w+)\s*\(',
            'class_pattern': r'class\s+(\w+)\s*[\(:]',
        },
        '.js': {
            'name': 'javascript',
            'comment': '//',
            'docstring': '/**',
            'function_pattern': r'(?:function\s+(\w+)|(?:const|let|var)\s+(\w+)\s*=\s*(?:function|\([^)]*\)\s*=>))',
            'class_pattern': r'class\s+(\w+)',
        },
        '.ts': {
            'name': 'typescript',
            'comment': '//',
            'docstring': '/**',
            'function_pattern': r'(?:function\s+(\w+)|(?:const|let|var)\s+(\w+)\s*=\s*(?:function|\([^)]*\)\s*=>))',
            'class_pattern': r'class\s+(\w+)',
        },
        '.rs': {
            'name': 'rust',
            'comment': '//',
            'docstring': '///',
            'function_pattern': r'fn\s+(\w+)\s*[\(<]',
            'class_pattern': r'struct\s+(\w+)|enum\s+(\w+)|impl\s+(\w+)',
        },
        '.go': {
            'name': 'go',
            'comment': '//',
            'docstring': '//',
            'function_pattern': r'func\s+(\w+)\s*\(',
            'class_pattern': r'type\s+(\w+)\s+struct',
        },
    }
    
    def parse(self, file_path: str) -> ParsedContent:
        """Parse a code file"""
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        return self.parse_bytes(content.encode('utf-8'), file_path)
    
    def parse_bytes(self, content: bytes, filename: str = "code.py") -> ParsedContent:
        """Parse code content from bytes"""
        text = content.decode('utf-8', errors='ignore')
        
        # Detect language
        language = self._detect_language(filename)
        
        # Extract title from filename
        title = filename.split('/')[-1].split('\\')[-1]
        
        # Extract metadata
        metadata = self._extract_metadata(text, filename, language)
        
        # Extract functions and classes
        structure = self._extract_structure(text, language)
        
        # Chunk the text
        chunks = self.chunk_text(text)
        
        return ParsedContent(
            title=title,
            content_type="code",
            text=text,
            metadata=metadata,
            chunks=chunks
        )
    
    def _detect_language(self, filename: str) -> Dict:
        """Detect programming language from filename"""
        for ext, lang_info in self.LANGUAGE_PATTERNS.items():
            if filename.endswith(ext):
                return lang_info
        
        return {
            'name': 'unknown',
            'comment': '#',
            'docstring': '"""',
            'function_pattern': r'',
            'class_pattern': r'',
        }
    
    def _extract_metadata(self, text: str, filename: str, language: Dict) -> Dict:
        """Extract code metadata"""
        lines = text.split('\n')
        
        metadata = {
            'filename': filename,
            'language': language['name'],
            'line_count': len(lines),
            'char_count': len(text),
        }
        
        # Count functions
        func_pattern = language.get('function_pattern', '')
        if func_pattern:
            functions = re.findall(func_pattern, text)
            metadata['function_count'] = len(functions)
            metadata['functions'] = [f for f in functions if f]
        
        # Count classes
        class_pattern = language.get('class_pattern', '')
        if class_pattern:
            classes = re.findall(class_pattern, text)
            metadata['class_count'] = len(classes)
            metadata['classes'] = [c for c in classes if c]
        
        # Extract imports
        imports = self._extract_imports(text, language['name'])
        if imports:
            metadata['imports'] = imports
        
        return metadata
    
    def _extract_imports(self, text: str, language: str) -> List[str]:
        """Extract import statements"""
        imports = []
        
        if language == 'python':
            # Python imports
            for match in re.finditer(r'^(?:from\s+(\S+)\s+)?import\s+(.+)$', text, re.MULTILINE):
                module = match.group(1) or ''
                names = match.group(2)
                imports.append(f"import {names}" if not module else f"from {module} import {names}")
        
        elif language in ['javascript', 'typescript']:
            # JS/TS imports
            for match in re.finditer(r'import\s+.*?from\s+[\'"]([^\'"]+)[\'"]', text):
                imports.append(match.group(1))
        
        return imports[:20]  # Limit to first 20 imports
    
    def _extract_structure(self, text: str, language: Dict) -> Dict:
        """Extract code structure (functions, classes)"""
        structure = {
            'functions': [],
            'classes': [],
        }
        
        # Extract functions
        func_pattern = language.get('function_pattern', '')
        if func_pattern:
            for match in re.finditer(func_pattern, text):
                name = match.group(1) or match.group(2)
                if name:
                    structure['functions'].append(name)
        
        # Extract classes
        class_pattern = language.get('class_pattern', '')
        if class_pattern:
            for match in re.finditer(class_pattern, text):
                name = next(g for g in match.groups() if g)
                if name:
                    structure['classes'].append(name)
        
        return structure
    
    def extract_comments(self, text: str, language: Dict) -> List[str]:
        """Extract comments from code"""
        comments = []
        comment_char = language.get('comment', '#')
        
        for line in text.split('\n'):
            stripped = line.strip()
            if stripped.startswith(comment_char):
                comment = stripped[len(comment_char):].strip()
                if comment and len(comment) > 5:  # Skip very short comments
                    comments.append(comment)
        
        return comments
