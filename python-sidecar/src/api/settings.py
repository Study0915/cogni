"""
Settings API endpoints for configuration persistence
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import json
from pathlib import Path

router = APIRouter()

# Settings file path
SETTINGS_FILE = Path(__file__).parent.parent.parent / "settings.json"


class Settings(BaseModel):
    """Settings model"""
    llm_provider: str = "deepseek"
    llm_model: str = "deepseek-chat"
    api_key: str = ""
    theme: str = "dark"
    language: str = "en"
    embedding_provider: str = "local"  # "local" or "openai"
    embedding_model: str = "all-MiniLM-L6-v2"
    chunk_size: int = 1000
    chunk_overlap: int = 200
    max_entities_per_doc: int = 20
    max_relations_per_doc: int = 30


def load_settings() -> Settings:
    """Load settings from file"""
    try:
        if SETTINGS_FILE.exists():
            with open(SETTINGS_FILE, 'r', encoding='utf-8') as f:
                data = json.load(f)
                return Settings(**data)
    except Exception as e:
        print(f"Error loading settings: {e}")
    
    # Return default settings
    return Settings()


def save_settings(settings: Settings) -> bool:
    """Save settings to file"""
    try:
        # Create directory if it doesn't exist
        SETTINGS_FILE.parent.mkdir(parents=True, exist_ok=True)
        
        with open(SETTINGS_FILE, 'w', encoding='utf-8') as f:
            json.dump(settings.model_dump(), f, indent=2, ensure_ascii=False)
        return True
    except Exception as e:
        print(f"Error saving settings: {e}")
        return False


@router.get("/settings")
async def get_settings():
    """Get current settings"""
    settings = load_settings()
    return settings.model_dump()


@router.post("/settings")
async def update_settings(new_settings: Settings):
    """Update settings"""
    try:
        # Load current settings
        current_settings = load_settings()
        
        # Update with new values
        updated_data = current_settings.model_dump()
        for key, value in new_settings.model_dump(exclude_unset=True).items():
            updated_data[key] = value
        
        # Create updated settings
        updated_settings = Settings(**updated_data)
        
        # Save to file
        if save_settings(updated_settings):
            try:
                from .chat import reset_llm_client
                reset_llm_client()
            except Exception as e:
                print(f"Could not reset LLM client: {e}")
            try:
                from .ingest import reset_entity_extractor
                reset_entity_extractor()
            except Exception as e:
                print(f"Could not reset entity extractor: {e}")
            return {"status": "success", "message": "Settings updated successfully"}
        else:
            raise HTTPException(status_code=500, detail="Failed to save settings")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/settings/reset")
async def reset_settings():
    """Reset settings to defaults"""
    try:
        default_settings = Settings()
        if save_settings(default_settings):
            try:
                from .chat import reset_llm_client
                reset_llm_client()
            except Exception as e:
                print(f"Could not reset LLM client: {e}")
            try:
                from .ingest import reset_entity_extractor
                reset_entity_extractor()
            except Exception as e:
                print(f"Could not reset entity extractor: {e}")
            return {"status": "success", "message": "Settings reset to defaults"}
        else:
            raise HTTPException(status_code=500, detail="Failed to reset settings")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/settings/export")
async def export_settings():
    """Export settings as JSON"""
    settings = load_settings()
    return {
        "settings": settings.model_dump(),
        "file_path": str(SETTINGS_FILE)
    }
