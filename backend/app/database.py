import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.config import settings

Base = declarative_base()

# Attempt to connect to PostgreSQL. Fallback to SQLite if connection fails.
engine = None
try:
    engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)
    # Test connection
    connection = engine.connect()
    connection.close()
    print("PostgreSQL Database connected successfully.")
except Exception as e:
    print(f"PostgreSQL Connection Error: {e}. Falling back to local SQLite.")
    db_dir = os.path.dirname(os.path.abspath(__file__))
    sqlite_path = os.path.join(db_dir, "local_metrics.db")
    engine = create_engine(
        f"sqlite:///{sqlite_path}", 
        connect_args={"check_same_thread": False}
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
