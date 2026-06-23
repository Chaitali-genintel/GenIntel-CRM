import os

import shutil

import uuid
 
from fastapi import APIRouter

from fastapi import Depends

from fastapi import UploadFile

from fastapi import File

from fastapi import Form

from fastapi import HTTPException
 
from sqlalchemy.orm import Session
 
from app.database import get_db
 
from app.config import settings
 
from app.models.attachment_model import Attachment

from app.models.user_model import User
 
from app.utils.auth_dependency import get_current_user
 
from app.services.activity_log_service import create_activity_log
 
 
router = APIRouter(

    prefix="/uploads",

    tags=["File Uploads"]

)
 
 
# =========================================================

# CREATE UPLOAD DIRECTORY

# =========================================================
 
os.makedirs(

    settings.UPLOAD_DIR,

    exist_ok=True

)
 
 
# =========================================================

# FILE UPLOAD API

# =========================================================
 
@router.post("/")

async def upload_file(
 
    entity_type: str = Form(...),
 
    entity_id: int = Form(...),
 
    file: UploadFile = File(...),
 
    db: Session = Depends(get_db),
 
    current_user: User = Depends(get_current_user)

):
 
    allowed_extensions = [
 
        ".pdf",
 
        ".doc",
 
        ".docx",
 
        ".xls",
 
        ".xlsx",
 
        ".png",
 
        ".jpg",
 
        ".jpeg",
 
        ".csv"

    ]
 
    file_extension = os.path.splitext(

        file.filename

    )[1].lower()
 
    if file_extension not in allowed_extensions:
 
        raise HTTPException(

            status_code=400,

            detail="File type not allowed"

        )
 
    unique_filename = (

        str(uuid.uuid4()) + file_extension

    )
 
    entity_folder = os.path.join(

        settings.UPLOAD_DIR,

        entity_type.lower()

    )
 
    os.makedirs(

        entity_folder,

        exist_ok=True

    )
 
    file_path = os.path.join(

        entity_folder,

        unique_filename

    )
 
    with open(file_path, "wb") as buffer:
 
        shutil.copyfileobj(

            file.file,

            buffer

        )
 
    attachment = Attachment(
 
        entity_type=entity_type,
 
        entity_id=entity_id,
 
        file_name=file.filename,
 
        file_path=file_path,
 
        file_type=file.content_type,
 
        uploaded_by=current_user.user_id

    )
 
    db.add(attachment)
 
    db.commit()
 
    db.refresh(attachment)
 
    # -----------------------------------------------------

    # ACTIVITY LOG

    # -----------------------------------------------------
 
    create_activity_log(
 
        db=db,
 
        entity_type=entity_type,
 
        entity_id=entity_id,
 
        activity_type="UPLOAD",
 
        performed_by=current_user.user_id,
 
        new_value={

            "file_name": file.filename,

            "file_path": file_path

        },
 
        remarks="File uploaded"

    )
 
    return {
 
        "status": "success",
 
        "message": "File uploaded successfully",
 
        "data": {

            "attachment_id": attachment.attachment_id,

            "file_name": attachment.file_name,

            "file_path": attachment.file_path,

            "file_type": attachment.file_type

        }

    }
 
 
# =========================================================

# GET FILES BY ENTITY

# =========================================================
 
@router.get("/{entity_type}/{entity_id}")

def get_uploaded_files(
 
    entity_type: str,
 
    entity_id: int,
 
    db: Session = Depends(get_db),
 
    current_user: User = Depends(get_current_user)

):
 
    files = db.query(Attachment).filter(
 
        Attachment.entity_type == entity_type,
 
        Attachment.entity_id == entity_id
 
    ).order_by(
 
        Attachment.uploaded_at.desc()
 
    ).all()
 
    return {
 
        "status": "success",
 
        "count": len(files),
 
        "data": files

    }
 
 
# =========================================================

# DELETE FILE

# =========================================================
 
@router.delete("/{attachment_id}")

def delete_uploaded_file(
 
    attachment_id: int,
 
    db: Session = Depends(get_db),
 
    current_user: User = Depends(get_current_user)

):
 
    attachment = db.query(Attachment).filter(
 
        Attachment.attachment_id == attachment_id
 
    ).first()
 
    if not attachment:
 
        raise HTTPException(

            status_code=404,

            detail="Attachment not found"

        )
 
    if os.path.exists(attachment.file_path):
 
        os.remove(attachment.file_path)
 
    create_activity_log(
 
        db=db,
 
        entity_type=attachment.entity_type,
 
        entity_id=attachment.entity_id,
 
        activity_type="DELETE",
 
        performed_by=current_user.user_id,
 
        old_value={

            "file_name": attachment.file_name

        },
 
        remarks="Attachment deleted"

    )
 
    db.delete(attachment)
 
    db.commit()
 
    return {
 
        "status": "success",
 
        "message": "Attachment deleted successfully"

    }
 