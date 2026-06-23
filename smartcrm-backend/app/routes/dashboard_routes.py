"""
dashboard_router.py
───────────────────
Thin router — all business logic is in dashboard_service.py.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user_model import User
from app.utils.auth_dependency import get_current_user
from app.services.dashboard_service import get_dashboard_summary


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
)


@router.get("/summary")
def dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Returns a comprehensive dashboard summary.
    All aggregations are performed server-side; the frontend receives
    pre-computed counts so it never has to do math on raw lists.
    """
    data = get_dashboard_summary(db)
    return {"status": "success", "data": data}