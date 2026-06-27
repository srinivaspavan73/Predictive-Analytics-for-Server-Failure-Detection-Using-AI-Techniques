import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Predictive Server Failure Analytics"
    API_V1_STR: str = "/api"
    
    # Database Settings
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "postgresql://postgres:postgres@localhost:5432/server_metrics"
    )
    # Redis Settings
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    
    # Alert Thresholds (Fallback default configuration)
    DEFAULT_CPU_LIMIT: float = 80.0
    DEFAULT_RAM_LIMIT: float = 85.0
    DEFAULT_TEMP_LIMIT: float = 80.0
    DEFAULT_LATENCY_LIMIT: float = 300.0
    DEFAULT_ERRORS_LIMIT: int = 5

    class Config:
        case_sensitive = True

settings = Settings()
