from sqlalchemy.orm import Session
 
from app.models.user_model import User
 
from app.schemas.user_schema import UserCreate
 
from app.utils.security import hash_password
from app.utils.security import verify_password
 
from app.utils.jwt_handler import create_access_token
 
 
# =========================================================
# CREATE USER
# =========================================================
 
def create_user(
    db: Session,
    user_data: UserCreate
):
 
    existing_user = db.query(User).filter(
        User.email == user_data.email
    ).first()
 
    if existing_user:
        return None
 
    new_user = User(
        full_name=user_data.full_name,
        email=user_data.email,
        mobile=user_data.mobile,
        password_hash=hash_password(user_data.password),
        role=user_data.role,
        status=user_data.status
    )
 
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
 
    return new_user
 
 
# =========================================================
# AUTHENTICATE USER
# =========================================================
 
def authenticate_user(
    db: Session,
    email: str,
    password: str
):
 
    user = db.query(User).filter(
        User.email == email
    ).first()
 
    if not user:
        return None
 
    password_valid = verify_password(
        password,
        user.password_hash
    )
 
    if not password_valid:
        return None
 
    return user
 
 
# =========================================================
# LOGIN USER
# =========================================================
 
def login_user(
    db: Session,
    email: str,
    password: str
):
 
    user = authenticate_user(
        db,
        email,
        password
    )
 
    if not user:
        return None
 
    token_data = {
        "user_id": user.user_id,
        "email": user.email,
        "role": user.role
    }
 
    access_token = create_access_token(
        token_data
    )
 
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }