from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import String
from sqlalchemy import Enum
from sqlalchemy import Date
from sqlalchemy import DECIMAL
from sqlalchemy import Integer
from sqlalchemy import ForeignKey
from sqlalchemy import TIMESTAMP
 
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
 
from app.database import Base
 
 
class Deal(Base):
 
    __tablename__ = "deals"
 
    # =====================================================
    # PRIMARY KEY
    # =====================================================
 
    deal_id = Column(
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
        ForeignKey("leads.lead_id", ondelete="CASCADE"),
        nullable=False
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
    # DEAL DETAILS
    # =====================================================
 
    deal_name = Column(
        String(255),
        nullable=False
    )
 
    deal_value = Column(
        DECIMAL(12, 2),
        nullable=False,
        default=0.00
    )
 
    probability_percent = Column(
        Integer,
        default=0
    )
 
    stage = Column(
        Enum(
            'QUALIFICATION',
            'DEMO',
            'PROPOSAL',
            'NEGOTIATION',
            'CLOSED_WON',
            'CLOSED_LOST',
            name='deal_stage_enum'
        ),
        default='QUALIFICATION'
    )
 
    expected_close_date = Column(
        Date,
        nullable=True
    )
 
    actual_close_date = Column(
        Date,
        nullable=True
    )
 
    deal_status = Column(
        Enum(
            'OPEN',
            'WON',
            'LOST',
            name='deal_status_enum'
        ),
        default='OPEN'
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
 
    lead = relationship(
        "Lead",
        foreign_keys=[lead_id]
    )
 
    product = relationship(
        "Product",
        foreign_keys=[product_id]
    )
 
    assigned_user = relationship(
        "User",
        foreign_keys=[assigned_to]
    )
 
    created_user = relationship(
        "User",
        foreign_keys=[created_by]
    )