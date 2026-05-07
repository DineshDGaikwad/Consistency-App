from pydantic_settings import BaseSettings
from typing import List, Union
import json

class Settings(BaseSettings):
    DATABASE_URL: str
    MONGODB_URI: str
    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30       # was 15 — too short, caused excessive refreshes
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    REDIS_URL: str = "redis://localhost:6379/0"
    RATE_LIMIT_PER_MINUTE: int = 60
    RATE_LIMIT_AUTH_PER_MINUTE: int = 10
    CELERY_BROKER_URL: str = "redis://localhost:6379/1"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/2"
    # In production set CORS_ORIGINS to your exact domains, e.g.:
    # CORS_ORIGINS='["https://yourdomain.com"]'
    # Leaving as "*" for local development only.
    CORS_ORIGINS: Union[List[str], str] = "*"
    ENVIRONMENT: str = "development"

    class Config:
        env_file = ".env"

    @property
    def cors_origins_list(self) -> List[str]:
        if isinstance(self.CORS_ORIGINS, str):
            if self.CORS_ORIGINS == "*":
                return ["*"]
            try:
                return json.loads(self.CORS_ORIGINS)
            except Exception:
                return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]
        return self.CORS_ORIGINS

settings = Settings()
