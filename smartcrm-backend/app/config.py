from pydantic_settings import BaseSettings
from dotenv import load_dotenv
 
# Load .env file
load_dotenv()
 
 
class Settings(BaseSettings):
 
    # =====================================================
    # APPLICATION
    # =====================================================
 
    APP_NAME: str = "SmartCRM"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
 
    # =====================================================
    # SERVER
    # =====================================================
 
    HOST: str = "0.0.0.0"
    PORT: int = 8000
 
    # =====================================================
    # DATABASE
    # =====================================================
 
    DB_HOST: str
    DB_PORT: int
    DB_USER: str
    DB_PASSWORD: str
    DB_NAME: str
 
    # =====================================================
    # JWT
    # =====================================================
 
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
 
    # =====================================================
    # FILE UPLOADS
    # =====================================================
 
    UPLOAD_DIR: str = "app/uploads"
 
    # =====================================================
    # FRONTEND
    # =====================================================
 
    FRONTEND_URL: str = "http://localhost:5173"

    # =====================================================
    # EMAIL CONFIGURATION
    # =====================================================
 
    SMTP_SERVER: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
 
    # =====================================================
    # DATABASE URL
    # =====================================================
 
    @property
    def DATABASE_URL(self) -> str:
        return (
            f"mysql+pymysql://{self.DB_USER}:"
            f"{self.DB_PASSWORD}@"
            f"{self.DB_HOST}:"
            f"{self.DB_PORT}/"
            f"{self.DB_NAME}"
        )
 
    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"  # This ignores any extra fields in .env file
 
 
# =========================================================
# SETTINGS OBJECT
# =========================================================
 
settings = Settings()