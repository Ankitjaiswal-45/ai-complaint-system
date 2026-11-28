import os
import nltk
from dotenv import load_dotenv
from fastapi.security import APIKeyHeader
import re
from pathlib import Path
from typing import List, Optional
from nltk.stem import WordNetLemmatizer

import joblib
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
from sqlalchemy.orm import Session

from database import Base, SessionLocal, engine
from models import Complaint
from schemas import ComplaintCreate, ComplaintResponse, ComplaintVerify


for resource, path in [
    ("punkt", "tokenizers/punkt"),
    ("punkt_tab", "tokenizers/punkt_tab"),
    ("stopwords", "corpora/stopwords"),
    ("wordnet", "corpora/wordnet"),
]:
    try:
        nltk.data.find(path)
    except LookupError:
        nltk.download(resource, quiet=True)


# 1. Create DB tables if they don't exist
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Complaint Management API")

load_dotenv()
ADMIN_API_KEY = os.getenv("ADMIN_API_KEY")
api_key_header = APIKeyHeader(name="X-Admin-Key", auto_error=False)

# Load the key and create the security check
def verify_admin(api_key: str = Depends(api_key_header)):
    if not api_key or api_key != ADMIN_API_KEY:
        raise HTTPException(status_code=403, detail="Unauthorized: Invalid Admin Key")
    return api_key

# 2. Allow React frontend (Vite default port 5173) to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 3. Load ML models once at startup
ML_DIR = Path(__file__).resolve().parent.parent / "ml_model"
vectorizer = joblib.load(ML_DIR / "tfidf_vectorizer.pkl")
category_model = joblib.load(ML_DIR / "category_model.pkl")
priority_model = joblib.load(ML_DIR / "priority_model.pkl")
stop_words = set(stopwords.words("english"))
lemmatizer = WordNetLemmatizer()

# Department routing map
DEPARTMENT_MAP = {
    "Technical Support": "IT & Network Department",
    "IT Support": "IT & Network Department",
    "Service Outages and Maintenance": "Campus Maintenance",
    "Product Support": "Campus Maintenance",
    "Billing and Payments": "Academic Affairs Office",
    "Human Resources": "Academic Affairs Office",
    "Customer Service": "Hostel Administration",
    "Returns and Exchanges": "Hostel Administration",
    "Sales and Pre-Sales": "Central Library",
    "General Inquiry": "Central Library",
}


def clean_text(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[^a-z\s]", " ", text)
    tokens = word_tokenize(text)
    tokens = [
        lemmatizer.lemmatize(w)
        for w in tokens
        if w not in stop_words and len(w) > 1
    ]
    return " ".join(tokens)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# 4. Submit a Complaint (Runs NLP -> ML -> Auto-Routing -> Saves to DB)
@app.post("/complaints", response_model=ComplaintResponse)
def create_complaint(payload: ComplaintCreate, db: Session = Depends(get_db)):
    cleaned = clean_text(payload.text)
    features = vectorizer.transform([cleaned])

    pred_category = category_model.predict(features)[0]
    pred_priority = priority_model.predict(features)[0]
    department = DEPARTMENT_MAP.get(pred_category, pred_category)

    new_complaint = Complaint(
        student_name=payload.student_name,
        roll_number=payload.roll_number,
        location=payload.location,
        text=payload.text,
        predicted_category=pred_category,
        predicted_priority=pred_priority,
        assigned_department=department,
        status="AI Analyzed",
    )
    db.add(new_complaint)
    db.commit()
    db.refresh(new_complaint)
    return new_complaint

# 5. Get All Complaints (For Admin Dashboard & Tracking)
@app.get("/complaints", response_model=List[ComplaintResponse])
def get_complaints(
    status: Optional[str] = Query(None, description="Filter by status (e.g., AI Analyzed, Resolved)"),
    priority: Optional[str] = Query(None, description="Filter by priority (High, Medium, Low)"),
    department: Optional[str] = Query(None, description="Filter by assigned department"),
    db: Session = Depends(get_db),
):
    query = db.query(Complaint)
    if status:
        query = query.filter(Complaint.status == status)
    if priority:
        query = query.filter(Complaint.predicted_priority == priority)
    if department:
        query = query.filter(Complaint.assigned_department == department)
    return query.order_by(Complaint.id.desc()).all()


# 6. Admin Verify / Override & Update Status
@app.patch("/complaints/{complaint_id}/verify", response_model=ComplaintResponse)
def verify_complaint(
    complaint_id: int,
    payload: ComplaintVerify,
    db: Session = Depends(get_db),
    _: str = Depends(verify_admin),
):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    if payload.assigned_department:
        complaint.assigned_department = payload.assigned_department
    if payload.predicted_priority:
        complaint.predicted_priority = payload.predicted_priority
    if payload.status:
        complaint.status = payload.status
    if payload.admin_notes is not None:
        complaint.admin_notes = payload.admin_notes

    db.commit()
    db.refresh(complaint)
    return complaint