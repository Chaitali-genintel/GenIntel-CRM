from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException
from fastapi import Query
 
from sqlalchemy.orm import Session
from sqlalchemy import or_
 
from app.database import get_db
 
from app.models.lead_model import Lead
from app.models.user_model import User
 
from app.schemas.lead_schema import LeadCreate
from app.schemas.lead_schema import LeadUpdate
 
from app.utils.auth_dependency import get_current_user
 
from app.services.activity_log_service import create_activity_log
 
 
# =========================================================
# ROUTER
# =========================================================
 
router = APIRouter(
    prefix="/leads",
    tags=["Leads"]
)
 
# =========================================================
# CREATE LEAD
# =========================================================
 
@router.post("/")
def create_lead(
    lead_data: LeadCreate,
 
    db: Session = Depends(get_db),
 
    current_user: User = Depends(get_current_user)
):
 
    data = lead_data.dict()
 
    data["created_by"] = current_user.user_id
 
    if not data.get("assigned_to"):
 
        data["assigned_to"] = current_user.user_id
    
    # Ensure is_active is set to True by default if not provided
    if "is_active" not in data:
        data["is_active"] = True
 
    new_lead = Lead(**data)
 
    db.add(new_lead)
 
    db.commit()
 
    db.refresh(new_lead)
 
    # -----------------------------------------------------
    # ACTIVITY LOG
    # -----------------------------------------------------
 
    create_activity_log(
        db=db,
 
        entity_type="LEAD",
 
        entity_id=new_lead.lead_id,
 
        activity_type="CREATE",
 
        performed_by=current_user.user_id,
 
        new_value={
            "company_name": new_lead.company_name,
            "lead_status": new_lead.lead_status,
            "lead_priority": new_lead.lead_priority
        },
 
        remarks="Lead created"
    )
 
    return {
        "status": "success",
        "message": "Lead created successfully",
        "data": new_lead
    }
 
# =========================================================
# GET ALL LEADS
# =========================================================
 
@router.get("/")
def get_all_leads(
 
    page: int = Query(1, ge=1),
 
    limit: int = Query(10, ge=1, le=100),
 
    search: str | None = None,
 
    lead_status: str | None = None,
 
    lead_priority: str | None = None,
 
    source_id: int | None = None,
 
    product_id: int | None = None,
 
    assigned_to: int | None = None,
 
    city: str | None = None,
 
    state: str | None = None,
    
    include_inactive: bool = Query(False, description="Include inactive leads in results"),
 
    db: Session = Depends(get_db),
 
    current_user: User = Depends(get_current_user)
):
 
    query = db.query(Lead)
    
    # Only show active leads by default (filter out inactive leads)
    if not include_inactive:
        query = query.filter(Lead.is_active == True)
 
    # -----------------------------------------------------
    # SEARCH
    # -----------------------------------------------------
 
    if search:
 
        search_text = f"%{search}%"
 
        query = query.filter(
 
            or_(
 
                Lead.company_name.like(search_text),
 
                Lead.contact_person.like(search_text),
 
                Lead.mobile.like(search_text),
 
                Lead.email.like(search_text),
 
                Lead.city.like(search_text),
 
                Lead.state.like(search_text)
            )
        )
 
    # -----------------------------------------------------
    # FILTERS
    # -----------------------------------------------------
 
    if lead_status:
 
        query = query.filter(
            Lead.lead_status == lead_status
        )
 
    if lead_priority:
 
        query = query.filter(
            Lead.lead_priority == lead_priority
        )
 
    if source_id:
 
        query = query.filter(
            Lead.source_id == source_id
        )
 
    if product_id:
 
        query = query.filter(
            Lead.product_id == product_id
        )
 
    if assigned_to:
 
        query = query.filter(
            Lead.assigned_to == assigned_to
        )
 
    if city:
 
        query = query.filter(
            Lead.city.like(f"%{city}%")
        )
 
    if state:
 
        query = query.filter(
            Lead.state.like(f"%{state}%")
        )
 
    # -----------------------------------------------------
    # TOTAL COUNT
    # -----------------------------------------------------
 
    total = query.count()
 
    # -----------------------------------------------------
    # PAGINATION
    # -----------------------------------------------------
 
    leads = query.order_by(
 
        Lead.created_at.desc()
 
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
 
        "data": leads
    }
 
# =========================================================
# LEAD KANBAN API
# =========================================================
 
