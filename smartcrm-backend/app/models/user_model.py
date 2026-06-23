from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import String
from sqlalchemy import Enum
from sqlalchemy import TIMESTAMP
from sqlalchemy.sql import func
 
from app.database import Base
 
 
class User(Base):
 
    __tablename__ = "users"
 
    # =====================================================
    # PRIMARY KEY
    # =====================================================
 
    user_id = Column(
        BigInteger,
        primary_key=True,
        autoincrement=True,
        index=True
    )
 
    # =====================================================
    # USER DETAILS
    # =====================================================
 
    full_name = Column(
        String(150),
        nullable=False
    )
 
    email = Column(
        String(255),
        unique=True,
        nullable=False
    )
 
    mobile = Column(
        String(20),
        nullable=True
    )
 
    password_hash = Column(
        String(255),
        nullable=False
    )
 
    # =====================================================
    # ROLE
    # =====================================================
 
    role = Column(
        Enum(
            'ADMIN',
            'SALES_MANAGER',
            'SALES_EXECUTIVE',
            'MARKETING',
            'SUPPORT',
            name='user_role_enum'
        ),
        nullable=False,
        default='SALES_EXECUTIVE'
    )
 
    # =====================================================
    # STATUS
    # =====================================================
 
    status = Column(
        Enum(
            'ACTIVE',
            'INACTIVE',
            name='user_status_enum'
        ),
        nullable=False,
        default='ACTIVE'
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