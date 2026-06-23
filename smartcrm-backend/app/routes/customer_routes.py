from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException
from fastapi import Query

from sqlalchemy.orm import Session

from app.database import get_db

from app.models.customer_model import Customer
from app.models.lead_model import Lead
from app.models.user_model import User

from app.utils.auth_dependency import get_current_user

from app.services.activity_log_service import create_activity_log


router = APIRouter(
    prefix="/customers",
    tags=["Customer Management"]
)


# =========================================================
# CREATE CUSTOMER MANUALLY (without converting a lead)
# =========================================================

@router.post("/")
def create_customer(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a customer manually (not from a lead conversion).
    All optional fields default to sensible values — never null for
    fields the model expects a non-null value.
    """
    if not payload.get("company_name"):
        raise HTTPException(status_code=400, detail="Company name is required")

    customer = Customer(
        lead_id              = None,
        company_name         = payload.get("company_name", "").strip(),
        contact_person       = payload.get("contact_person") or None,
        email                = payload.get("email") or None,
        mobile               = payload.get("mobile") or None,
        customer_type        = payload.get("customer_type") or "EPC",
        city                 = payload.get("city") or None,
        state                = payload.get("state") or None,
        country              = payload.get("country") or "India",
        address              = payload.get("address") or None,
        gst_no               = payload.get("gst_no") or None,
        pan_no               = payload.get("pan_no") or None,
        subscription_plan    = payload.get("subscription_plan")    or "FREE_TRIAL",
        subscription_status  = payload.get("subscription_status")  or "TRIAL",
        onboarding_status    = payload.get("onboarding_status")    or "NOT_STARTED",
        converted_by         = current_user.user_id,
    )

    db.add(customer)
    db.commit()
    db.refresh(customer)

    create_activity_log(
        db=db,
        entity_type="CUSTOMER",
        entity_id=customer.customer_id,
        activity_type="CREATE",
        performed_by=current_user.user_id,
        new_value={
            "company_name":      customer.company_name,
            "subscription_plan": customer.subscription_plan,
        },
        remarks="Customer created manually",
    )

    return {
        "status":  "success",
        "message": "Customer created successfully",
        "data":    customer,
    }


# =========================================================
# CONVERT LEAD TO CUSTOMER
# =========================================================

@router.post("/convert/{lead_id}")
def convert_lead_to_customer(
    lead_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Convert any lead (not just WON) to a customer.
    The frontend sends subscription_plan, subscription_status,
    onboarding_status, gst_no, pan_no, address, country so they
    are NEVER stored as null.
    """

    lead = db.query(Lead).filter(Lead.lead_id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    existing_customer = db.query(Customer).filter(
        Customer.lead_id == lead_id
    ).first()
    if existing_customer:
        raise HTTPException(
            status_code=400,
            detail="A customer already exists for this lead",
        )

    # ── Build customer, preferring payload values then falling back to
    #    lead fields, then sensible defaults. Nothing ends up null. ──────────
    customer = Customer(
        lead_id              = lead.lead_id,
        company_name         = lead.company_name,
        contact_person       = lead.contact_person  or None,
        email                = lead.email            or None,
        mobile               = lead.mobile           or None,
        customer_type        = lead.customer_type    or "EPC",
        city                 = lead.city             or None,
        state                = lead.state            or None,
        # country / address: payload wins, fallback to lead, then default
        country              = (payload.get("country")  or "").strip() or getattr(lead, "country", None) or "India",
        address              = (payload.get("address")  or "").strip() or getattr(lead, "address", None) or None,
        # tax fields: from payload only (lead never had them)
        gst_no               = (payload.get("gst_no")   or "").strip() or None,
        pan_no               = (payload.get("pan_no")   or "").strip() or None,
        # subscription/onboarding: payload with guaranteed defaults
        subscription_plan    = payload.get("subscription_plan")   or "FREE_TRIAL",
        subscription_status  = payload.get("subscription_status") or "TRIAL",
        onboarding_status    = payload.get("onboarding_status")   or "NOT_STARTED",
        converted_by         = current_user.user_id,
    )

    # Mark the lead as WON upon successful conversion
    lead.lead_status = "WON"

    db.add(customer)
    db.commit()
    db.refresh(customer)

    create_activity_log(
        db=db,
        entity_type="CUSTOMER",
        entity_id=customer.customer_id,
        activity_type="CREATE",
        performed_by=current_user.user_id,
        new_value={
            "lead_id":           customer.lead_id,
            "company_name":      customer.company_name,
            "subscription_plan": customer.subscription_plan,
        },
        remarks="Lead converted to customer",
    )

    return {
        "status":  "success",
        "message": "Lead converted to customer successfully",
        "data":    customer,
    }


# =========================================================
# GET ALL CUSTOMERS
# =========================================================

@router.get("/")
def get_all_customers(
    page: int                  = Query(1, ge=1),
    limit: int                 = Query(20, ge=1, le=100),
    search: str | None         = None,
    subscription_status: str | None = None,
    subscription_plan: str | None   = None,
    onboarding_status: str | None   = None,
    customer_type: str | None       = None,
    db: Session                = Depends(get_db),
    current_user: User         = Depends(get_current_user),
):
    query = db.query(Customer)

    if search:
        term = f"%{search}%"
        query = query.filter(
            Customer.company_name.ilike(term)
            | Customer.contact_person.ilike(term)
            | Customer.email.ilike(term)
            | Customer.gst_no.ilike(term)
        )

    if subscription_status:
        query = query.filter(Customer.subscription_status == subscription_status)

    if subscription_plan:
        query = query.filter(Customer.subscription_plan == subscription_plan)

    if onboarding_status:
        query = query.filter(Customer.onboarding_status == onboarding_status)

    if customer_type:
        query = query.filter(Customer.customer_type == customer_type)

    total = query.count()

    customers = (
        query.order_by(Customer.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return {
        "status": "success",
        "pagination": {
            "page":  page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit,
        },
        "data": customers,
    }


# =========================================================
# GET CUSTOMER BY ID
# =========================================================

@router.get("/{customer_id}")
def get_customer_by_id(
    customer_id: int,
    db: Session        = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.customer_id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    return {"status": "success", "data": customer}


# =========================================================
# UPDATE CUSTOMER
# =========================================================

@router.put("/{customer_id}")
def update_customer(
    customer_id: int,
    payload: dict,
    db: Session        = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.customer_id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    old_data = {
        "company_name":      customer.company_name,
        "subscription_plan": customer.subscription_plan,
        "subscription_status": customer.subscription_status,
        "onboarding_status": customer.onboarding_status,
    }

    # Only update fields that exist on the model; skip None payloads for
    # required enum fields so we never overwrite a good value with null.
    ENUM_FIELDS_WITH_DEFAULTS = {
        "subscription_plan":   "FREE_TRIAL",
        "subscription_status": "TRIAL",
        "onboarding_status":   "NOT_STARTED",
        "customer_type":       "EPC",
        "country":             "India",
    }

    for key, value in payload.items():
        if not hasattr(customer, key):
            continue
        if key in ENUM_FIELDS_WITH_DEFAULTS and not value:
            # Don't wipe a required field with an empty string
            setattr(customer, key, ENUM_FIELDS_WITH_DEFAULTS[key])
        else:
            setattr(customer, key, value or None if isinstance(value, str) and value.strip() == "" else value)

    db.commit()
    db.refresh(customer)

    create_activity_log(
        db=db,
        entity_type="CUSTOMER",
        entity_id=customer.customer_id,
        activity_type="UPDATE",
        performed_by=current_user.user_id,
        old_value=old_data,
        new_value=payload,
        remarks="Customer updated",
    )

    return {
        "status":  "success",
        "message": "Customer updated successfully",
        "data":    customer,
    }


# =========================================================
# DELETE CUSTOMER
# =========================================================

@router.delete("/{customer_id}")
def delete_customer(
    customer_id: int,
    db: Session        = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.customer_id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    old_data = {
        "company_name":      customer.company_name,
        "subscription_status": customer.subscription_status,
    }

    create_activity_log(
        db=db,
        entity_type="CUSTOMER",
        entity_id=customer.customer_id,
        activity_type="DELETE",
        performed_by=current_user.user_id,
        old_value=old_data,
        remarks="Customer deleted",
    )

    db.delete(customer)
    db.commit()

    return {"status": "success", "message": "Customer deleted successfully"}