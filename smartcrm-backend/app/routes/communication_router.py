from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.lead_model import Lead
from app.models.user_model import User
from app.models.log_communication_model import LogCommunication
from app.utils.auth_dependency import get_current_user

# CHANGED: prefix from "/communications" to "/log-communications"
router = APIRouter(prefix="/log-communications", tags=["Communication Management"])

@router.post("/")
def create_communication(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    lead_id = payload.get("lead_id")
    lead = db.query(Lead).filter(Lead.lead_id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    # Auto-update lead status to NOT_INTERESTED and DEACTIVATE when next_action is NOT_INTERESTED
    if payload.get("next_action") == "NOT_INTERESTED":
        lead.lead_status = "NOT_INTERESTED"
        lead.is_active = False  # Deactivate the lead
        db.commit()
    
    # Get the next call number for this lead
    last_call = db.query(LogCommunication).filter(
        LogCommunication.lead_id == lead_id
    ).order_by(LogCommunication.call_number.desc()).first()
    
    next_call_number = (last_call.call_number + 1) if last_call else 1
    
    communication = LogCommunication(
        lead_id=lead_id,
        call_number=next_call_number,
        communication_type=payload.get("communication_type", "PHONE_CALL"),
        call_log=payload.get("call_log"),
        next_action=payload.get("next_action", "CALL_BACK"),
        next_action_date=payload.get("next_action_date"),
        next_action_time=payload.get("next_action_time"),
    )
    
    db.add(communication)
    db.commit()
    db.refresh(communication)
    
    # Update success message based on action
    if payload.get("next_action") == "NOT_INTERESTED":
        message = f"Call #{next_call_number} logged successfully. Lead marked as Not Interested and deactivated."
    else:
        message = f"Call #{next_call_number} logged successfully"
    
    return {
        "status": "success",
        "message": message,
        "data": communication
    }

@router.get("/lead/{lead_id}")
def get_communications_by_lead(
    lead_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    communications = db.query(LogCommunication).filter(
        LogCommunication.lead_id == lead_id
    ).order_by(LogCommunication.call_number.desc()).all()
    
    return {
        "status": "success", 
        "count": len(communications), 
        "data": communications
    }

@router.get("/{communication_id}")
def get_communication_by_id(
    communication_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    communication = db.query(LogCommunication).filter(
        LogCommunication.call_id == communication_id
    ).first()
    
    if not communication:
        raise HTTPException(status_code=404, detail="Communication not found")
    
    return {"status": "success", "data": communication}

@router.delete("/{communication_id}")
def delete_communication(
    communication_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    communication = db.query(LogCommunication).filter(
        LogCommunication.call_id == communication_id
    ).first()
    
    if not communication:
        raise HTTPException(status_code=404, detail="Communication not found")
    
    db.delete(communication)
    db.commit()
    
    return {"status": "success", "message": "Communication deleted successfully"}