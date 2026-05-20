"""
Web content parser (HTML, URL)
"""

from typing import Dict, List, Optional
from .base import BaseParser, ParsedContent


class HtmlParser(BaseParser):
    """HTML content parser"""
    
    def parse(self, file_path: str) -> ParsedContent:
        """Parse an HTML file"""
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        return self.parse_bytes(content.encode('utf-8'), file_path)
    
    def parse_bytes(self, content: bytes, filename: str = "page.html") -> ParsedContent:
        """Parse HTML content from bytes"""
        try:
            from bs4 import BeautifulSoup
            
            html = content.decode('utf-8', errors='ignore')
            soup = BeautifulSoup(html, 'lxml')
            
            # Remove script and style elements
            for element in soup(['script', 'style', 'nav', 'footer', 'header']):
                element.decompose()
            
            # Extract title
            title = ''
            if soup.title:
                title = soup.title.string or ''
            
            # Extract main content
            # Try to find main content area
            main_content = soup.find('main') or soup.find('article') or soup.find('div', class_='content') or soup.body
            
            if main_content:
                text = main_content.get_text(separator='\n', strip=True)
            else:
                text = soup.get_text(separator='\n', strip=True)
            
            # Clean up text
            lines = [line.strip() for line in text.split('\n') if line.strip()]
            text = '\n'.join(lines)
            
            # Extract metadata
            metadata = {
                'filename': filename,
                'format': 'html',
                'title': title,
            }
            
            # Extract meta tags
            meta_tags = {}
            for meta in soup.find_all('meta'):
                name = meta.get('name') or meta.get('property', '')
                content_val = meta.get('content', '')
                if name and content_val:
                    meta_tags[name] = content_val
            
            if meta_tags:
                metadata['meta'] = meta_tags
                if 'description' in meta_tags:
                    metadata['description'] = meta_tags['description']
                if 'author' in meta_tags:
                    metadata['author'] = meta_tags['author']
            
            # Chunk the text
            chunks = self.chunk_text(text)
            
            return ParsedContent(
                title=title or filename.replace('.html', ''),
                content_type="web",
                text=text,
                metadata=metadata,
                chunks=chunks
            )
            
        except Exception as e:
            print(f"HTML parsing failed: {e}")
            return ParsedContent(
                title=filename,
                content_type="web",
                text="",
                metadata={'error': str(e)},
                chunks=[]
            )


class UrlParser(BaseParser):
    """URL content parser"""
    
    def parse(self, url: str) -> ParsedContent:
        """Parse content from URL"""
        try:
            import requests
            from bs4 import BeautifulSoup
            
            # Fetch URL
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
            response = requests.get(url, headers=headers, timeout=10)
            response.raise_for_status()
            
            html = response.text
            soup = BeautifulSoup(html, 'lxml')
            
            # Remove script and style elements
            for element in soup(['script', 'style', 'nav', 'footer', 'header']):
                element.decompose()
            
            # Extract title
            title = ''
            if soup.title:
                title = soup.title.string or ''
            
            # Extract main content
            main_content = soup.find('main') or soup.find('article') or soup.find('div', class_='content') or soup.body
            
            if main_content:
                text = main_content.get_text(separator='\n', strip=True)
            else:
                text = soup.get_text(separator='\n', strip=True)
            
            # Clean up text
            lines = [line.strip() for line in text.split('\n') if line.strip()]
            text = '\n'.join(lines)
            
            # Extract metadata
            metadata = {
                'url': url,
                'format': 'web',
                'title': title,
                'domain': url.split('/')[2] if len(url.split('/')) > 2 else '',
            }
            
            # Extract meta tags
            meta_tags = {}
            for meta in soup.find_all('meta'):
                name = meta.get('name') or meta.get('property', '')
                content_val = meta.get('content', '')
                if name and content_val:
                    meta_tags[name] = content_val
            
            if meta_tags:
                metadata['meta'] = meta_tags
            
            # Chunk the text
            chunks = self.chunk_text(text)
            
            return ParsedContent(
                title=title or url,
                content_type="web",
                text=text,
                metadata=metadata,
                chunks=chunks
            )
            
        except Exception as e:
            print(f"URL parsing failed: {e}")
            return ParsedContent(
                title=url,
                content_type="web",
                text="",
                metadata={'error': str(e), 'url': url},
                chunks=[]
            )
    
    def parse_bytes(self, content: bytes, filename: str = "web") -> ParsedContent:
        """Not applicable for URL parser"""
        raise NotImplementedError("Use parse(url) for URL parser")
