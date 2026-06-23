from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException
from fastapi import Query
 
from sqlalchemy.orm import Session
from sqlalchemy import or_
 
from app.database import get_db
 
from app.models.user_model import User
 
from app.schemas.user_schema import UserUpdate
 
from app.utils.auth_dependency import get_current_user
from app.utils.auth_dependency import require_admin
 
from app.services.activity_log_service import create_activity_log
 
 
router = APIRouter(
    prefix="/users",
    tags=["User Management"]
)
 
 
@router.get("/")
def get_all_users(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    search: str | None = None,
    role: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
 
    query = db.query(User)
 
    if search:
        search_text = f"%{search}%"
        query = query.filter(
            or_(
                User.full_name.like(search_text),
                User.email.like(search_text),
                User.mobile.like(search_text)
            )
        )
 
    if role:
        query = query.filter(User.role == role)
 
    if status:
        query = query.filter(User.status == status)
 
    total = query.count()
 
    users = query.order_by(
        User.created_at.desc()
    ).offset(
        (page - 1) * limit
    ).limit(
        limit
    ).all()
 
    return {
        "status": "success",
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit
        },
        "data": users
    }
 
 
@router.get("/me")
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
 
    return {
        "status": "success",
        "data": current_user
    }
 
 
@router.get("/{user_id}")
def get_user_by_id(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
 
    user = db.query(User).filter(
        User.user_id == user_id
    ).first()
 
    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )
 
    return {
        "status": "success",
        "data": user
    }
 
 
@router.put("/{user_id}")
def update_user(
    user_id: int,
    user_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
 
    user = db.query(User).filter(
        User.user_id == user_id
    ).first()
 
    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )
 
    old_data = {
        "full_name": user.full_name,
        "role": user.role,
        "status": user.status
    }
 
    update_data = user_data.dict(
        exclude_unset=True
    )
 
    for key, value in update_data.items():
        setattr(user, key, value)
 
    db.commit()
    db.refresh(user)
 
    create_activity_log(
        db=db,
        entity_type="USER",
        entity_id=user.user_id,
        activity_type="UPDATE",
        performed_by=current_user.user_id,
        old_value=old_data,
        new_value=update_data,
        remarks="User updated"
    )
 
    return {
        "status": "success",
        "message": "User updated successfully",
        "data": user
    }
 
 
@router.delete("/{user_id}")
def deactivate_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
 
    user = db.query(User).filter(
        User.user_id == user_id
    ).first()
 
    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )
 
    if user.user_id == current_user.user_id:
        raise HTTPException(
            status_code=400,
            detail="You cannot deactivate your own account"
        )
 
    old_data = {
        "status": user.status
    }
 
    user.status = "INACTIVE"
 
    db.commit()
    db.refresh(user)
 
    create_activity_log(
        db=db,
        entity_type="USER",
        entity_id=user.user_id,
        activity_type="UPDATE",
        performed_by=current_user.user_id,
        old_value=old_data,
        new_value={
            "status": "INACTIVE"
        },
        remarks="User deactivated"
    )
 
    return {
        "status": "success",
        "message": "User deactivated successfully"
    }