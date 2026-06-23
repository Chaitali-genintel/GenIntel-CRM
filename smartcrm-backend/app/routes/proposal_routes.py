from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException
from fastapi import Query
 
from sqlalchemy.orm import Session
 
from app.database import get_db
 
from app.models.proposal_model import Proposal
from app.models.lead_model import Lead
from app.models.user_model import User
 
from app.utils.auth_dependency import get_current_user
 
from app.services.activity_log_service import create_activity_log
 
 
router = APIRouter(
    prefix="/proposals",
    tags=["Proposal Management"]
)
 
 
@router.post("/")
def create_proposal(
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
 
    proposal = Proposal(
        lead_id=payload.get("lead_id"),
        product_id=payload.get("product_id"),
        proposal_number=payload.get("proposal_number"),
        proposal_title=payload.get("proposal_title"),
        proposal_amount=payload.get("proposal_amount", 0.00),
        discount_amount=payload.get("discount_amount", 0.00),
        tax_amount=payload.get("tax_amount", 0.00),
        final_amount=payload.get("final_amount", 0.00),
        currency=payload.get("currency", "INR"),
        proposal_status=payload.get("proposal_status", "DRAFT"),
        valid_from=payload.get("valid_from"),
        valid_till=payload.get("valid_till"),
        proposal_file_path=payload.get("proposal_file_path"),
        remarks=payload.get("remarks"),
        sent_at=payload.get("sent_at"),
        accepted_at=payload.get("accepted_at"),
        rejected_at=payload.get("rejected_at"),
        created_by=current_user.user_id
    )
 
    db.add(proposal)
 
    if proposal.proposal_status == "SENT":
        lead.lead_status = "PROPOSAL_SENT"
 
    db.commit()
    db.refresh(proposal)
 
    create_activity_log(
        db=db,
        entity_type="PROPOSAL",
        entity_id=proposal.proposal_id,
        activity_type="CREATE",
        performed_by=current_user.user_id,
        new_value={
            "lead_id": proposal.lead_id,
            "proposal_number": proposal.proposal_number,
            "proposal_status": proposal.proposal_status,
            "final_amount": str(proposal.final_amount)
        },
        remarks="Proposal created"
    )
 
    return {
        "status": "success",
        "message": "Proposal created successfully",
        "data": proposal
    }
 
 
@router.get("/")
def get_all_proposals(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    proposal_status: str | None = None,
    product_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    query = db.query(Proposal)
 
    if proposal_status:
        query = query.filter(
            Proposal.proposal_status == proposal_status
        )
 
    if product_id:
        query = query.filter(
            Proposal.product_id == product_id
        )
 
    total = query.count()
 
    proposals = query.order_by(
        Proposal.created_at.desc()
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
        "data": proposals
    }
 
 
@router.get("/lead/{lead_id}")
def get_proposals_by_lead(
    lead_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    proposals = db.query(
        Proposal
    ).filter(
        Proposal.lead_id == lead_id
    ).order_by(
        Proposal.created_at.desc()
    ).all()
 
    return {
        "status": "success",
        "count": len(proposals),
        "data": proposals
    }
 
 
@router.get("/{proposal_id}")
def get_proposal_by_id(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    proposal = db.query(
        Proposal
    ).filter(
        Proposal.proposal_id == proposal_id
    ).first()
 
    if not proposal:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found"
        )
 
    return {
        "status": "success",
        "data": proposal
    }
 
 
@router.put("/{proposal_id}")
def update_proposal(
    proposal_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    proposal = db.query(
        Proposal
    ).filter(
        Proposal.proposal_id == proposal_id
    ).first()
 
    if not proposal:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found"
        )
 
    old_data = {
        "proposal_number": proposal.proposal_number,
        "proposal_status": proposal.proposal_status,
        "final_amount": str(proposal.final_amount)
    }
 
    for key, value in payload.items():
        if hasattr(proposal, key):
            setattr(proposal, key, value)
 
    lead = db.query(Lead).filter(
        Lead.lead_id == proposal.lead_id
    ).first()
 
    if lead and payload.get("proposal_status") == "SENT":
        lead.lead_status = "PROPOSAL_SENT"
 
    db.commit()
    db.refresh(proposal)
 
    create_activity_log(
        db=db,
        entity_type="PROPOSAL",
        entity_id=proposal.proposal_id,
        activity_type="UPDATE",
        performed_by=current_user.user_id,
        old_value=old_data,
        new_value=payload,
        remarks="Proposal updated"
    )
 
    return {
        "status": "success",
        "message": "Proposal updated successfully",
        "data": proposal
    }
 
 
@router.delete("/{proposal_id}")
def delete_proposal(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    proposal = db.query(
        Proposal
    ).filter(
        Proposal.proposal_id == proposal_id
    ).first()
 
    if not proposal:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found"
        )
 
    old_data = {
        "proposal_number": proposal.proposal_number,
        "proposal_status": proposal.proposal_status,
        "final_amount": str(proposal.final_amount)
    }
 
    create_activity_log(
        db=db,
        entity_type="PROPOSAL",
        entity_id=proposal.proposal_id,
        activity_type="DELETE",
        performed_by=current_user.user_id,
        old_value=old_data,
        remarks="Proposal deleted"
    )
 
    db.delete(proposal)
    db.commit()
 
    return {
        "status": "success",
        "message": "Proposal deleted successfully"
    }