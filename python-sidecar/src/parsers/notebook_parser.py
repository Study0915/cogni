"""
Jupyter Notebook parser
"""

from typing import Dict, List, Optional
from .base import BaseParser, ParsedContent


class NotebookParser(BaseParser):
    """Jupyter Notebook (.ipynb) parser"""
    
    def parse(self, file_path: str) -> ParsedContent:
        """Parse a Jupyter notebook"""
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        return self.parse_bytes(content.encode('utf-8'), file_path)
    
    def parse_bytes(self, content: bytes, filename: str = "notebook.ipynb") -> ParsedContent:
        """Parse notebook from bytes"""
        try:
            import nbformat
            import json
            
            # Parse notebook
            notebook_data = json.loads(content.decode('utf-8'))
            nb = nbformat.reads(json.dumps(notebook_data), as_version=4)
            
            # Extract content from cells
            all_text = []
            code_cells = []
            markdown_cells = []
            
            for i, cell in enumerate(nb.cells):
                if cell.cell_type == 'markdown':
                    markdown_cells.append(cell.source)
                    all_text.append(f"--- Markdown Cell {len(markdown_cells)} ---\n{cell.source}")
                elif cell.cell_type == 'code':
                    code_cells.append(cell.source)
                    all_text.append(f"--- Code Cell {len(code_cells)} ---\n{cell.source}")
                    
                    # Include outputs if available
                    if hasattr(cell, 'outputs') and cell.outputs:
                        for output in cell.outputs:
                            if hasattr(output, 'text'):
                                all_text.append(f"Output: {output.text}")
            
            text = "\n\n".join(all_text)
            
            # Extract metadata
            metadata = {
                'filename': filename,
                'format': 'ipynb',
                'cell_count': len(nb.cells),
                'code_cell_count': len(code_cells),
                'markdown_cell_count': len(markdown_cells),
            }
            
            # Extract notebook metadata
            if hasattr(nb, 'metadata') and nb.metadata:
                if 'kernelspec' in nb.metadata:
                    metadata['kernel'] = nb.metadata['kernelspec'].get('display_name', '')
                if 'language_info' in nb.metadata:
                    metadata['language'] = nb.metadata['language_info'].get('name', '')
            
            # Chunk the text
            chunks = self.chunk_text(text)
            
            return ParsedContent(
                title=filename.replace('.ipynb', ''),
                content_type="notebook",
                text=text,
                metadata=metadata,
                chunks=chunks
            )
            
        except Exception as e:
            print(f"Notebook parsing failed: {e}")
            return ParsedContent(
                title=filename,
                content_type="notebook",
                text="",
                metadata={'error': str(e)},
                chunks=[]
            )
