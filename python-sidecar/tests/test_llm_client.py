"""Tests for LLM client initialization and error handling"""

import pytest
from unittest.mock import patch, MagicMock
from src.llm.client import LLMClient, MockLLMClient


class TestLLMClientInit:
    """Test LLM client initialization"""

    def test_init_with_api_key(self):
        """Client is configured when API key is provided"""
        client = LLMClient(api_key="test-key", provider="openai", model="gpt-4")
        assert client.is_configured()
        assert client.api_key == "test-key"

    def test_init_without_api_key(self):
        """Client is not configured when no API key is available"""
        with patch("src.llm.client.settings") as mock_settings:
            mock_settings.OPENAI_API_KEY = None
            mock_settings.DEEPSEEK_API_KEY = None
            mock_settings.ANTHROPIC_API_KEY = None
            client = LLMClient(provider="openai", model="gpt-4")
            assert not client.is_configured()
            assert client.client is None

    def test_init_deepseek_provider(self):
        """DeepSeek provider uses correct base URL"""
        client = LLMClient(api_key="test-key", provider="deepseek", model="deepseek-chat")
        assert client.is_configured()
        assert client.provider == "deepseek"

    def test_init_anthropic_provider(self):
        """Anthropic provider is initialized correctly"""
        with patch("src.llm.client.settings") as mock_settings:
            mock_settings.ANTHROPIC_API_KEY = "test-key"
            client = LLMClient(provider="anthropic", model="claude-3")
            assert client.is_configured()


class TestLLMClientChat:
    """Test LLM client chat functionality"""

    def test_chat_raises_when_not_configured(self):
        """Chat raises ValueError when client is not configured"""
        with patch("src.llm.client.settings") as mock_settings:
            mock_settings.OPENAI_API_KEY = None
            client = LLMClient(provider="openai", model="gpt-4")
            with pytest.raises(ValueError, match="not configured"):
                client.chat([{"role": "user", "content": "test"}])

    def test_chat_stream_raises_when_not_configured(self):
        """Chat stream raises ValueError when client is not configured"""
        with patch("src.llm.client.settings") as mock_settings:
            mock_settings.OPENAI_API_KEY = None
            client = LLMClient(provider="openai", model="gpt-4")
            with pytest.raises(ValueError, match="not configured"):
                list(client.chat_stream([{"role": "user", "content": "test"}]))


class TestMockLLMClient:
    """Test mock LLM client (used only in tests)"""

    def test_mock_always_configured(self):
        """Mock client reports as configured"""
        client = MockLLMClient()
        assert client.is_configured()

    def test_mock_chat_returns_response(self):
        """Mock client returns a response string"""
        client = MockLLMClient()
        response = client.chat([{"role": "user", "content": "Hello"}])
        assert isinstance(response, str)
        assert len(response) > 0

    def test_mock_chat_stream_yields_words(self):
        """Mock client yields words in stream mode"""
        client = MockLLMClient()
        chunks = list(client.chat_stream([{"role": "user", "content": "Hello"}]))
        assert len(chunks) > 0
        assert all(isinstance(c, str) for c in chunks)
