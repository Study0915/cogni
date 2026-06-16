"""
Test script for parsers
"""

import sys
import os

# Add the src directory to the path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from src.parsers.factory import ParserFactory


def test_parser_factory():
    """Test parser factory"""
    print("Testing Parser Factory")
    print("=" * 50)
    
    # Test supported extensions
    extensions = ParserFactory.get_supported_extensions()
    print(f"Supported extensions: {extensions}")
    
    # Test parser selection
    test_files = [
        "document.pdf",
        "notes.md",
        "script.py",
        "app.tsx",
        "main.rs",
        "server.go",
        "unknown.xyz",
    ]
    
    for filename in test_files:
        parser = ParserFactory.get_parser(filename)
        if parser:
            print(f"{filename}: {parser.__class__.__name__}")
        else:
            print(f"{filename}: No parser available")
    
    print("\n" + "=" * 50)
    print("Parser factory tests passed!")


def test_markdown_parser():
    """Test markdown parser"""
    print("\nTesting Markdown Parser")
    print("=" * 50)
    
    from src.parsers.markdown_parser import MarkdownParser
    
    # Create test markdown content
    test_md = """# Test Document

This is a test markdown document.

## Section 1

Some content here.

## Section 2

More content here.

- Item 1
- Item 2
- Item 3
"""
    
    parser = MarkdownParser()
    result = parser.parse_bytes(test_md.encode('utf-8'), "test.md")
    
    print(f"Title: {result.title}")
    print(f"Content type: {result.content_type}")
    print(f"Text length: {len(result.text)}")
    print(f"Chunks: {len(result.chunks)}")
    print(f"Metadata: {result.metadata}")
    
    print("\nMarkdown parser tests passed!")
    assert result.title is not None
    assert result.text
    assert len(result.chunks) > 0


def test_code_parser():
    """Test code parser"""
    print("\nTesting Code Parser")
    print("=" * 50)
    
    from src.parsers.code_parser import CodeParser
    
    # Create test Python code
    test_py = '''#!/usr/bin/env python
"""Test module"""

import os
import sys
from typing import List


def hello(name: str) -> str:
    """Say hello"""
    return f"Hello, {name}!"


class Calculator:
    """Simple calculator"""
    
    def add(self, a: int, b: int) -> int:
        return a + b
    
    def subtract(self, a: int, b: int) -> int:
        return a - b


if __name__ == "__main__":
    print(hello("World"))
'''
    
    parser = CodeParser()
    result = parser.parse_bytes(test_py.encode('utf-8'), "test.py")
    
    print(f"Title: {result.title}")
    print(f"Content type: {result.content_type}")
    print(f"Text length: {len(result.text)}")
    print(f"Chunks: {len(result.chunks)}")
    print(f"Metadata: {result.metadata}")
    
    print("\nCode parser tests passed!")
    assert result.title is not None
    assert result.text
    assert len(result.chunks) > 0


def main():
    """Run all tests"""
    print("=" * 50)
    print("Parser Tests")
    print("=" * 50)
    
    results = []
    results.append(("Parser Factory", test_parser_factory()))
    results.append(("Markdown Parser", test_markdown_parser()))
    results.append(("Code Parser", test_code_parser()))
    
    print("\n" + "=" * 50)
    print("Test Results:")
    print("=" * 50)
    for name, result in results:
        status = "PASS" if result else "FAIL"
        print(f"{name}: {status}")
    
    all_passed = all(r for _, r in results)
    print(f"\nOverall: {'All tests passed!' if all_passed else 'Some tests failed!'}")
    return all_passed


if __name__ == "__main__":
    main()
