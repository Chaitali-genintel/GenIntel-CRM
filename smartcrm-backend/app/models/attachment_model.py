from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import String
from sqlalchemy import Enum
from sqlalchemy import ForeignKey
from sqlalchemy import TIMESTAMP
 
from sqlalchemy.orm import relationship
 
from sqlalchemy.sql import func
 
from app.database import Base
 
 
class Attachment(Base):
 
    __tablename__ = "attachments"
 
    attachment_id = Column(
        BigInteger,
        primary_key=True,
        autoincrement=True,
        index=True
    )
 
    entity_type = Column(
        Enum(
            "LEAD",
            "COMMUNICATION",
            "DEMO",
            "PROPOSAL",
            "DEAL",
            "CUSTOMER",
            name="attachment_entity_type_enum"
        ),
        nullable=False
    )
 
    entity_id = Column(
        BigInteger,
        nullable=False
    )
 
    file_name = Column(
        String(255),
        nullable=False
    )
 
    file_path = Column(
        String(500),
        nullable=False
    )
 
    file_type = Column(
        String(100),
        nullable=True
    )
 
    file_size = Column(
        BigInteger,
        nullable=True
    )
 
    uploaded_by = Column(
        BigInteger,
        ForeignKey(
            "users.user_id",
            ondelete="SET NULL"
        ),
        nullable=True
    )
 
    uploaded_at = Column(
        TIMESTAMP,
        server_default=func.now()
    )
 
    user = relationship(
        "User",
        foreign_keys=[uploaded_by]
    )