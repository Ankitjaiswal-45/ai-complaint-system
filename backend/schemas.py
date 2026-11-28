from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class ComplaintCreate(BaseModel):
    student_name: str = Field(
        ..., min_length=2, max_length=100,
        description="Full name of the student",
        examples=["Rahul Sharma"]
    )
    roll_number: str = Field(
        ..., min_length=3, max_length=50,
        description="College Roll Number or Institutional ID",
        examples=["2301201530001"]
    )
    location: str = Field(
        ..., min_length=2, max_length=100,
        description="Exact campus location (e.g., Hostel Block B, Room 204, Lab 3)",
        examples=["Room 204, Academic Block"]
    )
    text: str = Field(
        ..., min_length=5, max_length=1000,
        description="Detailed description of the complaint",
        examples=["Projector is not connecting to HDMI in Room 204"]
    )


class ComplaintVerify(BaseModel):
    assigned_department: Optional[str] = Field(None, examples=["IT & Network Department"])
    predicted_priority: Optional[str] = Field(None, examples=["High"])
    status: str = Field("Admin Verified", examples=["Admin Verified"])
    admin_notes: Optional[str] = Field(None, examples=["Technician assigned to check HDMI port"])


class ComplaintResponse(BaseModel):
    id: int
    student_name: str
    roll_number: str
    location: str
    text: str
    predicted_category: str
    predicted_priority: str
    assigned_department: str
    status: str
    admin_notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True