from typing import Optional
from datetime import date
from datetime import datetime
from enum import Enum

from pydantic import BaseModel
from pydantic import EmailStr


# =========================================================
# ENUMS FOR VALIDATION
# =========================================================

class LeadPriorityEnum(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    HOT = "HOT"
    WARM = "WARM"
    COLD = "COLD"

class LeadStatusEnum(str, Enum):
    NEW = "NEW"
    CONTACTED = "CONTACTED"
    QUALIFIED = "QUALIFIED"
    DEMO_SCHEDULED = "DEMO_SCHEDULED"
    DEMO_DONE = "DEMO_DONE"
    PROPOSAL_SENT = "PROPOSAL_SENT"
    NEGOTIATION = "NEGOTIATION"
    WON = "WON"
    LOST = "LOST"
    NOT_INTERESTED = "NOT_INTERESTED"
    FUTURE_FOLLOW_UP = "FUTURE_FOLLOW_UP"
    DISQUALIFIED = "DISQUALIFIED"  # ← ADD THIS LINE

class CustomerTypeEnum(str, Enum):
    EPC = "EPC"
    SOLAR_DEVELOPER = "SOLAR_DEVELOPER"
    O_AND_M_COMPANY = "O_AND_M_COMPANY"
    C_AND_I_CUSTOMER = "C_AND_I_CUSTOMER"
    RESIDENTIAL_INSTALLER = "RESIDENTIAL_INSTALLER"
    CONSULTANT = "CONSULTANT"
    MANUFACTURER = "MANUFACTURER"
    GOVERNMENT = "GOVERNMENT"
    OTHER = "OTHER"


# =========================================================
# BASE LEAD SCHEMA
# =========================================================

class LeadBase(BaseModel):

    company_name: str

    contact_person: Optional[str] = None
    designation: Optional[str] = None

    mobile: Optional[str] = None
    alternate_mobile: Optional[str] = None

    email: Optional[EmailStr] = None
    website: Optional[str] = None

    customer_type: Optional[CustomerTypeEnum] = "EPC"

    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = "India"
    pincode: Optional[str] = None

    address: Optional[str] = None

    source_id: Optional[int] = None
    product_id: Optional[int] = None

    lead_status: Optional[LeadStatusEnum] = "NEW"
    lead_priority: Optional[LeadPriorityEnum] = "MEDIUM"

    lead_score: Optional[int] = 0

    estimated_deal_value: Optional[float] = 0.00

    expected_closure_date: Optional[date] = None

    pain_points: Optional[str] = None
    current_tools_used: Optional[str] = None

    monthly_project_volume: Optional[str] = None
    installed_capacity_handled: Optional[str] = None

    requirement_notes: Optional[str] = None

    assigned_to: Optional[int] = None
    created_by: Optional[int] = None

    last_contacted_at: Optional[datetime] = None
    next_followup_date: Optional[datetime] = None

    lost_reason: Optional[str] = None
    
    # ADD THIS FIELD - is_active for lead activation/deactivation
    is_active: Optional[bool] = True


# =========================================================
# CREATE LEAD
# =========================================================

class LeadCreate(LeadBase):
    pass


# =========================================================
# UPDATE LEAD
# =========================================================

class LeadUpdate(BaseModel):

    company_name: Optional[str] = None

    contact_person: Optional[str] = None
    designation: Optional[str] = None

    mobile: Optional[str] = None
    alternate_mobile: Optional[str] = None

    email: Optional[EmailStr] = None
    website: Optional[str] = None

    customer_type: Optional[CustomerTypeEnum] = None

    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    pincode: Optional[str] = None

    address: Optional[str] = None

    source_id: Optional[int] = None
    product_id: Optional[int] = None

    lead_status: Optional[LeadStatusEnum] = None
    lead_priority: Optional[LeadPriorityEnum] = None

    lead_score: Optional[int] = None

    estimated_deal_value: Optional[float] = None

    expected_closure_date: Optional[date] = None

    pain_points: Optional[str] = None
    current_tools_used: Optional[str] = None

    monthly_project_volume: Optional[str] = None
    installed_capacity_handled: Optional[str] = None

    requirement_notes: Optional[str] = None

    assigned_to: Optional[int] = None

    last_contacted_at: Optional[datetime] = None
    next_followup_date: Optional[datetime] = None

    lost_reason: Optional[str] = None
    
    # ADD THIS FIELD - is_active for updating lead activation status
    is_active: Optional[bool] = None


# =========================================================
# LEAD RESPONSE
# =========================================================

class LeadResponse(LeadBase):

    lead_id: int

    created_at: Optional[datetime]
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True