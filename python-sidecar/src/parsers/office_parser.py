"""
Office document parser (Word, Excel, PowerPoint)
"""

from typing import Dict, List, Optional
from .base import BaseParser, ParsedContent


class DocxParser(BaseParser):
    """Microsoft Word document parser"""
    
    def parse(self, file_path: str) -> ParsedContent:
        """Parse a Word document"""
        with open(file_path, 'rb') as f:
            content = f.read()
        return self.parse_bytes(content, file_path)
    
    def parse_bytes(self, content: bytes, filename: str = "document.docx") -> ParsedContent:
        """Parse Word document from bytes"""
        try:
            from docx import Document
            import io
            
            doc = Document(io.BytesIO(content))
            
            # Extract text from paragraphs
            paragraphs = []
            for para in doc.paragraphs:
                if para.text.strip():
                    paragraphs.append(para.text)
            
            # Extract text from tables
            for table in doc.tables:
                for row in table.rows:
                    row_text = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                    if row_text:
                        paragraphs.append(" | ".join(row_text))
            
            text = "\n\n".join(paragraphs)
            
            # Extract metadata
            metadata = {
                'filename': filename,
                'format': 'docx',
                'paragraph_count': len(doc.paragraphs),
                'table_count': len(doc.tables),
            }
            
            # Extract properties
            if doc.core_properties:
                props = doc.core_properties
                metadata.update({
                    'title': props.title or '',
                    'author': props.author or '',
                    'created': str(props.created) if props.created else '',
                    'modified': str(props.modified) if props.modified else '',
                })
            
            # Chunk the text
            chunks = self.chunk_text(text)
            
            return ParsedContent(
                title=metadata.get('title') or filename.replace('.docx', ''),
                content_type="document",
                text=text,
                metadata=metadata,
                chunks=chunks
            )
            
        except Exception as e:
            print(f"DOCX parsing failed: {e}")
            return ParsedContent(
                title=filename,
                content_type="document",
                text="",
                metadata={'error': str(e)},
                chunks=[]
            )


class XlsxParser(BaseParser):
    """Microsoft Excel parser"""
    
    def parse(self, file_path: str) -> ParsedContent:
        """Parse an Excel file"""
        with open(file_path, 'rb') as f:
            content = f.read()
        return self.parse_bytes(content, file_path)
    
    def parse_bytes(self, content: bytes, filename: str = "spreadsheet.xlsx") -> ParsedContent:
        """Parse Excel file from bytes"""
        try:
            from openpyxl import load_workbook
            import io
            
            wb = load_workbook(io.BytesIO(content), read_only=True, data_only=True)
            
            # Extract text from all sheets
            all_text = []
            sheet_names = wb.sheetnames
            
            for sheet_name in sheet_names:
                ws = wb[sheet_name]
                sheet_text = [f"--- Sheet: {sheet_name} ---"]
                
                for row in ws.iter_rows(values_only=True):
                    row_values = [str(cell) if cell is not None else "" for cell in row]
                    if any(v.strip() for v in row_values):
                        sheet_text.append(" | ".join(row_values))
                
                if len(sheet_text) > 1:
                    all_text.extend(sheet_text)
            
            wb.close()
            
            text = "\n".join(all_text)
            
            # Extract metadata
            metadata = {
                'filename': filename,
                'format': 'xlsx',
                'sheet_count': len(sheet_names),
                'sheet_names': sheet_names,
            }
            
            # Chunk the text
            chunks = self.chunk_text(text)
            
            return ParsedContent(
                title=filename.replace('.xlsx', ''),
                content_type="spreadsheet",
                text=text,
                metadata=metadata,
                chunks=chunks
            )
            
        except Exception as e:
            print(f"XLSX parsing failed: {e}")
            return ParsedContent(
                title=filename,
                content_type="spreadsheet",
                text="",
                metadata={'error': str(e)},
                chunks=[]
            )


class PptxParser(BaseParser):
    """Microsoft PowerPoint parser"""
    
    def parse(self, file_path: str) -> ParsedContent:
        """Parse a PowerPoint file"""
        with open(file_path, 'rb') as f:
            content = f.read()
        return self.parse_bytes(content, file_path)
    
    def parse_bytes(self, content: bytes, filename: str = "presentation.pptx") -> ParsedContent:
        """Parse PowerPoint file from bytes"""
        try:
            from pptx import Presentation
            import io
            
            prs = Presentation(io.BytesIO(content))
            
            # Extract text from slides
            all_text = []
            slide_count = len(prs.slides)
            
            for i, slide in enumerate(prs.slides, 1):
                slide_text = [f"--- Slide {i} ---"]
                
                for shape in slide.shapes:
                    if hasattr(shape, "text") and shape.text.strip():
                        slide_text.append(shape.text)
                    
                    # Extract table text
                    if shape.has_table:
                        for row in shape.table.rows:
                            row_text = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                            if row_text:
                                slide_text.append(" | ".join(row_text))
                
                if len(slide_text) > 1:
                    all_text.extend(slide_text)
            
            text = "\n\n".join(all_text)
            
            # Extract metadata
            metadata = {
                'filename': filename,
                'format': 'pptx',
                'slide_count': slide_count,
            }
            
            # Extract properties
            if prs.core_properties:
                props = prs.core_properties
                metadata.update({
                    'title': props.title or '',
                    'author': props.author or '',
                })
            
            # Chunk the text
            chunks = self.chunk_text(text)
            
            return ParsedContent(
                title=metadata.get('title') or filename.replace('.pptx', ''),
                content_type="presentation",
                text=text,
                metadata=metadata,
                chunks=chunks
            )
            
        except Exception as e:
            print(f"PPTX parsing failed: {e}")
            return ParsedContent(
                title=filename,
                content_type="presentation",
                text="",
                metadata={'error': str(e)},
                chunks=[]
            )
