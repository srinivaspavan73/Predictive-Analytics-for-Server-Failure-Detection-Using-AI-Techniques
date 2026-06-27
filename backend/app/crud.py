from sqlalchemy.orm import Session
from sqlalchemy import desc
from datetime import datetime, timedelta
from app import models, schemas

# --- Servers ---
def get_servers(db: Session):
    return db.query(models.Server).all()

def get_server(db: Session, server_id: str):
    return db.query(models.Server).filter(models.Server.id == server_id).first()

def create_server(db: Session, server: schemas.ServerCreate):
    db_server = models.Server(id=server.id, name=server.name, status="Healthy")
    db.add(db_server)
    db.commit()
    db.refresh(db_server)
    return db_server

def update_server_status(db: Session, server_id: str, status: str):
    db_server = get_server(db, server_id)
    if db_server:
        db_server.status = status
        db.commit()
        db.refresh(db_server)
    return db_server

def delete_server(db: Session, server_id: str):
    db_server = get_server(db, server_id)
    if db_server:
        db.delete(db_server)
        db.commit()
        return True
    return False

# --- Metrics ---
def create_metric(db: Session, metric: schemas.MetricCreate, prediction: dict):
    db_metric = models.Metric(
        server_id=metric.server_id,
        cpu_usage=metric.cpu_usage,
        ram_usage=metric.ram_usage,
        disk_io=metric.disk_io,
        network_latency=metric.network_latency,
        error_log_count=metric.error_log_count,
        temperature=metric.temperature,
        uptime_hours=metric.uptime_hours,
        anomaly_score=prediction.get("anomaly_score"),
        failure_probability=prediction.get("failure_probability"),
        predicted_state=prediction.get("predicted_state"),
        predicted_type=prediction.get("predicted_type"),
        timestamp=datetime.utcnow()
    )
    db.add(db_metric)
    db.commit()
    db.refresh(db_metric)
    return db_metric

def get_latest_metrics(db: Session, server_id: str, limit: int = 100):
    return db.query(models.Metric)\
        .filter(models.Metric.server_id == server_id)\
        .order_by(desc(models.Metric.timestamp))\
        .limit(limit)\
        .all()[::-1] # Order chronologically for charts

def get_all_latest_metrics(db: Session):
    """Gets the single latest metric row for all servers"""
    servers = get_servers(db)
    latest = {}
    for s in servers:
        row = db.query(models.Metric)\
            .filter(models.Metric.server_id == s.id)\
            .order_by(desc(models.Metric.timestamp))\
            .first()
        if row:
            latest[s.id] = row
    return latest

# --- Alerts ---
def get_active_alerts(db: Session):
    return db.query(models.Alert).filter(models.Alert.resolved == False).order_by(desc(models.Alert.timestamp)).all()

def get_all_alerts(db: Session, limit: int = 50):
    return db.query(models.Alert).order_by(desc(models.Alert.timestamp)).limit(limit).all()

def create_alert(db: Session, alert: schemas.AlertBase):
    db_alert = models.Alert(
        server_id=alert.server_id,
        severity=alert.severity,
        message=alert.message,
        anomaly_score=alert.anomaly_score,
        resolved=False,
        recommended_action=alert.recommended_action,
        timestamp=datetime.utcnow()
    )
    db.add(db_alert)
    db.commit()
    db.refresh(db_alert)
    return db_alert

def resolve_all_alerts_for_server(db: Session, server_id: str):
    alerts = db.query(models.Alert).filter(
        models.Alert.server_id == server_id,
        models.Alert.resolved == False
    ).all()
    for alert in alerts:
        alert.resolved = True
    db.commit()

# --- Alert Configuration ---
def get_alert_config(db: Session):
    config = db.query(models.AlertConfig).first()
    if not config:
        # Create default
        config = models.AlertConfig(
            cpu_limit=80.0,
            ram_limit=85.0,
            temp_limit=80.0,
            latency_limit=300.0,
            errors_limit=5
        )
        db.add(config)
        db.commit()
        db.refresh(config)
    return config

def update_alert_config(db: Session, new_config: schemas.AlertConfigSchema):
    config = get_alert_config(db)
    config.cpu_limit = new_config.cpu_limit
    config.ram_limit = new_config.ram_limit
    config.temp_limit = new_config.temp_limit
    config.latency_limit = new_config.latency_limit
    config.errors_limit = new_config.errors_limit
    db.commit()
    db.refresh(config)
    return config

# --- Self-Healing ---
def create_healing_log(db: Session, server_id: str, action: str, status: str):
    log = models.SelfHealingLog(
        server_id=server_id,
        action=action,
        status=status,
        timestamp=datetime.utcnow()
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log

def get_healing_logs(db: Session, limit: int = 30):
    return db.query(models.SelfHealingLog).order_by(desc(models.SelfHealingLog.timestamp)).limit(limit).all()

# --- Historical Aggregations ---
def get_historical_trends(db: Session, days: int = 7):
    cutoff = datetime.utcnow() - timedelta(days=days)
    # Query all metrics within the timeframe
    return db.query(models.Metric).filter(models.Metric.timestamp >= cutoff).all()
