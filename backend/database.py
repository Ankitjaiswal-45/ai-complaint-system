from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Creates a local SQLite database file named complaints.db
DATABASE_URL = "sqlite:///./complaints.db"

# connect_args is required for SQLite to work safely with FastAPI later
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

# SessionLocal is used to talk to the database (add, read, update records)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class that our database tables will inherit from
Base = declarative_base()