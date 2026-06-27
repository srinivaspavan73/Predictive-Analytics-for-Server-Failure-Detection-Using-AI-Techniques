from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, DateTime, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class Server(Base):
    __tablename__ = "servers"
    
    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    status = Column(String, default="Healthy") # Healthy, Warning, Critical
    created_at = Column(DateTime, default=datetime.utcnow)
    
    metrics = relationship("Metric", back_populates="server", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="server", cascade="all, delete-orphan")

class Metric(Base):
    __tablename__ = "metrics"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    server_id = Column(String, ForeignKey("servers.id", ondelete="CASCADE"), nullable=False)
    cpu_usage = Column(Float, nullable=False)
    ram_usage = Column(Float, nullable=False)
    disk_io = Column(Float, nullable=False)
    network_latency = Column(Float, nullable=False)
    error_log_count = Column(Integer, nullable=False)
    temperature = Column(Float, nullable=False)
    uptime_hours = Column(Float, nullable=False)
    
    anomaly_score = Column(Float, nullable=True)
    failure_probability = Column(Float, nullable=True)
    predicted_state = Column(String, nullable=True)
    predicted_type = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    server = relationship("Server", back_populates="metrics")

class Alert(Base):
    __tablename__ = "alerts"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    server_id = Column(String, ForeignKey("servers.id", ondelete="CASCADE"), nullable=False)
    severity = Column(String, nullable=False) # INFO, WARNING, CRITICAL
    message = Column(String, nullable=False)
    anomaly_score = Column(Float, nullable=True)
    resolved = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    recommended_action = Column(String, nullable=True)
    
    server = relationship("Server", back_populates="alerts")

class SelfHealingLog(Base):
    __tablename__ = "self_healing_logs"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    server_id = Column(String, ForeignKey("servers.id", ondelete="CASCADE"), nullable=False)
    action = Column(String, nullable=False) # e.g. "Auto-restart", "Memory Flush"
    status = Column(String, nullable=False) # Triggered, Completed, Failed
    timestamp = Column(DateTime, default=datetime.utcnow)

class AlertConfig(Base):
    __tablename__ = "alert_configs"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    cpu_limit = Column(Float, default=80.0)
    ram_limit = Column(Float, default=85.0)
    temp_limit = Column(Float, default=80.0)
    latency_limit = Column(Float, default=300.0)
    errors_limit = Column(Integer, default=5)
