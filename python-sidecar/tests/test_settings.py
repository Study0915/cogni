"""
Tests for Settings API
"""

import pytest
import json
import tempfile
import os
from pathlib import Path
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

# Add the src directory to the path
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from src.main import app
from src.api.settings import Settings, load_settings, save_settings, SETTINGS_FILE


@pytest.fixture
def client():
    """Create test client"""
    return TestClient(app)


@pytest.fixture
def temp_settings_file():
    """Create a temporary settings file"""
    with tempfile.NamedTemporaryFile(mode='w', suffix='.json', delete=False) as f:
        json.dump({
            "llm_provider": "deepseek",
            "llm_model": "deepseek-chat",
            "api_key": "",
            "theme": "dark",
            "language": "en",
            "embedding_provider": "local",
            "embedding_model": "all-MiniLM-L6-v2",
            "chunk_size": 1000,
            "chunk_overlap": 200,
            "max_entities_per_doc": 20,
            "max_relations_per_doc": 30
        }, f)
        temp_path = f.name
    
    yield temp_path
    
    # Cleanup
    if os.path.exists(temp_path):
        os.unlink(temp_path)


class TestSettings:
    """Test Settings model"""
    
    def test_default_settings(self):
        """Test default settings values"""
        settings = Settings()
        assert settings.llm_provider == "deepseek"
        assert settings.llm_model == "deepseek-chat"
        assert settings.api_key == ""
        assert settings.theme == "dark"
        assert settings.language == "en"
        assert settings.embedding_provider == "local"
        assert settings.embedding_model == "all-MiniLM-L6-v2"
        assert settings.chunk_size == 1000
        assert settings.chunk_overlap == 200
        assert settings.max_entities_per_doc == 20
        assert settings.max_relations_per_doc == 30
    
    def test_custom_settings(self):
        """Test custom settings values"""
        settings = Settings(
            llm_provider="openai",
            llm_model="gpt-4",
            api_key="test-key",
            theme="light"
        )
        assert settings.llm_provider == "openai"
        assert settings.llm_model == "gpt-4"
        assert settings.api_key == "test-key"
        assert settings.theme == "light"


class TestSettingsPersistence:
    """Test settings persistence functions"""
    
    def test_save_and_load_settings(self, temp_settings_file):
        """Test saving and loading settings"""
        with patch('src.api.settings.SETTINGS_FILE', Path(temp_settings_file)):
            # Create new settings
            settings = Settings(
                llm_provider="openai",
                llm_model="gpt-4",
                api_key="test-key"
            )
            
            # Save settings
            result = save_settings(settings)
            assert result is True
            
            # Load settings
            loaded = load_settings()
            assert loaded.llm_provider == "openai"
            assert loaded.llm_model == "gpt-4"
            assert loaded.api_key == "test-key"
    
    def test_load_nonexistent_settings(self):
        """Test loading settings when file doesn't exist"""
        with patch('src.api.settings.SETTINGS_FILE', Path("/nonexistent/path.json")):
            settings = load_settings()
            assert settings.llm_provider == "deepseek"  # Default value


class TestSettingsAPI:
    """Test Settings API endpoints"""
    
    def test_get_settings(self, client):
        """Test GET /api/settings"""
        response = client.get("/api/settings")
        assert response.status_code == 200
        data = response.json()
        assert "llm_provider" in data
        assert "llm_model" in data
        assert "theme" in data
    
    def test_update_settings(self, client):
        """Test POST /api/settings"""
        new_settings = {
            "llm_provider": "openai",
            "llm_model": "gpt-4",
            "theme": "light"
        }
        
        response = client.post("/api/settings", json=new_settings)
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "success"
    
    def test_reset_settings(self, client):
        """Test POST /api/settings/reset"""
        response = client.post("/api/settings/reset")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "success"
    
    def test_export_settings(self, client):
        """Test GET /api/settings/export"""
        response = client.get("/api/settings/export")
        assert response.status_code == 200
        data = response.json()
        assert "settings" in data
        assert "file_path" in data


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
