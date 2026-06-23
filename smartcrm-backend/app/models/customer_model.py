from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import String
from sqlalchemy import Text
from sqlalchemy import Enum
from sqlalchemy import DateTime
from sqlalchemy import ForeignKey
from sqlalchemy import TIMESTAMP
 
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
 
from app.database import Base
 
 
class Customer(Base):
 
    __tablename__ = "customers"
 
    # =====================================================
    # PRIMARY KEY
    # =====================================================
 
    customer_id = Column(
        BigInteger,
        primary_key=True,
        autoincrement=True,
        index=True
    )
 
    # =====================================================
    # FOREIGN KEYS
    # =====================================================
 
    lead_id = Column(
        BigInteger,
        ForeignKey("leads.lead_id", ondelete="SET NULL"),
        unique=True,
        nullable=True
    )
 
    converted_by = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="SET NULL"),
        nullable=True
    )
 
    # =====================================================
    # CUSTOMER DETAILS
    # =====================================================
 
    company_name = Column(
        String(255),
        nullable=False
    )
 
    contact_person = Column(
        String(150),
        nullable=True
    )
 
    email = Column(
        String(255),
        nullable=True
    )
 
    mobile = Column(
        String(20),
        nullable=True
    )
 
    customer_type = Column(
        Enum(
            'EPC',
            'SOLAR_DEVELOPER',
            'O_AND_M_COMPANY',
            'C_AND_I_CUSTOMER',
            'RESIDENTIAL_INSTALLER',
            'CONSULTANT',
            'MANUFACTURER',
            'GOVERNMENT',
            'OTHER',
            name='customer_customer_type_enum'
        ),
        default='EPC'
    )
 
    city = Column(
        String(100),
        nullable=True
    )
 
    state = Column(
        String(100),
        nullable=True
    )
 
    country = Column(
        String(100),
        default='India'
    )
 
    address = Column(
        Text,
        nullable=True
    )
 
    gst_no = Column(
        String(20),
        nullable=True
    )
 
    pan_no = Column(
        String(20),
        nullable=True
    )
 
    # =====================================================
    # SUBSCRIPTION
    # =====================================================
 
    subscription_plan = Column(
        Enum(
            'FREE_TRIAL',
            'STANDARD',
            'PRO',
            'ENTERPRISE',
            'CUSTOM',
            name='subscription_plan_enum'
        ),
        default='FREE_TRIAL'
    )
 
    subscription_status = Column(
        Enum(
            'TRIAL',
            'ACTIVE',
            'EXPIRED',
            'CANCELLED',
            'SUSPENDED',
            name='subscription_status_enum'
        ),
        default='TRIAL'
    )
 
    # =====================================================
    # ONBOARDING
    # =====================================================
 
    onboarding_status = Column(
        Enum(
            'NOT_STARTED',
            'IN_PROGRESS',
            'COMPLETED',
            'ON_HOLD',
            name='onboarding_status_enum'
        ),
        default='NOT_STARTED'
    )
 
    converted_at = Column(
        DateTime,
        default=func.now()
    )
 
    # =====================================================
    # TIMESTAMPS
    # =====================================================
 
    created_at = Column(
        TIMESTAMP,
        server_default=func.now()
    )
 
    updated_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )
 
    # =====================================================
    # RELATIONSHIPS
    # =====================================================
 
    lead = relationship(
        "Lead",
        foreign_keys=[lead_id]
    )
 
    converted_user = relationship(
        "User",
        foreign_keys=[converted_by]
    )