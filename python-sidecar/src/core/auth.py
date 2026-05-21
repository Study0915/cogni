"""
Authentication middleware for API key validation
"""

from fastapi import HTTPException, Security, Depends
from fastapi.security import APIKeyHeader
import os
from typing import Optional

# API Key header name
API_KEY_HEADER = "X-API-Key"

# Get API key from environment
def get_api_key() -> Optional[str]:
    """Get the configured API key from environment"""
    return os.getenv("COGNI_API_KEY")

# API Key security scheme
api_key_header = APIKeyHeader(name=API_KEY_HEADER, auto_error=False)

async def verify_api_key(
    api_key_header: Optional[str] = Security(api_key_header),
) -> bool:
    """
    Verify API key if configured
    
    Returns:
        True if API key is valid or not configured
        
    Raises:
        HTTPException: If API key is invalid
    """
    configured_key = get_api_key()
    
    # If no API key is configured, allow all requests
    if not configured_key:
        return True
    
    # If API key is configured but not provided
    if not api_key_header:
        raise HTTPException(
            status_code=401,
            detail="API key required. Please provide X-API-Key header."
        )
    
    # Verify the API key
    if api_key_header != configured_key:
        raise HTTPException(
            status_code=403,
            detail="Invalid API key"
        )
    
    return True

async def optional_verify_api_key(
    api_key_header: Optional[str] = Security(api_key_header),
) -> bool:
    """
    Optional API key verification for public endpoints
    
    Returns:
        True always (for public endpoints)
    """
    return True
