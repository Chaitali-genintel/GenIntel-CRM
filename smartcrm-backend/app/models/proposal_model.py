from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import String
from sqlalchemy import Text
from sqlalchemy import Enum
from sqlalchemy import Date
from sqlalchemy import DateTime
from sqlalchemy import DECIMAL
from sqlalchemy import ForeignKey
from sqlalchemy import TIMESTAMP
 
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
 
from app.database import Base
 
 
class Proposal(Base):
 
    __tablename__ = "proposals"
 
    # =====================================================
    # PRIMARY KEY
    # =====================================================
 
    proposal_id = Column(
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
 
    created_by = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="SET NULL"),
        nullable=True
    )
 
    # =====================================================
    # PROPOSAL DETAILS
    # =====================================================
 
    proposal_number = Column(
        String(100),
        unique=True,
        nullable=False
    )
 
    proposal_title = Column(
        String(255),
        nullable=True
    )
 
    proposal_amount = Column(
        DECIMAL(12, 2),
        nullable=False,
        default=0.00
    )
 
    discount_amount = Column(
        DECIMAL(12, 2),
        default=0.00
    )
 
    tax_amount = Column(
        DECIMAL(12, 2),
        default=0.00
    )
 
    final_amount = Column(
        DECIMAL(12, 2),
        nullable=False,
        default=0.00
    )
 
    currency = Column(
        String(10),
        default='INR'
    )
 
    proposal_status = Column(
        Enum(
            'DRAFT',
            'SENT',
            'VIEWED',
            'ACCEPTED',
            'REJECTED',
            'REVISED',
            'EXPIRED',
            name='proposal_status_enum'
        ),
        default='DRAFT'
    )
 
    valid_from = Column(
        Date,
        nullable=True
    )
 
    valid_till = Column(
        Date,
        nullable=True
    )
 
    proposal_file_path = Column(
        String(500),
        nullable=True
    )
 
    remarks = Column(
        Text,
        nullable=True
    )
 
    sent_at = Column(
        DateTime,
        nullable=True
    )
 
    accepted_at = Column(
        DateTime,
        nullable=True
    )
 
    rejected_at = Column(
        DateTime,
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
 
    created_user = relationship(
        "User",
        foreign_keys=[created_by]
    )