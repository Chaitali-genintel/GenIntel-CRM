from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import String
from sqlalchemy import Text
from sqlalchemy import Enum
from sqlalchemy import Integer
from sqlalchemy import Date
from sqlalchemy import DateTime
from sqlalchemy import DECIMAL
from sqlalchemy import ForeignKey
from sqlalchemy import TIMESTAMP
from sqlalchemy import Boolean  # ADD THIS IMPORT

from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Lead(Base):

    __tablename__ = "leads"

    # =====================================================
    # PRIMARY KEY
    # =====================================================

    lead_id = Column(
        BigInteger,
        primary_key=True,
        autoincrement=True,
        index=True
    )

    # =====================================================
    # COMPANY DETAILS
    # =====================================================

    company_name = Column(
        String(255),
        nullable=False
    )

    contact_person = Column(
        String(150),
        nullable=True
    )

    designation = Column(
        String(100),
        nullable=True
    )

    mobile = Column(
        String(20),
        nullable=True
    )

    alternate_mobile = Column(
        String(20),
        nullable=True
    )

    email = Column(
        String(255),
        nullable=True
    )

    website = Column(
        String(255),
        nullable=True
    )

    # =====================================================
    # CUSTOMER TYPE
    # =====================================================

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
            name='customer_type_enum'
        ),
        default='EPC'
    )

    # =====================================================
    # LOCATION DETAILS
    # =====================================================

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

    pincode = Column(
        String(15),
        nullable=True
    )

    address = Column(
        Text,
        nullable=True
    )

    # =====================================================
    # FOREIGN KEYS
    # =====================================================

    source_id = Column(
        BigInteger,
        ForeignKey("lead_sources.source_id", ondelete="SET NULL"),
        nullable=True
    )

    product_id = Column(
        BigInteger,
        ForeignKey("products.product_id", ondelete="SET NULL"),
        nullable=True
    )

    assigned_to = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="SET NULL"),
        nullable=True
    )

    created_by = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="SET NULL"),
        nullable=True
    )

    # =====================================================
    # LEAD STATUS
    # =====================================================

    lead_status = Column(
        Enum(
            'NEW',
            'CONTACTED',
            'QUALIFIED',
            'DEMO_SCHEDULED',
            'DEMO_DONE',
            'PROPOSAL_SENT',
            'NEGOTIATION',
            'WON',
            'LOST',
            'NOT_INTERESTED',
            'FUTURE_FOLLOW_UP',
            'DISQUALIFIED',  # ← ADD THIS LINE
            name='lead_status_enum'
        ),
        nullable=False,
        default='NEW'
    )

    # =====================================================
    # LEAD PRIORITY (FIXED: added WARM and COLD)
    # =====================================================

    lead_priority = Column(
        Enum(
            'LOW',
            'MEDIUM',
            'HIGH',
            'HOT',
            'WARM',
            'COLD',
            name='lead_priority_enum'
        ),
        default='MEDIUM'
    )

    # =====================================================
    # ACTIVE STATUS - ADD THIS FIELD
    # =====================================================

    is_active = Column(
        Boolean,
        default=True,
        nullable=False
    )

    # =====================================================
    # SALES INFORMATION
    # =====================================================

    lead_score = Column(
        Integer,
        default=0
    )

    estimated_deal_value = Column(
        DECIMAL(12, 2),
        default=0.00
    )

    expected_closure_date = Column(
        Date,
        nullable=True
    )

    # =====================================================
    # BUSINESS DETAILS
    # =====================================================

    pain_points = Column(
        Text,
        nullable=True
    )

    current_tools_used = Column(
        String(255),
        nullable=True
    )

    monthly_project_volume = Column(
        String(100),
        nullable=True
    )

    installed_capacity_handled = Column(
        String(100),
        nullable=True
    )

    requirement_notes = Column(
        Text,
        nullable=True
    )

    # =====================================================
    # FOLLOWUP DETAILS
    # =====================================================

    last_contacted_at = Column(
        DateTime,
        nullable=True
    )

    next_followup_date = Column(
        DateTime,
        nullable=True
    )

    lost_reason = Column(
        String(255),
        nullable=True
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

    source = relationship(
        "LeadSource",
        foreign_keys=[source_id]
    )

    product = relationship(
        "Product",
        foreign_keys=[product_id]
    )

    assigned_user = relationship(
        "User",
        foreign_keys=[assigned_to]
    )

    creator = relationship(
        "User",
        foreign_keys=[created_by]
    )