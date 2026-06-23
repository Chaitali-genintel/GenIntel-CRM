from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.lead_model import Lead
from app.models.user_model import User
from app.models.log_communication_model import LogCommunication
from app.utils.auth_dependency import get_current_user

router = APIRouter(prefix="/log-communications", tags=["Log Communication Management"])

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
        lead.is_active = False  # ← ADD THIS LINE - Deactivate the lead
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
    
    # Convert to dict for JSON serialization
    comm_list = []
    for comm in communications:
        comm_list.append({
            "call_id": comm.call_id,
            "lead_id": comm.lead_id,
            "call_number": comm.call_number,
            "communication_type": comm.communication_type,
            "call_log": comm.call_log,
            "next_action": comm.next_action,
            "next_action_date": str(comm.next_action_date) if comm.next_action_date else None,
            "next_action_time": str(comm.next_action_time) if comm.next_action_time else None,
            "created_at": str(comm.created_at) if comm.created_at else None,
            "updated_at": str(comm.updated_at) if comm.updated_at else None,
        })
    
    return {
        "status": "success", 
        "count": len(communications), 
        "data": comm_list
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
    
    comm_dict = {
        "call_id": communication.call_id,
        "lead_id": communication.lead_id,
        "call_number": communication.call_number,
        "communication_type": communication.communication_type,
        "call_log": communication.call_log,
        "next_action": communication.next_action,
        "next_action_date": str(communication.next_action_date) if communication.next_action_date else None,
        "next_action_time": str(communication.next_action_time) if communication.next_action_time else None,
        "created_at": str(communication.created_at) if communication.created_at else None,
        "updated_at": str(communication.updated_at) if communication.updated_at else None,
    }
    
    return {"status": "success", "data": comm_dict}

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