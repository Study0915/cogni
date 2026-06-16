"""Tests for entity extractor — real extraction + no-LLM behavior"""

import pytest
from unittest.mock import patch, MagicMock
from src.kg.extractor import EntityExtractor


class TestEntityExtractorInit:
    """Test entity extractor initialization"""

    def test_init_with_provided_llm_client(self):
        """Extractor uses provided LLM client"""
        mock_client = MagicMock()
        extractor = EntityExtractor(llm_client=mock_client)
        assert extractor.llm_client is mock_client

    def test_init_without_llm_configured(self):
        """Extractor sets llm_client=None when no API key available"""
        with patch("src.kg.extractor.settings") as mock_settings:
            mock_settings.DEFAULT_LLM_PROVIDER = "deepseek"
            mock_settings.DEFAULT_LLM_MODEL = "deepseek-chat"
            with patch("src.kg.extractor.LLMClient") as MockLLM:
                mock_instance = MagicMock()
                mock_instance.is_configured.return_value = False
                MockLLM.return_value = mock_instance
                extractor = EntityExtractor()
                assert extractor.llm_client is None


class TestEntityExtractorNoLLM:
    """Test entity extractor behavior when LLM is not available"""

    def test_extract_entities_returns_empty_when_no_llm(self):
        """Returns empty list when LLM is not configured"""
        extractor = EntityExtractor(llm_client=None)
        extractor.llm_client = None
        result = extractor.extract_entities("Some text about Machine Learning and Python")
        assert result == []

    def test_extract_relations_returns_empty_when_no_llm(self):
        """Returns empty list when LLM is not configured"""
        extractor = EntityExtractor(llm_client=None)
        extractor.llm_client = None
        entities = [{"name": "Python", "type": "TOOL"}]
        result = extractor.extract_relations("Some text", entities)
        assert result == []

    def test_extract_from_document_returns_empty_when_no_llm(self):
        """Returns empty entities and relations when LLM is not configured"""
        extractor = EntityExtractor(llm_client=None)
        extractor.llm_client = None
        entities, relations = extractor.extract_from_document("Some text", "doc-1")
        assert entities == []
        assert relations == []


class TestEntityExtractorWithLLM:
    """Test entity extractor with mock LLM"""

    def test_extract_entities_parses_json_response(self):
        """Extracts entities from valid JSON response"""
        mock_client = MagicMock()
        mock_client.chat.return_value = '[{"name": "Python", "type": "TOOL"}, {"name": "ML", "type": "CONCEPT"}]'
        extractor = EntityExtractor(llm_client=mock_client)
        result = extractor.extract_entities("Some text about Python and ML")
        assert len(result) == 2
        assert result[0]["name"] == "Python"
        assert result[0]["type"] == "TOOL"

    def test_extract_entities_filters_invalid_types(self):
        """Filters out entities with invalid types"""
        mock_client = MagicMock()
        mock_client.chat.return_value = '[{"name": "Python", "type": "TOOL"}, {"name": "Foo", "type": "INVALID"}]'
        extractor = EntityExtractor(llm_client=mock_client)
        # Text must be >= 10 chars to pass the short-text guard
        result = extractor.extract_entities("This is a longer text about Python and Foo tools")
        assert len(result) == 1
        assert result[0]["name"] == "Python"

    def test_extract_entities_returns_empty_on_short_text(self):
        """Returns empty list for very short text"""
        mock_client = MagicMock()
        extractor = EntityExtractor(llm_client=mock_client)
        result = extractor.extract_entities("Hi")
        assert result == []
        mock_client.chat.assert_not_called()

    def test_extract_entities_handles_llm_error(self):
        """Returns empty list when LLM call fails"""
        mock_client = MagicMock()
        mock_client.chat.side_effect = Exception("API error")
        extractor = EntityExtractor(llm_client=mock_client)
        result = extractor.extract_entities("Some text about Python and ML")
        assert result == []

    def test_extract_relations_handles_llm_error(self):
        """Returns empty list when LLM call fails"""
        mock_client = MagicMock()
        mock_client.chat.side_effect = Exception("API error")
        extractor = EntityExtractor(llm_client=mock_client)
        entities = [{"name": "Python", "type": "TOOL"}]
        result = extractor.extract_relations("Some text", entities)
        assert result == []

    def test_parse_json_response_with_markdown(self):
        """Parses JSON wrapped in markdown code blocks"""
        mock_client = MagicMock()
        extractor = EntityExtractor(llm_client=mock_client)
        result = extractor._parse_json_response('```json\n[{"name": "X", "type": "Y"}]\n```')
        assert isinstance(result, list)
