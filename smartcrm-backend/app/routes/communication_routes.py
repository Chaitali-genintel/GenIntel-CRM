from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException
 
from sqlalchemy.orm import Session
 
from app.database import get_db
 
from app.models.communication_model import LeadCommunication
from app.models.lead_model import Lead
from app.models.user_model import User
 
from app.utils.auth_dependency import get_current_user
 
from app.services.activity_log_service import create_activity_log
 
 
router = APIRouter(
    prefix="/communications",
    tags=["Lead Communications"]
)
 
 
@router.post("/")
def create_communication(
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
 
    communication = LeadCommunication(
        lead_id=payload.get("lead_id"),
        communication_type=payload.get("communication_type"),
        communication_date=payload.get("communication_date"),
        notes=payload.get("notes"),
        outcome=payload.get("outcome"),
        next_action=payload.get("next_action"),
        next_followup_date=payload.get("next_followup_date"),
        created_by=current_user.user_id
    )
 
    db.add(communication)
 
    if payload.get("next_followup_date"):
        lead.next_followup_date = payload.get("next_followup_date")
 
    db.commit()
    db.refresh(communication)
 
    create_activity_log(
        db=db,
        entity_type="COMMUNICATION",
        entity_id=communication.communication_id,
        activity_type="CREATE",
        performed_by=current_user.user_id,
        new_value={
            "lead_id": communication.lead_id,
            "communication_type": communication.communication_type,
            "outcome": communication.outcome
        },
        remarks="Lead communication added"
    )
 
    return {
        "status": "success",
        "message": "Communication added successfully",
        "data": communication
    }
 
 
@router.get("/lead/{lead_id}")
def get_communications_by_lead(
    lead_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    communications = db.query(
        LeadCommunication
    ).filter(
        LeadCommunication.lead_id == lead_id
    ).order_by(
        LeadCommunication.communication_date.desc()
    ).all()
 
    return {
        "status": "success",
        "count": len(communications),
        "data": communications
    }
 
 
@router.delete("/{communication_id}")
def delete_communication(
    communication_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    communication = db.query(
        LeadCommunication
    ).filter(
        LeadCommunication.communication_id == communication_id
    ).first()
 
    if not communication:
        raise HTTPException(
            status_code=404,
            detail="Communication not found"
        )
 
    old_data = {
        "lead_id": communication.lead_id,
        "communication_type": communication.communication_type,
        "outcome": communication.outcome
    }
 
    create_activity_log(
        db=db,
        entity_type="COMMUNICATION",
        entity_id=communication.communication_id,
        activity_type="DELETE",
        performed_by=current_user.user_id,
        old_value=old_data,
        remarks="Lead communication deleted"
    )
 
    db.delete(communication)
    db.commit()
 
    return {
        "status": "success",
        "message": "Communication deleted successfully"
    }