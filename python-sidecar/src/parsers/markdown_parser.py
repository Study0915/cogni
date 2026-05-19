"""
Markdown parser
"""

import re
from typing import Dict, List
from .base import BaseParser, ParsedContent


class MarkdownParser(BaseParser):
    """Markdown document parser"""
    
    def parse(self, file_path: str) -> ParsedContent:
        """Parse a Markdown file"""
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        return self.parse_bytes(content.encode('utf-8'), file_path)
    
    def parse_bytes(self, content: bytes, filename: str = "document.md") -> ParsedContent:
        """Parse Markdown content from bytes"""
        text = content.decode('utf-8', errors='ignore')
        
        # Extract title from first heading or filename
        title = self._extract_title(text, filename)
        
        # Extract metadata
        metadata = self._extract_metadata(text, filename)
        
        # Clean markdown syntax for better chunking
        clean_text = self._clean_markdown(text)
        
        # Chunk the text
        chunks = self.chunk_text(clean_text)
        
        return ParsedContent(
            title=title,
            content_type="markdown",
            text=text,
            metadata=metadata,
            chunks=chunks
        )
    
    def _extract_title(self, text: str, filename: str) -> str:
        """Extract title from first heading"""
        # Look for first heading
        match = re.search(r'^#\s+(.+)$', text, re.MULTILINE)
        if match:
            return match.group(1).strip()
        
        # Fallback to filename
        return filename.replace('.md', '').replace('_', ' ').strip()
    
    def _extract_metadata(self, text: str, filename: str) -> Dict:
        """Extract metadata from frontmatter"""
        metadata = {
            'filename': filename,
            'word_count': len(text.split()),
            'line_count': len(text.split('\n')),
        }
        
        # Check for YAML frontmatter
        frontmatter_match = re.search(r'^---\s*\n(.*?)\n---\s*\n', text, re.DOTALL)
        if frontmatter_match:
            try:
                import yaml
                fm = yaml.safe_load(frontmatter_match.group(1))
                if isinstance(fm, dict):
                    metadata.update(fm)
            except:
                pass
        
        return metadata
    
    def _clean_markdown(self, text: str) -> str:
        """Clean markdown syntax for better text extraction"""
        # Remove frontmatter
        text = re.sub(r'^---\s*\n.*?\n---\s*\n', '', text, flags=re.DOTALL)
        
        # Remove code blocks
        text = re.sub(r'```.*?```', '[code block]', text, flags=re.DOTALL)
        
        # Remove inline code
        text = re.sub(r'`[^`]+`', '', text)
        
        # Remove images
        text = re.sub(r'!\[.*?\]\(.*?\)', '', text)
        
        # Remove links but keep text
        text = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', text)
        
        # Remove HTML tags
        text = re.sub(r'<[^>]+>', '', text)
        
        # Remove extra whitespace
        text = re.sub(r'\n\s*\n', '\n\n', text)
        
        return text.strip()
    
    def extract_sections(self, text: str) -> List[Dict]:
        """Extract sections from markdown"""
        sections = []
        current_section = None
        current_content = []
        
        for line in text.split('\n'):
            heading_match = re.match(r'^(#{1,6})\s+(.+)$', line)
            
            if heading_match:
                # Save previous section
                if current_section:
                    current_section['content'] = '\n'.join(current_content).strip()
                    sections.append(current_section)
                
                # Start new section
                level = len(heading_match.group(1))
                current_section = {
                    'level': level,
                    'title': heading_match.group(2).strip(),
                    'content': ''
                }
                current_content = []
            else:
                current_content.append(line)
        
        # Save last section
        if current_section:
            current_section['content'] = '\n'.join(current_content).strip()
            sections.append(current_section)
        
        return sections
