from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field

# --- Server Schemas ---
class ServerBase(BaseModel):
    id: str = Field(..., example="SRV-01")
    name: str = Field(..., example="Primary Database Server")

class ServerCreate(ServerBase):
    pass

class ServerResponse(ServerBase):
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

# --- Metric Schemas ---
class MetricBase(BaseModel):
    cpu_usage: float = Field(..., ge=0, le=100, example=45.2)
    ram_usage: float = Field(..., ge=0, le=100, example=62.8)
    disk_io: float = Field(..., ge=0, example=45.5)
    network_latency: float = Field(..., ge=0, example=12.4)
    error_log_count: int = Field(..., ge=0, example=0)
    temperature: float = Field(..., ge=0, example=52.4)
    uptime_hours: float = Field(..., ge=0, example=124.5)

class MetricCreate(MetricBase):
    server_id: str

class MetricResponse(MetricBase):
    id: int
    server_id: str
    anomaly_score: Optional[float] = None
    failure_probability: Optional[float] = None
    predicted_state: Optional[str] = None
    predicted_type: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True

# --- Prediction Requests/Responses ---
class PredictionRequest(MetricBase):
    pass

class PredictionResponse(BaseModel):
    anomaly_score: float
    is_anomaly: bool
    failure_probability: float
    state_code: int
    predicted_state: str
    predicted_type: str

# --- Alert Schemas ---
class AlertBase(BaseModel):
    server_id: str
    severity: str # INFO, WARNING, CRITICAL
    message: str
    anomaly_score: Optional[float] = None
    recommended_action: Optional[str] = None

class AlertResponse(AlertBase):
    id: int
    resolved: bool
    timestamp: datetime

    class Config:
        from_attributes = True

# --- Alert Config Schemas ---
class AlertConfigSchema(BaseModel):
    cpu_limit: float = Field(80.0, ge=0, le=100)
    ram_limit: float = Field(85.0, ge=0, le=100)
    temp_limit: float = Field(80.0, ge=0)
    latency_limit: float = Field(300.0, ge=0)
    errors_limit: int = Field(5, ge=0)

    class Config:
        from_attributes = True

# --- Self Healing Schemas ---
class SelfHealingLogResponse(BaseModel):
    id: int
    server_id: str
    action: str
    status: str
    timestamp: datetime

    class Config:
        from_attributes = True
