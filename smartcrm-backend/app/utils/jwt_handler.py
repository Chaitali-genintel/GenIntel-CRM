from datetime import datetime
from datetime import timedelta
from jose import jwt
from jose import JWTError
 
from app.config import settings
 
 
# =========================================================
# CREATE ACCESS TOKEN
# =========================================================
 
def create_access_token(data: dict):
 
    to_encode = data.copy()
 
    expire = datetime.utcnow() + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
 
    to_encode.update({
        "exp": expire
    })
 
    encoded_jwt = jwt.encode(
        to_encode,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )
 
    return encoded_jwt
 
 
# =========================================================
# VERIFY ACCESS TOKEN
# =========================================================
 
def verify_access_token(token: str):
 
    try:
 
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM]
        )
 
        return payload
 
    except JWTError:
 
        return None