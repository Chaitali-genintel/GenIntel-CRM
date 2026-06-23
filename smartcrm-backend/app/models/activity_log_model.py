from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import Text
from sqlalchemy import Enum
from sqlalchemy import ForeignKey
from sqlalchemy import TIMESTAMP
 
from sqlalchemy.orm import relationship
 
from sqlalchemy.sql import func
 
from app.database import Base
 
 
# =========================================================
# ACTIVITY LOG MODEL
# =========================================================
 
class ActivityLog(Base):
 
    __tablename__ = "activity_logs"
 
    # =====================================================
    # PRIMARY KEY
    # =====================================================
 
    activity_id = Column(
        BigInteger,
        primary_key=True,
        autoincrement=True,
        index=True
    )
 
    # =====================================================
    # ENTITY DETAILS
    # =====================================================
 
    entity_type = Column(
        Enum(
            'LEAD',
            'TASK',
            'COMMUNICATION',
            'DEMO',
            'PROPOSAL',
            'DEAL',
            'CUSTOMER',
            'USER',
            name='activity_entity_type_enum'
        ),
        nullable=False
    )
 
    entity_id = Column(
        BigInteger,
        nullable=False
    )
 
    # =====================================================
    # ACTIVITY TYPE
    # =====================================================
 
    activity_type = Column(
        Enum(
            'CREATE',
            'UPDATE',
            'DELETE',
            'STATUS_CHANGE',
            'ASSIGN',
            'COMMENT',
            'UPLOAD',
            'LOGIN',
            name='activity_type_enum'
        ),
        nullable=False
    )
 
    # =====================================================
    # OLD / NEW VALUES
    # =====================================================
 
    old_value = Column(
        Text,
        nullable=True
    )
 
    new_value = Column(
        Text,
        nullable=True
    )
 
    remarks = Column(
        Text,
        nullable=True
    )
 
    # =====================================================
    # USER
    # =====================================================
 
    performed_by = Column(
        BigInteger,
        ForeignKey(
            "users.user_id",
            ondelete="SET NULL"
        ),
        nullable=True
    )
 
    # =====================================================
    # TIMESTAMP
    # =====================================================
 
    performed_at = Column(
        TIMESTAMP,
        server_default=func.now()
    )
 
    # =====================================================
    # RELATIONSHIP
    # =====================================================
 
    user = relationship(
        "User",
        foreign_keys=[performed_by]
    )