@router.get("/kanban")
def get_lead_kanban(
 
    include_inactive: bool = Query(False, description="Include inactive leads in kanban view"),
 
    db: Session = Depends(get_db),
 
    current_user: User = Depends(get_current_user)
):
 
    statuses = [
 
        "NEW",
 
        "CONTACTED",
 
        "QUALIFIED",
 
        "DEMO_SCHEDULED",
 
        "DEMO_DONE",
 
        "PROPOSAL_SENT",
 
        "NEGOTIATION",
 
        "WON",
 
        "LOST",
 
        "NOT_INTERESTED",
 
        "FUTURE_FOLLOW_UP",
 
        "DISQUALIFIED"
    ]
 
    result = {}
 
    for status in statuses:
 
        query = db.query(Lead).filter(
            Lead.lead_status == status
        )
        
        if not include_inactive:
            query = query.filter(Lead.is_active == True)
 
        leads = query.order_by(
            Lead.updated_at.desc()
        ).all()
 
        result[status] = leads
 
    return {
        "status": "success",
        "data": result
    }
 
# =========================================================
# GET LEAD BY ID
# =========================================================
 
@router.get("/{lead_id}")
def get_lead_by_id(
 
    lead_id: int,
 
    db: Session = Depends(get_db),
 
    current_user: User = Depends(get_current_user)
):
 
    lead = db.query(Lead).filter(
        Lead.lead_id == lead_id
    ).first()
 
    if not lead:
 
        raise HTTPException(
            status_code=404,
            detail="Lead not found"
        )
 
    return {
        "status": "success",
        "data": lead
    }
 
# =========================================================
# UPDATE LEAD
# =========================================================
 
@router.put("/{lead_id}")
def update_lead(
 
    lead_id: int,
 
    lead_data: LeadUpdate,
 
    db: Session = Depends(get_db),
 
    current_user: User = Depends(get_current_user)
):
 
    lead = db.query(Lead).filter(
        Lead.lead_id == lead_id
    ).first()
 
    if not lead:
 
        raise HTTPException(
            status_code=404,
            detail="Lead not found"
        )
 
    old_data = {
 
        "company_name": lead.company_name,
 
        "lead_status": lead.lead_status,
 
        "lead_priority": lead.lead_priority,
 
        "assigned_to": lead.assigned_to,
        
        "is_active": lead.is_active
    }
 
    update_data = lead_data.dict(
        exclude_unset=True
    )
 
    # ── AUTO-DEACTIVATE LOGIC ─────────────────────────────────────────────────
    # If status is being updated to DISQUALIFIED or NOT_INTERESTED, force is_active = False
    if "lead_status" in update_data:
        if update_data["lead_status"] in ["DISQUALIFIED", "NOT_INTERESTED"]:
            update_data["is_active"] = False
 
    for key, value in update_data.items():
 
        setattr(lead, key, value)
 
    db.commit()
 
    db.refresh(lead)
 
    # -----------------------------------------------------
    # ACTIVITY LOG
    # -----------------------------------------------------
 
    create_activity_log(
 
        db=db,
 
        entity_type="LEAD",
 
        entity_id=lead.lead_id,
 
        activity_type="UPDATE",
 
        performed_by=current_user.user_id,
 
        old_value=old_data,
 
        new_value=update_data,
 
        remarks="Lead updated"
    )
 
    return {
 
        "status": "success",
 
        "message": "Lead updated successfully",
 
        "data": lead
    }
 
# =========================================================
# DELETE LEAD
# =========================================================
 
@router.delete("/{lead_id}")
def delete_lead(
 
    lead_id: int,
 
    db: Session = Depends(get_db),
 
    current_user: User = Depends(get_current_user)
):
 
    lead = db.query(Lead).filter(
        Lead.lead_id == lead_id
    ).first()
 
    if not lead:
 
        raise HTTPException(
            status_code=404,
            detail="Lead not found"
        )
 
    old_data = {
 
        "company_name": lead.company_name,
 
        "lead_status": lead.lead_status
    }
 
    # -----------------------------------------------------
    # ACTIVITY LOG
    # -----------------------------------------------------
 
    create_activity_log(
 
        db=db,
 
        entity_type="LEAD",
 
        entity_id=lead.lead_id,
 
        activity_type="DELETE",
 
        performed_by=current_user.user_id,
 
        old_value=old_data,
 
        remarks="Lead deleted"
    )
 
    db.delete(lead)
 
    db.commit()
 
    return {
        "status": "success",
        "message": "Lead deleted successfully"
    }