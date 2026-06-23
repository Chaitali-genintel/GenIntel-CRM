from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException
from fastapi import Query
 
from sqlalchemy.orm import Session
 
from app.database import get_db
 
from app.models.master_model import LeadSource
from app.models.master_model import Product
from app.models.user_model import User
 
from app.utils.auth_dependency import get_current_user
from app.utils.auth_dependency import require_admin
 
from app.services.activity_log_service import create_activity_log
 
 
router = APIRouter(
    prefix="/masters",
    tags=["Masters"]
)
 
 
# =========================================================
# LEAD SOURCES
# =========================================================
 
@router.post("/lead-sources")
def create_lead_source(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
 
    source_name = payload.get("source_name")
 
    if not source_name:
        raise HTTPException(
            status_code=400,
            detail="source_name is required"
        )
 
    existing = db.query(LeadSource).filter(
        LeadSource.source_name == source_name
    ).first()
 
    if existing:
        raise HTTPException(
            status_code=400,
            detail="Lead source already exists"
        )
 
    source = LeadSource(
        source_name=source_name,
        description=payload.get("description"),
        is_active=payload.get("is_active", True)
    )
 
    db.add(source)
    db.commit()
    db.refresh(source)
 
    create_activity_log(
        db=db,
        entity_type="LEAD",
        entity_id=source.source_id,
        activity_type="CREATE",
        performed_by=current_user.user_id,
        new_value={
            "source_name": source.source_name
        },
        remarks="Lead source created"
    )
 
    return {
        "status": "success",
        "message": "Lead source created successfully",
        "data": source
    }
 
 
@router.get("/lead-sources")
def get_lead_sources(
    page: int = Query(1, ge=1),
    limit: int = Query(100, ge=1, le=500),
    is_active: bool | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    query = db.query(LeadSource)
 
    if is_active is not None:
        query = query.filter(
            LeadSource.is_active == is_active
        )
 
    total = query.count()
 
    sources = query.order_by(
        LeadSource.source_name.asc()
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
        "data": sources
    }
 
 
@router.put("/lead-sources/{source_id}")
def update_lead_source(
    source_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
 
    source = db.query(LeadSource).filter(
        LeadSource.source_id == source_id
    ).first()
 
    if not source:
        raise HTTPException(
            status_code=404,
            detail="Lead source not found"
        )
 
    old_data = {
        "source_name": source.source_name,
        "description": source.description,
        "is_active": source.is_active
    }
 
    for key, value in payload.items():
        if hasattr(source, key):
            setattr(source, key, value)
 
    db.commit()
    db.refresh(source)
 
    create_activity_log(
        db=db,
        entity_type="LEAD",
        entity_id=source.source_id,
        activity_type="UPDATE",
        performed_by=current_user.user_id,
        old_value=old_data,
        new_value=payload,
        remarks="Lead source updated"
    )
 
    return {
        "status": "success",
        "message": "Lead source updated successfully",
        "data": source
    }
 
 
# =========================================================
# PRODUCTS
# =========================================================
 
@router.post("/products")
def create_product(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
 
    product_name = payload.get("product_name")
    product_code = payload.get("product_code")
 
    if not product_name or not product_code:
        raise HTTPException(
            status_code=400,
            detail="product_name and product_code are required"
        )
 
    existing = db.query(Product).filter(
        Product.product_code == product_code
    ).first()
 
    if existing:
        raise HTTPException(
            status_code=400,
            detail="Product already exists"
        )
 
    product = Product(
        product_name=product_name,
        product_code=product_code,
        description=payload.get("description"),
        is_active=payload.get("is_active", True)
    )
 
    db.add(product)
    db.commit()
    db.refresh(product)
 
    create_activity_log(
        db=db,
        entity_type="LEAD",
        entity_id=product.product_id,
        activity_type="CREATE",
        performed_by=current_user.user_id,
        new_value={
            "product_name": product.product_name,
            "product_code": product.product_code
        },
        remarks="Product created"
    )
 
    return {
        "status": "success",
        "message": "Product created successfully",
        "data": product
    }
 
 
@router.get("/products")
def get_products(
    page: int = Query(1, ge=1),
    limit: int = Query(100, ge=1, le=500),
    is_active: bool | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 
    query = db.query(Product)
 
    if is_active is not None:
        query = query.filter(
            Product.is_active == is_active
        )
 
    total = query.count()
 
    products = query.order_by(
        Product.product_name.asc()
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
        "data": products
    }
 
 
@router.put("/products/{product_id}")
def update_product(
    product_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
 
    product = db.query(Product).filter(
        Product.product_id == product_id
    ).first()
 
    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )
 
    old_data = {
        "product_name": product.product_name,
        "product_code": product.product_code,
        "description": product.description,
        "is_active": product.is_active
    }
 
    for key, value in payload.items():
        if hasattr(product, key):
            setattr(product, key, value)
 
    db.commit()
    db.refresh(product)
 
    create_activity_log(
        db=db,
        entity_type="LEAD",
        entity_id=product.product_id,
        activity_type="UPDATE",
        performed_by=current_user.user_id,
        old_value=old_data,
        new_value=payload,
        remarks="Product updated"
    )
 
    return {
        "status": "success",
        "message": "Product updated successfully",
        "data": product
    }