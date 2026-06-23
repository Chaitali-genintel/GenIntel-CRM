from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException
from fastapi import Query
 
from sqlalchemy.orm import Session
 
from app.database import get_db
 
from app.models.demo_model import DemoSchedule
from app.models.lead_model import Lead
from app.models.user_model import User
 
from app.utils.auth_dependency import get_current_user
 
from app.services.activity_log_service import create_activity_log
 
 
router = APIRouter(
    prefix="/demos",
    tags=["Demo Management"]
)
 
 
@router.post("/")
def create_demo(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    lead = db.query(Lead).filter(
        Lead.lead_id == payload.get("lead_id")
    ).first()
 
    if not lead:
        raise HTTPException(
            status_code=404,
            detail="Lead not found"
        )
 
    demo = DemoSchedule(
        lead_id=payload.get("lead_id"),
        demo_title=payload.get("demo_title"),
        demo_product_id=payload.get("demo_product_id"),
        demo_date=payload.get("demo_date"),
        demo_start_time=payload.get("demo_start_time"),
        demo_end_time=payload.get("demo_end_time"),
        demo_mode=payload.get("demo_mode"),
        meeting_link=payload.get("meeting_link"),
        location=payload.get("location"),
        demo_status=payload.get("demo_status"),
        demo_given_by=payload.get("demo_given_by"),
        demo_feedback=payload.get("demo_feedback"),
        next_step=payload.get("next_step"),
        created_by=current_user.user_id
    )
 
    db.add(demo)
 
    lead.lead_status = "DEMO_SCHEDULED"
 
    db.commit()
    db.refresh(demo)
 
    create_activity_log(
        db=db,
        entity_type="DEMO",
        entity_id=demo.demo_id,
        activity_type="CREATE",
        performed_by=current_user.user_id,
        new_value={
            "lead_id": demo.lead_id,
            "demo_date": demo.demo_date,
            "demo_status": demo.demo_status
        },
        remarks="Demo scheduled"
    )
 
    return {
        "status": "success",
        "message": "Demo scheduled successfully",
        "data": demo
    }
 
 
@router.get("/")
def get_all_demos(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    demo_status: str | None = None,
    demo_mode: str | None = None,
    demo_given_by: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    query = db.query(DemoSchedule)
 
    if demo_status:
        query = query.filter(
            DemoSchedule.demo_status == demo_status
        )
 
    if demo_mode:
        query = query.filter(
            DemoSchedule.demo_mode == demo_mode
        )
 
    if demo_given_by:
        query = query.filter(
            DemoSchedule.demo_given_by == demo_given_by
        )
 
    total = query.count()
 
    demos = query.order_by(
        DemoSchedule.demo_date.desc()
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
        "data": demos
    }
 
 
@router.get("/lead/{lead_id}")
def get_demos_by_lead(
    lead_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    demos = db.query(
        DemoSchedule
    ).filter(
        DemoSchedule.lead_id == lead_id
    ).order_by(
        DemoSchedule.demo_date.desc()
    ).all()
 
    return {
        "status": "success",
        "count": len(demos),
        "data": demos
    }
 
 
@router.get("/{demo_id}")
def get_demo_by_id(
    demo_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    demo = db.query(
        DemoSchedule
    ).filter(
        DemoSchedule.demo_id == demo_id
    ).first()
 
    if not demo:
        raise HTTPException(
            status_code=404,
            detail="Demo not found"
        )
 
    return {
        "status": "success",
        "data": demo
    }
 
 
@router.put("/{demo_id}")
def update_demo(
    demo_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    demo = db.query(
        DemoSchedule
    ).filter(
        DemoSchedule.demo_id == demo_id
    ).first()
 
    if not demo:
        raise HTTPException(
            status_code=404,
            detail="Demo not found"
        )
 
    old_data = {
        "demo_date": demo.demo_date,
        "demo_status": demo.demo_status,
        "demo_mode": demo.demo_mode
    }
 
    for key, value in payload.items():
        if hasattr(demo, key):
            setattr(demo, key, value)
 
    db.commit()
    db.refresh(demo)
 
    create_activity_log(
        db=db,
        entity_type="DEMO",
        entity_id=demo.demo_id,
        activity_type="UPDATE",
        performed_by=current_user.user_id,
        old_value=old_data,
        new_value=payload,
        remarks="Demo updated"
    )
 
    return {
        "status": "success",
        "message": "Demo updated successfully",
        "data": demo
    }
 
 
@router.delete("/{demo_id}")
def delete_demo(
    demo_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    demo = db.query(
        DemoSchedule
    ).filter(
        DemoSchedule.demo_id == demo_id
    ).first()
 
    if not demo:
        raise HTTPException(
            status_code=404,
            detail="Demo not found"
        )
 
    old_data = {
        "lead_id": demo.lead_id,
        "demo_date": demo.demo_date,
        "demo_status": demo.demo_status
    }
 
    create_activity_log(
        db=db,
        entity_type="DEMO",
        entity_id=demo.demo_id,
        activity_type="DELETE",
        performed_by=current_user.user_id,
        old_value=old_data,
        remarks="Demo deleted"
    )
 
    db.delete(demo)
    db.commit()
 
    return {
        "status": "success",
        "message": "Demo deleted successfully"
    }