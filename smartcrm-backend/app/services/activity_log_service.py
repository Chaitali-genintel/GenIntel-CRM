import json
 
from sqlalchemy.orm import Session
 
from app.models.activity_log_model import ActivityLog
 
 
# =========================================================
# CREATE ACTIVITY LOG
# =========================================================
 
def create_activity_log(
    db: Session,
 
    entity_type: str,
    entity_id: int,
 
    activity_type: str,
 
    performed_by: int | None = None,
 
    old_value=None,
    new_value=None,
 
    remarks: str | None = None
):
 
    activity = ActivityLog(
 
        entity_type=entity_type,
 
        entity_id=entity_id,
 
        activity_type=activity_type,
 
        old_value=json.dumps(
            old_value,
            default=str
        ) if old_value else None,
 
        new_value=json.dumps(
            new_value,
            default=str
        ) if new_value else None,
 
        remarks=remarks,
 
        performed_by=performed_by
    )
 
    db.add(activity)
 
    db.commit()
 
    db.refresh(activity)
 
    return activity