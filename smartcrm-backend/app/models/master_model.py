from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import String
from sqlalchemy import Text
from sqlalchemy import Boolean
from sqlalchemy import TIMESTAMP
from sqlalchemy.sql import func
 
from app.database import Base
 
 
# =========================================================
# LEAD SOURCES
# =========================================================
 
class LeadSource(Base):
 
    __tablename__ = "lead_sources"
 
    # =====================================================
    # PRIMARY KEY
    # =====================================================
 
    source_id = Column(
        BigInteger,
        primary_key=True,
        autoincrement=True,
        index=True
    )
 
    # =====================================================
    # SOURCE DETAILS
    # =====================================================
 
    source_name = Column(
        String(100),
        unique=True,
        nullable=False
    )
 
    description = Column(
        Text,
        nullable=True
    )
 
    is_active = Column(
        Boolean,
        default=True
    )
 
    # =====================================================
    # TIMESTAMPS
    # =====================================================
 
    created_at = Column(
        TIMESTAMP,
        server_default=func.now()
    )
 
 
# =========================================================
# PRODUCTS
# =========================================================
 
class Product(Base):
 
    __tablename__ = "products"
 
    # =====================================================
    # PRIMARY KEY
    # =====================================================
 
    product_id = Column(
        BigInteger,
        primary_key=True,
        autoincrement=True,
        index=True
    )
 
    # =====================================================
    # PRODUCT DETAILS
    # =====================================================
 
    product_name = Column(
        String(150),
        unique=True,
        nullable=False
    )
 
    product_code = Column(
        String(50),
        unique=True,
        nullable=False
    )
 
    description = Column(
        Text,
        nullable=True
    )
 
    is_active = Column(
        Boolean,
        default=True
    )
 
    # =====================================================
    # TIMESTAMPS
    # =====================================================
 
    created_at = Column(
        TIMESTAMP,
        server_default=func.now()
    )