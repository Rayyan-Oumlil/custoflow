"""Application Settings and Configuration"""
import os
from typing import Literal, Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """
    Application Settings
    
    Loads configuration from environment variables and .env file.
    Uses pydantic for validation and type safety.
    """
    
    # Google API Configuration
    google_api_key: str = ""
    google_cloud_project: Optional[str] = None
    google_cloud_location: str = "global"
    
    # Model Configuration
    model_name: str = "gemini-2.5-flash-lite"
    
    # Which AI answers /chat: "gemini" (ADK multi-agent) or "claude" (Claude Agent SDK)
    llm_provider: Literal["gemini", "claude"] = "gemini"
    claude_model: str = "claude-haiku-5-5"
    chat_timeout_seconds: int = 30

    # Shared secret required on every request when set (see api/server.py)
    access_key: str = ""

    # Application Configuration
    app_name: str = "CustoFlow"
    debug: bool = False
    
    # API Configuration (for FastAPI server)
    api_host: str = "0.0.0.0"
    api_port: int = int(os.getenv("PORT", "8000"))  # Railway uses PORT env var
    
    class Config:
        """Pydantic config."""
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False
        extra = "ignore"  # Ignore extra fields in .env file


# Global settings instance
settings = Settings()

# Validate API key is set
if settings.llm_provider == "gemini" and not settings.google_api_key:
    # Warn instead of failing at import, so tests and tooling work offline.
    # Any call to Gemini will still fail until the key is set.
    import warnings
    warnings.warn("GOOGLE_API_KEY is not set: agent calls to Gemini will fail until it is.")

