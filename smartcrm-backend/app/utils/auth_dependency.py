from fastapi import Depends
from fastapi import HTTPException
 
from fastapi.security import HTTPBearer
from fastapi.security import HTTPAuthorizationCredentials
 
from sqlalchemy.orm import Session
 
from app.database import get_db
 
from app.models.user_model import User
 
from app.utils.jwt_handler import verify_access_token
 
 
# =========================================================
# JWT SECURITY
# =========================================================
 
security = HTTPBearer()
 
 
# =========================================================
# GET CURRENT USER
# =========================================================
 
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
 
    token = credentials.credentials
 
    payload = verify_access_token(token)
 
    if not payload:
 
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )
 
    user_id = payload.get("user_id")
 
    if not user_id:
 
        raise HTTPException(
            status_code=401,
            detail="Invalid token payload"
        )
 
    user = db.query(User).filter(
        User.user_id == user_id
    ).first()
 
    if not user:
 
        raise HTTPException(
            status_code=401,
            detail="User not found"
        )
 
    if user.status != "ACTIVE":
 
        raise HTTPException(
            status_code=403,
            detail="User account is inactive"
        )
 
    return user
 
 
# =========================================================
# REQUIRE ADMIN
# =========================================================
 
def require_admin(
    current_user: User = Depends(get_current_user)
):
 
    if current_user.role != "ADMIN":
 
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )
 
    return current_user