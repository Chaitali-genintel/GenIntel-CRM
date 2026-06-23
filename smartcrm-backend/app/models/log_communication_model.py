from sqlalchemy import Column, BigInteger, String, Integer, Text, Enum, Date, Time, TIMESTAMP, ForeignKey
from sqlalchemy.sql import func
from app.database import Base

class LogCommunication(Base):
    __tablename__ = "log_communications"

    call_id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    lead_id = Column(BigInteger, ForeignKey("leads.lead_id", ondelete="CASCADE"), nullable=False)
    call_number = Column(Integer, nullable=False, default=1)
    communication_type = Column(Enum('PHONE_CALL', 'EMAIL', 'WHATSAPP', 'MEETING', name='comm_type_enum'), default='PHONE_CALL')
    call_log = Column(Text, nullable=True)
    next_action = Column(
        Enum(
            'CALL_BACK', 
            'SCHEDULE_DEMO', 
            'SEND_PROPOSAL', 
            'SEND_QUOTATION', 
            'SEND_BROCHURE', 
            'SEND_VIDEO', 
            'TROUBLESHOOTING_CALL',
            'NOT_INTERESTED',  # Added NOT_INTERESTED
            name='next_action_enum'
        ), 
        default='CALL_BACK'
    )
    next_action_date = Column(Date, nullable=True)
    next_action_time = Column(Time, nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())