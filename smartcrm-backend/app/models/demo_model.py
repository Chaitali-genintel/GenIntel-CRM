from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import String
from sqlalchemy import Text
from sqlalchemy import Enum
from sqlalchemy import Date
from sqlalchemy import Time
from sqlalchemy import ForeignKey
from sqlalchemy import TIMESTAMP
 
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
 
from app.database import Base
 
 
class DemoSchedule(Base):
 
    __tablename__ = "demo_schedules"
 
    # =====================================================
    # PRIMARY KEY
    # =====================================================
 
    demo_id = Column(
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
 
    demo_product_id = Column(
        BigInteger,
        ForeignKey("products.product_id", ondelete="SET NULL"),
        nullable=True
    )
 
    demo_given_by = Column(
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
    # DEMO DETAILS
    # =====================================================
 
    demo_title = Column(
        String(255),
        default="SolarNova Product Demo"
    )
 
    demo_date = Column(
        Date,
        nullable=False
    )
 
    demo_start_time = Column(
        Time,
        nullable=False
    )
 
    demo_end_time = Column(
        Time,
        nullable=True
    )
 
    demo_mode = Column(
        Enum(
            'ONLINE',
            'OFFLINE',
            'PHONE',
            name='demo_mode_enum'
        ),
        default='ONLINE'
    )
 
    meeting_link = Column(
        String(500),
        nullable=True
    )
 
    location = Column(
        String(255),
        nullable=True
    )
 
    demo_status = Column(
        Enum(
            'SCHEDULED',
            'COMPLETED',
            'RESCHEDULED',
            'CANCELLED',
            'NO_SHOW',
            name='demo_status_enum'
        ),
        default='SCHEDULED'
    )
 
    demo_feedback = Column(
        Text,
        nullable=True
    )
 
    next_step = Column(
        Text,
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
        foreign_keys=[demo_product_id]
    )
 
    demo_user = relationship(
        "User",
        foreign_keys=[demo_given_by]
    )
 
    created_user = relationship(
        "User",
        foreign_keys=[created_by]
    )