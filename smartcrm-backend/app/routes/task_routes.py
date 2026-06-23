from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_
from datetime import datetime
from typing import Optional

from app.database import get_db
from app.models.task_model import LeadTask
from app.models.lead_model import Lead
from app.models.user_model import User
from app.utils.auth_dependency import get_current_user
from app.services.activity_log_service import create_activity_log

router = APIRouter(prefix="/tasks", tags=["Lead Tasks"])


@router.post("/")
def create_task(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    lead_id = payload.get("lead_id")
    
    # Allow unassigned tasks (lead_id = null)
    if lead_id is not None:
        lead = db.query(Lead).filter(Lead.lead_id == lead_id).first()
        if not lead:
            raise HTTPException(status_code=404, detail="Lead not found")
        # Update lead's next followup date if due_date provided
        if payload.get("due_date"):
            lead.next_followup_date = payload.get("due_date")
    
    task = LeadTask(
        lead_id=lead_id,
        task_title=payload.get("task_title"),
        task_type=payload.get("task_type"),
        task_description=payload.get("task_description"),
        due_date=payload.get("due_date"),
        priority=payload.get("priority"),
        status=payload.get("status", "PENDING"),
        assigned_to=payload.get("assigned_to"),
        created_by=current_user.user_id,
        created_at=datetime.utcnow(),  # explicit creation time
        completed_at=datetime.utcnow() if payload.get("status") == "COMPLETED" else None
    )
    
    db.add(task)
    db.commit()
    db.refresh(task)
    
    create_activity_log(
        db=db,
        entity_type="TASK",
        entity_id=task.task_id,
        activity_type="CREATE",
        performed_by=current_user.user_id,
        new_value={
            "task_title": task.task_title,
            "task_type": task.task_type,
            "status": task.status
        },
        remarks="Task created"
    )
    
    return {
        "status": "success",
        "message": "Task created successfully",
        "data": task
    }


@router.get("/")
def get_all_tasks(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search in task title, description, or lead company name"),
    status: Optional[str] = Query(None, description="Filter by status"),
    priority: Optional[str] = Query(None, description="Filter by priority"),
    type: Optional[str] = Query(None, description="Filter by task type (CALL, EMAIL, etc.)"),
    assigned_to: Optional[int] = Query(None, description="Filter by assigned user ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(LeadTask).options(joinedload(LeadTask.lead))
    
    # Status filter
    if status:
        query = query.filter(LeadTask.status == status)
    
    # Priority filter
    if priority:
        query = query.filter(LeadTask.priority == priority)
    
    # Task type filter
    if type:
        query = query.filter(LeadTask.task_type == type)
    
    # Assigned user filter
    if assigned_to:
        query = query.filter(LeadTask.assigned_to == assigned_to)
    
    # Search across task title, description, and lead company name
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                LeadTask.task_title.ilike(search_term),
                LeadTask.task_description.ilike(search_term),
                Lead.contact_person.ilike(search_term),
                Lead.company_name.ilike(search_term)
            )
        )
    
    total = query.count()
    
    tasks = query.order_by(LeadTask.due_date.asc()).offset((page - 1) * limit).limit(limit).all()
    
    return {
        "status": "success",
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit if total > 0 else 1
        },
        "data": tasks
    }


@router.get("/{task_id}")
def get_task_by_id(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(LeadTask).filter(LeadTask.task_id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"status": "success", "data": task}


@router.get("/lead/{lead_id}")
def get_tasks_by_lead(
    lead_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    tasks = db.query(LeadTask).filter(LeadTask.lead_id == lead_id).order_by(LeadTask.due_date.asc()).all()
    return {"status": "success", "count": len(tasks), "data": tasks}


@router.put("/{task_id}")
def update_task(
    task_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(LeadTask).filter(LeadTask.task_id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    old_data = {
        "task_title": task.task_title,
        "status": task.status,
        "priority": task.priority,
        "completed_at": task.completed_at
    }
    
    # Fields that are allowed to be updated
    updatable_fields = {
        "task_title", "task_type", "task_description", "due_date",
        "priority", "status", "assigned_to", "lead_id"
    }
    
    for key, value in payload.items():
        if key in updatable_fields and hasattr(task, key):
            setattr(task, key, value)
    
    # Special handling for completed_at
    if payload.get("status") == "COMPLETED" and task.completed_at is None:
        task.completed_at = datetime.utcnow()
    elif payload.get("status") != "COMPLETED":
        task.completed_at = None
    
    # Do NOT allow updating created_at, task_id, created_by
    db.commit()
    db.refresh(task)
    
    # Also update lead's next_followup_date if due_date changed
    if task.lead_id and payload.get("due_date"):
        lead = db.query(Lead).filter(Lead.lead_id == task.lead_id).first()
        if lead:
            lead.next_followup_date = payload.get("due_date")
            db.commit()
    
    create_activity_log(
        db=db,
        entity_type="TASK",
        entity_id=task.task_id,
        activity_type="UPDATE",
        performed_by=current_user.user_id,
        old_value=old_data,
        new_value=payload,
        remarks="Task updated"
    )
    
    return {
        "status": "success",
        "message": "Task updated successfully",
        "data": task
    }


@router.delete("/{task_id}")
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(LeadTask).filter(LeadTask.task_id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    old_data = {"task_title": task.task_title, "status": task.status}
    
    create_activity_log(
        db=db,
        entity_type="TASK",
        entity_id=task.task_id,
        activity_type="DELETE",
        performed_by=current_user.user_id,
        old_value=old_data,
        remarks="Task deleted"
    )
    
    db.delete(task)
    db.commit()
    
    return {"status": "success", "message": "Task deleted successfully"}