from datetime import datetime, timedelta
from typing import Optional
from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi import HTTPException, status
from app.core.config import settings

# pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")  # DEV: hashing disabled

def hash_password(password: str) -> str:
    # DEV MODE: storing plain password, re-enable hashing for production
    # return pwd_context.hash(password)
    return password

def verify_password(plain: str, hashed: str) -> bool:
    # DEV MODE: plain comparison, re-enable bcrypt verify for production
    # return pwd_context.verify(plain, hashed)
    return plain == hashed

def create_access_token(user_id: int) -> str:
    expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode(
        {"sub": str(user_id), "exp": expire, "type": "access"},
        settings.JWT_SECRET, settings.JWT_ALGORITHM
    )

def create_refresh_token(user_id: int) -> str:
    expire = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    return jwt.encode(
        {"sub": str(user_id), "exp": expire, "type": "refresh"},
        settings.JWT_SECRET, settings.JWT_ALGORITHM
    )

def decode_token(token: str, token_type: str = "access") -> int:
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        if payload.get("type") != token_type:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token type")
        return int(payload["sub"])
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

def decode_refresh_token(token: str) -> int:
    return decode_token(token, token_type="refresh")
