from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, String, Text
from database import Base


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    student_name = Column(String(100), nullable=False)
    roll_number = Column(String(50), nullable=False)
    location = Column(String(100), nullable=False)
    text = Column(Text, nullable=False)
    predicted_category = Column(String(100), nullable=False)
    predicted_priority = Column(String(50), nullable=False)
    assigned_department = Column(String(100), nullable=False)
    status = Column(String(50), default="AI Analyzed")
    admin_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))