from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import random
import string

from app.database import get_db

from app.schemas.user_schema import UserCreate
from app.schemas.user_schema import LoginRequest
from app.schemas.user_schema import ForgotPasswordRequest, VerifyOTPRequest, ResetPasswordRequest

from app.services.auth_service import create_user
from app.services.auth_service import login_user
from app.services.email_service import send_otp_email
from app.models.user_model import User
from passlib.context import CryptContext

# Create password context directly in this file to ensure consistency
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(password: str) -> str:
    """Hash a password using bcrypt"""
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain password against a hashed password"""
    return pwd_context.verify(plain_password, hashed_password)


# =========================================================
# ROUTER
# =========================================================

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

# =========================================================
# OTP STORAGE (Temporary - use Redis in production)
# =========================================================

otp_storage = {}

def generate_otp():
    return ''.join(random.choices(string.digits, k=6))

# =========================================================
# REGISTER USER
# =========================================================

@router.post("/register")
def register_user(
    user_data: UserCreate,
    db: Session = Depends(get_db)
):

    user = create_user(
        db=db,
        user_data=user_data
    )

    if not user:
        raise HTTPException(
            status_code=400,
            detail="User already exists with this email"
        )

    return {
        "status": "success",
        "message": "User registered successfully",
        "data": {
            "user_id": user.user_id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role
        }
    }

# =========================================================
# LOGIN
# =========================================================

@router.post("/login")
def login(
    login_data: LoginRequest,
    db: Session = Depends(get_db)
):

    result = login_user(
        db=db,
        email=login_data.email,
        password=login_data.password
    )

    if not result:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    return {
        "status": "success",
        "message": "Login successful",
        "data": result
    }

# =========================================================
# FORGOT PASSWORD - Send OTP
# =========================================================

@router.post("/forgot-password")
def forgot_password(
    request: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == request.email).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="Email not found")
    
    # Generate OTP
    otp = generate_otp()
    
    # Store OTP with expiration (5 minutes)
    otp_storage[request.email] = {
        "otp": otp,
        "expires_at": datetime.utcnow() + timedelta(minutes=5)
    }
    
    # Send OTP via email (prints to console for testing)
    background_tasks.add_task(send_otp_email, user.email, user.full_name, otp)
    
    return {
        "status": "success",
        "message": "OTP sent to your email address"
    }

# =========================================================
# VERIFY OTP
# =========================================================

@router.post("/verify-otp")
def verify_otp(
    request: VerifyOTPRequest,
    db: Session = Depends(get_db)
):
    stored_data = otp_storage.get(request.email)
    
    if not stored_data:
        raise HTTPException(status_code=400, detail="No OTP request found")
    
    if datetime.utcnow() > stored_data["expires_at"]:
        del otp_storage[request.email]
        raise HTTPException(status_code=400, detail="OTP has expired")
    
    if stored_data["otp"] != request.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP")
    
    # Generate temporary reset token
    reset_token = ''.join(random.choices(string.ascii_letters + string.digits, k=32))
    otp_storage[request.email]["reset_token"] = reset_token
    otp_storage[request.email]["verified"] = True
    
    return {
        "status": "success",
        "reset_token": reset_token
    }

# =========================================================
# RESET PASSWORD
# =========================================================

@router.post("/reset-password")
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    stored_data = otp_storage.get(request.email)
    
    if not stored_data or not stored_data.get("verified"):
        raise HTTPException(status_code=400, detail="OTP not verified")
    
    if stored_data.get("reset_token") != request.reset_token:
        raise HTTPException(status_code=400, detail="Invalid reset token")
    
    user = db.query(User).filter(User.email == request.email).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Hash the new password
    new_hashed_password = hash_password(request.new_password)
    user.password_hash = new_hashed_password
    db.commit()
    db.refresh(user)
    
    # Verify the password was hashed correctly
    if verify_password(request.new_password, user.password_hash):
        print(f"✅ Password reset successful for {request.email}")
    else:
        print(f"❌ CRITICAL: Password verification failed for {request.email}")
        raise HTTPException(status_code=500, detail="Password reset failed")
    
    # Clean up OTP data
    if request.email in otp_storage:
        del otp_storage[request.email]
    
    return {
        "status": "success",
        "message": "Password reset successfully"
    }