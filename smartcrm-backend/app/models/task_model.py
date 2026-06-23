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
 
 
class LeadTask(Base):
 
    __tablename__ = "lead_tasks"
 
    # =====================================================
    # PRIMARY KEY
    # =====================================================
 
    task_id = Column(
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
    # TASK DETAILS
    # =====================================================
 
    task_title = Column(
        String(255),
        nullable=False
    )
 
    task_type = Column(
        Enum(
            'CALL',
            'EMAIL',
            'WHATSAPP',
            'SEND_BROCHURE',
            'SCHEDULE_DEMO',
            'SEND_PROPOSAL',
            'FOLLOW_UP_PAYMENT',
            'TECHNICAL_DISCUSSION',
            'MANAGEMENT_MEETING',
            'OTHER',
            name='task_type_enum'
        ),
        nullable=False,
        default='CALL'
    )
 
    task_description = Column(
        Text,
        nullable=True
    )
 
    due_date = Column(
        DateTime,
        nullable=False
    )
 
    priority = Column(
        Enum(
            'LOW',
            'MEDIUM',
            'HIGH',
            'URGENT',
            name='task_priority_enum'
        ),
        default='MEDIUM'
    )
 
    status = Column(
        Enum(
            'PENDING',
            'IN_PROGRESS',
            'COMPLETED',
            'CANCELLED',
            'OVERDUE',
            name='task_status_enum'
        ),
        default='PENDING'
    )
 
    completed_at = Column(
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
 
    assigned_user = relationship(
        "User",
        foreign_keys=[assigned_to]
    )
 
    created_user = relationship(
        "User",
        foreign_keys=[created_by]
    )