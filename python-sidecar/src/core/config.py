"""
Configuration management
"""

from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional


class Settings(BaseSettings):
    """Application settings"""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    # API Settings
    API_HOST: str = "127.0.0.1"
    API_PORT: int = 8000
    DEBUG: bool = False

    # LLM Settings
    OPENAI_API_KEY: Optional[str] = None
    ANTHROPIC_API_KEY: Optional[str] = None
    DEEPSEEK_API_KEY: Optional[str] = None

    # Default LLM Provider
    DEFAULT_LLM_PROVIDER: str = "deepseek"
    DEFAULT_LLM_MODEL: str = "deepseek-chat"

    # Database Settings
    DATABASE_URL: str = "sqlite:///./cogni.db"

    # ChromaDB Settings
    CHROMA_PERSIST_DIR: str = "./chroma_db"

    # Retriever Settings
    MAX_CHUNKS_LOAD: int = 1000  # Max chunks to load from DB into retriever

    # Chunking Settings
    CHUNK_SIZE: int = 1000
    CHUNK_OVERLAP: int = 200


# Global settings instance
settings = Settings()
