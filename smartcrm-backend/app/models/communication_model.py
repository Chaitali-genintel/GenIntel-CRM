from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import Text
from sqlalchemy import String
from sqlalchemy import Enum
from sqlalchemy import DateTime
from sqlalchemy import ForeignKey
from sqlalchemy import TIMESTAMP
 
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
 
from app.database import Base
 
 
class LeadCommunication(Base):
 
    __tablename__ = "lead_communications"
 
    # =====================================================
    # PRIMARY KEY
    # =====================================================
 
    communication_id = Column(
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
 
    created_by = Column(
        BigInteger,
        ForeignKey("users.user_id", ondelete="SET NULL"),
        nullable=True
    )
 
    # =====================================================
    # COMMUNICATION DETAILS
    # =====================================================
 
    communication_type = Column(
        Enum(
            'CALL',
            'EMAIL',
            'WHATSAPP',
            'MEETING',
            'DEMO',
            'SMS',
            'OTHER',
            name='communication_type_enum'
        ),
        nullable=False
    )
 
    communication_date = Column(
        DateTime,
        nullable=False,
        default=func.now()
    )
 
    notes = Column(
        Text,
        nullable=False
    )
 
    outcome = Column(
        Enum(
            'CONNECTED',
            'NOT_CONNECTED',
            'INTERESTED',
            'NOT_INTERESTED',
            'CALL_BACK',
            'DEMO_REQUESTED',
            'PROPOSAL_REQUESTED',
            'FOLLOW_UP_REQUIRED',
            'CLOSED',
            name='communication_outcome_enum'
        ),
        default='FOLLOW_UP_REQUIRED'
    )
 
    next_action = Column(
        String(255),
        nullable=True
    )
 
    next_followup_date = Column(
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
 
    # =====================================================
    # RELATIONSHIPS
    # =====================================================
 
    lead = relationship(
        "Lead",
        foreign_keys=[lead_id]
    )
 
    created_user = relationship(
        "User",
        foreign_keys=[created_by]
    )