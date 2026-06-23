from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException
from fastapi import Query
 
from sqlalchemy.orm import Session
 
from app.database import get_db
 
from app.models.deal_model import Deal
from app.models.lead_model import Lead
from app.models.user_model import User
 
from app.utils.auth_dependency import get_current_user
 
from app.services.activity_log_service import create_activity_log
 
 
router = APIRouter(
    prefix="/deals",
    tags=["Deal Management"]
)
 
 
@router.post("/")
def create_deal(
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
 
    deal = Deal(
        lead_id=payload.get("lead_id"),
        deal_name=payload.get("deal_name"),
        product_id=payload.get("product_id"),
        deal_value=payload.get("deal_value", 0.00),
        probability_percent=payload.get("probability_percent", 0),
        stage=payload.get("stage", "QUALIFICATION"),
        expected_close_date=payload.get("expected_close_date"),
        actual_close_date=payload.get("actual_close_date"),
        deal_status=payload.get("deal_status", "OPEN"),
        lost_reason=payload.get("lost_reason"),
        assigned_to=payload.get("assigned_to"),
        created_by=current_user.user_id
    )
 
    db.add(deal)
 
    if deal.stage == "NEGOTIATION":
        lead.lead_status = "NEGOTIATION"
 
    if deal.deal_status == "WON":
        lead.lead_status = "WON"
 
    if deal.deal_status == "LOST":
        lead.lead_status = "LOST"
 
    db.commit()
    db.refresh(deal)
 
    create_activity_log(
        db=db,
        entity_type="DEAL",
        entity_id=deal.deal_id,
        activity_type="CREATE",
        performed_by=current_user.user_id,
        new_value={
            "deal_name": deal.deal_name,
            "deal_status": deal.deal_status,
            "deal_value": str(deal.deal_value)
        },
        remarks="Deal created"
    )
 
    return {
        "status": "success",
        "message": "Deal created successfully",
        "data": deal
    }
 
 
@router.get("/")
def get_all_deals(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    deal_status: str | None = None,
    stage: str | None = None,
    assigned_to: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    query = db.query(Deal)
 
    if deal_status:
        query = query.filter(
            Deal.deal_status == deal_status
        )
 
    if stage:
        query = query.filter(
            Deal.stage == stage
        )
 
    if assigned_to:
        query = query.filter(
            Deal.assigned_to == assigned_to
        )
 
    total = query.count()
 
    deals = query.order_by(
        Deal.created_at.desc()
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
        "data": deals
    }
 
 
@router.get("/lead/{lead_id}")
def get_deals_by_lead(
    lead_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    deals = db.query(
        Deal
    ).filter(
        Deal.lead_id == lead_id
    ).order_by(
        Deal.created_at.desc()
    ).all()
 
    return {
        "status": "success",
        "count": len(deals),
        "data": deals
    }
 
 
@router.get("/{deal_id}")
def get_deal_by_id(
    deal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    deal = db.query(
        Deal
    ).filter(
        Deal.deal_id == deal_id
    ).first()
 
    if not deal:
        raise HTTPException(
            status_code=404,
            detail="Deal not found"
        )
 
    return {
        "status": "success",
        "data": deal
    }
 
 
@router.put("/{deal_id}")
def update_deal(
    deal_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    deal = db.query(
        Deal
    ).filter(
        Deal.deal_id == deal_id
    ).first()
 
    if not deal:
        raise HTTPException(
            status_code=404,
            detail="Deal not found"
        )
 
    old_data = {
        "deal_name": deal.deal_name,
        "deal_status": deal.deal_status,
        "stage": deal.stage,
        "deal_value": str(deal.deal_value)
    }
 
    for key, value in payload.items():
 
        if hasattr(deal, key):
            setattr(deal, key, value)
 
    lead = db.query(Lead).filter(
        Lead.lead_id == deal.lead_id
    ).first()
 
    if lead:
 
        if payload.get("stage") == "NEGOTIATION":
            lead.lead_status = "NEGOTIATION"
 
        if payload.get("deal_status") == "WON":
            lead.lead_status = "WON"
 
        if payload.get("deal_status") == "LOST":
            lead.lead_status = "LOST"
 
    db.commit()
    db.refresh(deal)
 
    create_activity_log(
        db=db,
        entity_type="DEAL",
        entity_id=deal.deal_id,
        activity_type="UPDATE",
        performed_by=current_user.user_id,
        old_value=old_data,
        new_value=payload,
        remarks="Deal updated"
    )
 
    return {
        "status": "success",
        "message": "Deal updated successfully",
        "data": deal
    }
 
 
@router.delete("/{deal_id}")
def delete_deal(
    deal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    deal = db.query(
        Deal
    ).filter(
        Deal.deal_id == deal_id
    ).first()
 
    if not deal:
        raise HTTPException(
            status_code=404,
            detail="Deal not found"
        )
 
    old_data = {
        "deal_name": deal.deal_name,
        "deal_status": deal.deal_status,
        "deal_value": str(deal.deal_value)
    }
 
    create_activity_log(
        db=db,
        entity_type="DEAL",
        entity_id=deal.deal_id,
        activity_type="DELETE",
        performed_by=current_user.user_id,
        old_value=old_data,
        remarks="Deal deleted"
    )
 
    db.delete(deal)
    db.commit()
 
    return {
        "status": "success",
        "message": "Deal deleted successfully"
    }