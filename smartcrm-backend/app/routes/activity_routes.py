from fastapi import APIRouter
from fastapi import Depends
from fastapi import Query
 
from sqlalchemy.orm import Session
 
from app.database import get_db
 
from app.models.activity_log_model import ActivityLog
from app.models.user_model import User
 
from app.utils.auth_dependency import get_current_user
 
 
# =========================================================
# ROUTER
# =========================================================
 
router = APIRouter(
    prefix="/activities",
    tags=["Activity Logs"]
)
 
# =========================================================
# GET ALL ACTIVITIES
# =========================================================
 
@router.get("/")
def get_all_activities(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
 
    entity_type: str | None = None,
    entity_id: int | None = None,
    activity_type: str | None = None,
 
    db: Session = Depends(get_db),
 
    current_user: User = Depends(get_current_user)
):
 
    query = db.query(ActivityLog)
 
    # -----------------------------------------------------
    # FILTERS
    # -----------------------------------------------------
 
    if entity_type:
 
        query = query.filter(
            ActivityLog.entity_type == entity_type
        )
 
    if entity_id:
 
        query = query.filter(
            ActivityLog.entity_id == entity_id
        )
 
    if activity_type:
 
        query = query.filter(
            ActivityLog.activity_type == activity_type
        )
 
    # -----------------------------------------------------
    # TOTAL COUNT
    # -----------------------------------------------------
 
    total = query.count()
 
    # -----------------------------------------------------
    # PAGINATION
    # -----------------------------------------------------
 
    activities = query.order_by(
        ActivityLog.performed_at.desc()
    ).offset(
        (page - 1) * limit
    ).limit(
        limit
    ).all()
 
    # -----------------------------------------------------
    # RESPONSE
    # -----------------------------------------------------
 
    return {
        "status": "success",
 
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit
        },
 
        "data": activities
    }
 
# =========================================================
# GET ENTITY ACTIVITIES
# =========================================================
 
@router.get("/entity/{entity_type}/{entity_id}")
def get_entity_activities(
    entity_type: str,
    entity_id: int,
 
    db: Session = Depends(get_db),
 
    current_user: User = Depends(get_current_user)
):
 
    activities = db.query(
        ActivityLog
    ).filter(
        ActivityLog.entity_type == entity_type,
        ActivityLog.entity_id == entity_id
    ).order_by(
        ActivityLog.performed_at.desc()
    ).all()
 
    return {
        "status": "success",
        "count": len(activities),
        "data": activities
    }