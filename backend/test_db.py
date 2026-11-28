from database import Base, SessionLocal, engine
from models import Complaint

# 1. Create the tables in complaints.db
Base.metadata.create_all(bind=engine)

# 2. Open a database session
db = SessionLocal()

# 3. Insert a sample complaint
sample = Complaint(
    text="Wi-Fi is completely down in Block B",
    predicted_category="IT & Wi-Fi",
    predicted_priority="High",
    assigned_department="IT & Wi-Fi",
    status="AI Analyzed",
)
db.add(sample)
db.commit()
db.refresh(sample)

# 4. Read it back and print
saved = db.query(Complaint).first()
print("Saved Complaint ID:", saved.id)
print("Text:", saved.text)
print("Category:", saved.predicted_category, "| Priority:", saved.predicted_priority)
print("Status:", saved.status)

db.close()