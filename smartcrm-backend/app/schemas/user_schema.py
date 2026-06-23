from typing import Optional
 
from pydantic import BaseModel
from pydantic import EmailStr
 
 
class UserBase(BaseModel):
    full_name: str
    email: EmailStr
    mobile: Optional[str] = None
    role: str = "SALES_EXECUTIVE"
    status: str = "ACTIVE"
 
 
class UserCreate(UserBase):
    password: str
 
 
class UserRegister(UserCreate):
    pass
 
 
class LoginRequest(BaseModel):
    email: EmailStr
    password: str
 
 
class UserLogin(LoginRequest):
    pass
 
 
class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    mobile: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
 
 
class UserResponse(UserBase):
    user_id: int
 
    class Config:
        from_attributes = True
 
 
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
 
 
class ChangePasswordSchema(BaseModel):
    old_password: str
    new_password: str

# Add these classes at the end of your user_schema.py file

class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class VerifyOTPRequest(BaseModel):
    email: EmailStr
    otp: str


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    reset_token: str
    new_password: str 