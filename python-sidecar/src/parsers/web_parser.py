"""
Web content parser (HTML, URL) with Trafilatura integration
"""

from typing import Dict, List, Optional
from .base import BaseParser, ParsedContent


class HtmlParser(BaseParser):
    """HTML content parser with Trafilatura integration"""
    
    def parse(self, file_path: str) -> ParsedContent:
        """Parse an HTML file"""
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        return self.parse_bytes(content.encode('utf-8'), file_path)
    
    def parse_bytes(self, content: bytes, filename: str = "page.html") -> ParsedContent:
        """Parse HTML content from bytes"""
        try:
            html = content.decode('utf-8', errors='ignore')
            
            # Try using Trafilatura first (better content extraction)
            text, title, metadata = self._extract_with_trafilatura(html, filename)
            
            if not text:
                # Fallback to BeautifulSoup
                text, title, metadata = self._extract_with_beautifulsoup(html, filename)
            
            # Chunk the text
            chunks = self.chunk_text(text) if text else []
            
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
    
    def _extract_with_trafilatura(self, html: str, filename: str) -> tuple:
        """Extract content using Trafilatura"""
        try:
            import trafilatura
            
            # Extract main content
            text = trafilatura.extract(html, include_comments=False, include_tables=True)
            
            # Extract metadata
            metadata = trafilatura.extract_metadata(html)
            
            title = metadata.title if metadata else ''
            
            result_metadata = {
                'filename': filename,
                'format': 'html',
                'title': title,
                'extraction_method': 'trafilatura',
            }
            
            if metadata:
                if metadata.description:
                    result_metadata['description'] = metadata.description
                if metadata.author:
                    result_metadata['author'] = metadata.author
                if metadata.date:
                    result_metadata['date'] = metadata.date
                if metadata.sitename:
                    result_metadata['sitename'] = metadata.sitename
                if metadata.url:
                    result_metadata['url'] = metadata.url
            
            return text or '', title or '', result_metadata
            
        except ImportError:
            print("Trafilatura not available, falling back to BeautifulSoup")
            return '', '', {}
        except Exception as e:
            print(f"Trafilatura extraction failed: {e}")
            return '', '', {}
    
    def _extract_with_beautifulsoup(self, html: str, filename: str) -> tuple:
        """Extract content using BeautifulSoup (fallback)"""
        try:
            from bs4 import BeautifulSoup
            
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
                'filename': filename,
                'format': 'html',
                'title': title,
                'extraction_method': 'beautifulsoup',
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
            
            return text, title, metadata
            
        except Exception as e:
            print(f"BeautifulSoup extraction failed: {e}")
            return '', '', {'error': str(e)}


class UrlParser(BaseParser):
    """URL content parser with Trafilatura integration"""
    
    def parse(self, url: str) -> ParsedContent:
        """Parse content from URL"""
        try:
            # Try using Trafilatura first
            text, title, metadata = self._extract_url_with_trafilatura(url)
            
            if not text:
                # Fallback to requests + BeautifulSoup
                text, title, metadata = self._extract_url_with_requests(url)
            
            # Chunk the text
            chunks = self.chunk_text(text) if text else []
            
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
    
    def _extract_url_with_trafilatura(self, url: str) -> tuple:
        """Extract content from URL using Trafilatura"""
        try:
            import trafilatura
            
            # Fetch and extract content
            downloaded = trafilatura.fetch_url(url)
            if not downloaded:
                return '', '', {}
            
            # Extract main content
            text = trafilatura.extract(downloaded, include_comments=False, include_tables=True)
            
            # Extract metadata
            metadata = trafilatura.extract_metadata(downloaded)
            
            title = metadata.title if metadata else ''
            
            result_metadata = {
                'url': url,
                'format': 'web',
                'title': title,
                'domain': url.split('/')[2] if len(url.split('/')) > 2 else '',
                'extraction_method': 'trafilatura',
            }
            
            if metadata:
                if metadata.description:
                    result_metadata['description'] = metadata.description
                if metadata.author:
                    result_metadata['author'] = metadata.author
                if metadata.date:
                    result_metadata['date'] = metadata.date
                if metadata.sitename:
                    result_metadata['sitename'] = metadata.sitename
            
            return text or '', title or '', result_metadata
            
        except ImportError:
            print("Trafilatura not available, falling back to requests")
            return '', '', {}
        except Exception as e:
            print(f"Trafilatura URL extraction failed: {e}")
            return '', '', {}
    
    def _extract_url_with_requests(self, url: str) -> tuple:
        """Extract content from URL using requests + BeautifulSoup"""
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
                'extraction_method': 'beautifulsoup',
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
            
            return text, title, metadata
            
        except Exception as e:
            print(f"Requests URL extraction failed: {e}")
            return '', '', {'error': str(e), 'url': url}
    
    def parse_bytes(self, content: bytes, filename: str = "web") -> ParsedContent:
        """Not applicable for URL parser"""
        raise NotImplementedError("Use parse(url) for URL parser")
