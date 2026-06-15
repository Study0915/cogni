"""
Tests for parser module imports and basic functionality
"""

import pytest


def test_pdf_parser_module_imports():
    """Verify pdf_parser module can be imported (requires pdfplumber)"""
    import src.parsers.pdf_parser as pdf_parser
    assert pdf_parser is not None


def test_markdown_parser_module_imports():
    """Verify markdown_parser module can be imported"""
    import src.parsers.markdown_parser as markdown_parser
    assert markdown_parser is not None


def test_code_parser_module_imports():
    """Verify code_parser module can be imported"""
    import src.parsers.code_parser as code_parser
    assert code_parser is not None


def test_parser_factory_returns_parser_for_known_types():
    """ParserFactory returns correct parser for supported file types"""
    from src.parsers.factory import ParserFactory

    md_parser = ParserFactory.get_parser("test.md")
    assert md_parser is not None

    py_parser = ParserFactory.get_parser("test.py")
    assert py_parser is not None


def test_parser_factory_returns_none_for_unknown_type():
    """ParserFactory returns None for unsupported file types"""
    from src.parsers.factory import ParserFactory

    parser = ParserFactory.get_parser("test.unknown_extension_xyz")
    assert parser is None
