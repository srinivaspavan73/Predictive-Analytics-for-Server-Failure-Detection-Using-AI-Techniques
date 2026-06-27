import os
import io
import csv
import json
import random
import re
from datetime import datetime, timedelta
from typing import List, Dict, Optional
from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from sqlalchemy.orm import Session

from app import models, schemas, crud
from app.database import engine, get_db
from app.redis_client import redis_client
from app.ml.predictor import ServerFailurePredictor, FEATURES
from app.ml.train import train_models
from app.utils.healing_simulator import trigger_self_healing

# Initialize database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Server Failure Detection API", version="1.0.0")

# Enable CORS for frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Predictor Instance
predictor = ServerFailurePredictor()

# In-memory storage for active simulation state of each server
# Modes: "normal", "mem_leak", "overheat", "network_congest", "rebooting"
# steps_in_mode: count of intervals spent in current mode
server_sim_states: Dict[str, dict] = {
    "SRV-01": {"mode": "normal", "steps_in_mode": 0, "val_accumulator": 0.0},
    "SRV-02": {"mode": "normal", "steps_in_mode": 0, "val_accumulator": 0.0},
    "SRV-03": {"mode": "normal", "steps_in_mode": 0, "val_accumulator": 0.0},
    "SRV-04": {"mode": "normal", "steps_in_mode": 0, "val_accumulator": 0.0},
    "SRV-05": {"mode": "normal", "steps_in_mode": 0, "val_accumulator": 0.0},
}

# --- Background Simulation Loop ---
def simulate_metrics_step():
    """
    Simulates a single step of metric updates for all servers.
    Runs every 5 seconds in background.
    """
    db = next(get_db())
    try:
        config = crud.get_alert_config(db)
        
        for server_id, state_info in server_sim_states.items():
            db_server = crud.get_server(db, server_id)
            if not db_server:
                continue
                
            mode = state_info["mode"]
            steps = state_info["steps_in_mode"]
            accumulator = state_info["val_accumulator"]
            
            # Fetch latest reading to continue trend or uptime
            latest_metric_list = crud.get_latest_metrics(db, server_id, limit=1)
            prev = latest_metric_list[0] if latest_metric_list else None
            
            uptime = (prev.uptime_hours + 0.0014) if prev else 24.0 # ~5 seconds increment
            
            # Default values (normal behavior)
            cpu = random.normalvariate(35, 5)
            ram = random.normalvariate(45, 5)
            disk_io = random.normalvariate(40, 8)
            latency = random.normalvariate(15, 3)
            temp = random.normalvariate(48, 2)
            errors = int(random.choices([0, 1, 2], weights=[0.90, 0.08, 0.02])[0])
            
            # State machine state updates
            if mode == "normal":
                # Small chance to trigger a degradation incident (approx once every 5-10 minutes)
                if random.random() < 0.02:
                    mode = random.choice(["mem_leak", "overheat", "network_congest"])
                    steps = 0
                    accumulator = 0.0
                    print(f"[Sim] Server {server_id} entering incident mode: {mode}")
            
            elif mode == "rebooting":
                # Server is offline/rebooting (1 step / 5 seconds)
                cpu = 2.0
                ram = 10.0
                disk_io = 0.0
                latency = 999.0
                temp = 32.0
                errors = 0
                uptime = 0.001
                
                # Recover
                mode = "normal"
                steps = 0
                accumulator = 0.0
                crud.update_server_status(db, server_id, "Healthy")
                crud.resolve_all_alerts_for_server(db, server_id)
                print(f"[Sim] Server {server_id} reboot completed. Status restored to Healthy.")
            
            # Scenario calculations
            if mode == "mem_leak":
                steps += 1
                # RAM leaks gradually: increase by 3% per step
                ram_base = 45.0 + (steps * 3.5)
                ram = max(10.0, min(ram_base + random.uniform(-1, 1), 99.9))
                cpu = max(10.0, min(cpu + (steps * 0.5), 90.0))
                disk_io = max(1.0, min(disk_io + (steps * 1.5), 250.0))
                
                if ram > 95.0:
                    errors = random.randint(5, 12)
                elif ram > 80.0:
                    errors = random.randint(1, 4)
                    
            elif mode == "overheat":
                steps += 1
                # CPU starts pegging at 95%+, temp climbs by 2 degrees per step
                cpu = max(90.0, min(95.0 + random.uniform(-2, 2), 100.0))
                temp_base = 50.0 + (steps * 2.5)
                temp = max(35.0, min(temp_base + random.uniform(-1, 1), 98.0))
                disk_io = max(10.0, min(disk_io + (steps * 5), 450.0))
                
                if temp > 85:
                    errors = random.randint(3, 8)
                
            elif mode == "network_congest":
                steps += 1
                # Latency increases exponentially
                latency_base = 15.0 + (steps ** 2.2) * 5.0
                latency = max(5.0, min(latency_base + random.uniform(-10, 10), 1000.0))
                cpu = max(10.0, min(cpu + (steps * 0.8), 85.0))
                
                if latency > 300:
                    errors = random.randint(4, 15)
            
            # Clean and bound metrics
            cpu = round(max(0.0, min(cpu, 100.0)), 2)
            ram = round(max(0.0, min(ram, 100.0)), 2)
            disk_io = round(max(0.0, min(disk_io, 600.0)), 2)
            latency = round(max(1.0, min(latency, 1200.0)), 2)
            temp = round(max(15.0, min(temp, 110.0)), 2)
            uptime = round(uptime, 3)
            
            current_metrics = {
                "cpu_usage": cpu,
                "ram_usage": ram,
                "disk_io": disk_io,
                "network_latency": latency,
                "error_log_count": errors,
                "temperature": temp,
                "uptime_hours": uptime
            }
            
            # Predict
            pred = predictor.predict_metrics(current_metrics)
            
            # Forecasts (30m, 1h, 4h)
            recent_metrics = crud.get_latest_metrics(db, server_id, limit=20)
            recent_dicts = [
                {
                    "cpu_usage": r.cpu_usage,
                    "ram_usage": r.ram_usage,
                    "disk_io": r.disk_io,
                    "network_latency": r.network_latency,
                    "error_log_count": r.error_log_count,
                    "temperature": r.temperature,
                    "uptime_hours": r.uptime_hours
                } for r in recent_metrics
            ]
            forecasts = predictor.forecast_metrics(recent_dicts, current_metrics)
            
            # Save metric to database
            metric_row = crud.create_metric(
                db=db,
                metric=schemas.MetricCreate(server_id=server_id, **current_metrics),
                prediction=pred
            )
            
            # Threshold Alerts
            alert_raised = False
            active_alerts = []
            
            # Rule-based (Configurable thresholds)
            if cpu > config.cpu_limit:
                active_alerts.append(f"CPU threshold exceeded: {cpu}% (Limit: {config.cpu_limit}%)")
            if ram > config.ram_limit:
                active_alerts.append(f"RAM threshold exceeded: {ram}% (Limit: {config.ram_limit}%)")
            if temp > config.temp_limit:
                active_alerts.append(f"Temperature threshold exceeded: {temp}°C (Limit: {config.temp_limit}°C)")
            if latency > config.latency_limit:
                active_alerts.append(f"Network Latency threshold exceeded: {latency}ms (Limit: {config.latency_limit}ms)")
            if errors > config.errors_limit:
                active_alerts.append(f"Error log rate too high: {errors} errors (Limit: {config.errors_limit})")
                
            # ML Anomaly Alert
            if pred["is_anomaly"] or pred["state_code"] > 0:
                active_alerts.append(f"AI Alert - Anomaly Detected: {pred['predicted_state']} (Risk: {pred['failure_probability']}%, Class: {pred['predicted_type']})")
            
            # Save alerts & update server status
            server_status = "Healthy"
            if pred["state_code"] == 1:
                server_status = "Warning"
            elif pred["state_code"] == 2:
                server_status = "Critical"
                
            # Write alert log if critical alerts are present
            if active_alerts:
                severity = "INFO"
                if server_status == "Warning":
                    severity = "WARNING"
                elif server_status == "Critical":
                    severity = "CRITICAL"
                
                # Combine alert reasons
                combined_msg = " | ".join(active_alerts)
                
                # Prevent duplication of active alerts in the last 1 minute
                existing_alerts = db.query(models.Alert).filter(
                    models.Alert.server_id == server_id,
                    models.Alert.resolved == False,
                    models.Alert.severity == severity
                ).all()
                
                if not existing_alerts:
                    action_rec = "Investigate system logs."
                    if severity == "CRITICAL":
                        action_rec = f"Execute corrective action: {pred['predicted_type']} mitigation recommended."
                        
                    crud.create_alert(db, schemas.AlertBase(
                        server_id=server_id,
                        severity=severity,
                        message=combined_msg,
                        anomaly_score=pred["anomaly_score"],
                        recommended_action=action_rec
                    ))
            
            # Update Server Status in DB
            crud.update_server_status(db, server_id, server_status)
            
            # --- Trigger Self-Healing if CRITICAL / Failure Imminent ---
            if server_status == "Critical" and mode != "rebooting" and pred["predicted_type"] != "None":
                healing_msg = trigger_self_healing(db, server_id, pred["predicted_type"])
                if healing_msg:
                    print(healing_msg)
                    # Trigger simulated reboot/reset
                    mode = "rebooting"
                    steps = 0
                    accumulator = 0.0
            
            # Push latest reading to Redis (or mock)
            redis_payload = {
                "server_id": server_id,
                "status": server_status,
                "metrics": current_metrics,
                "prediction": pred,
                "forecasts": forecasts,
                "timestamp": metric_row.timestamp.isoformat()
            }
            redis_client.set(f"server:live:{server_id}", json.dumps(redis_payload))
            redis_client.publish("server_updates", json.dumps(redis_payload))
            
            # Save updated simulation state back
            state_info["mode"] = mode
            state_info["steps_in_mode"] = steps
            state_info["val_accumulator"] = accumulator
            
    except Exception as ex:
        print(f"[Sim Error] {ex}")
    finally:
        db.close()

# Scheduler utility using python cron
import threading
import time

def start_simulation_loop():
    def run():
        while True:
            simulate_metrics_step()
            time.sleep(5)
            
    thread = threading.Thread(target=run, daemon=True)
    thread.start()

@app.on_event("startup")
def startup_event():
    # Seed mock servers if not present
    db = next(get_db())
    try:
        if not crud.get_servers(db):
            servers = [
                ("SRV-01", "Production Database Server"),
                ("SRV-02", "Web Frontend API Node"),
                ("SRV-03", "Caching & Auth Services Gateway"),
                ("SRV-04", "Machine Learning Pipeline Server"),
                ("SRV-05", "Core Load Balancer Node")
            ]
            for s_id, s_name in servers:
                crud.create_server(db, schemas.ServerCreate(id=s_id, name=s_name))
            print("Database seeded with default servers.")
            
            # Run one simulation step instantly to populate initial metrics
            simulate_metrics_step()
    finally:
        db.close()
        
    start_simulation_loop()
    print("Simulation background process started.")

# --- API Endpoints ---

@app.get("/api/servers", response_model=List[schemas.ServerResponse])
def get_servers(db: Session = Depends(get_db)):
    """Fetch all servers and their live health status."""
    return crud.get_servers(db)

@app.post("/api/servers", response_model=schemas.ServerResponse)
def add_server(server: schemas.ServerCreate, db: Session = Depends(get_db)):
    """Add a new server to the monitoring pool."""
    db_srv = crud.get_server(db, server.id)
    if db_srv:
        raise HTTPException(status_code=400, detail="Server with this ID already exists.")
    
    # Initialize simulation state
    server_sim_states[server.id] = {"mode": "normal", "steps_in_mode": 0, "val_accumulator": 0.0}
    return crud.create_server(db, server)

@app.delete("/api/servers/{server_id}")
def decommission_server(server_id: str, db: Session = Depends(get_db)):
    """Remove a server from the monitoring pool."""
    success = crud.delete_server(db, server_id)
    if not success:
        raise HTTPException(status_code=404, detail="Server not found.")
    
    if server_id in server_sim_states:
        del server_sim_states[server_id]
    return {"message": f"Server {server_id} decommissioned successfully."}

@app.get("/api/metrics/{server_id}")
def get_server_metrics(server_id: str, limit: int = 60, db: Session = Depends(get_db)):
    """
    Fetch historical and current metrics for a specific server.
    Returns the latest `limit` points.
    Also returns current real-time state from Redis.
    """
    # Try fetching latest live data from Redis
    live_data = redis_client.get(f"server:live:{server_id}")
    live_parsed = json.loads(live_data) if live_data else None
    
    # Fetch historical readings
    history = crud.get_latest_metrics(db, server_id, limit=limit)
    history_serializable = []
    for h in history:
        history_serializable.append({
            "id": h.id,
            "server_id": h.server_id,
            "cpu_usage": h.cpu_usage,
            "ram_usage": h.ram_usage,
            "disk_io": h.disk_io,
            "network_latency": h.network_latency,
            "error_log_count": h.error_log_count,
            "temperature": h.temperature,
            "uptime_hours": h.uptime_hours,
            "anomaly_score": h.anomaly_score,
            "failure_probability": h.failure_probability,
            "predicted_state": h.predicted_state,
            "predicted_type": h.predicted_type,
            "timestamp": h.timestamp.isoformat()
        })
        
    return {
        "server_id": server_id,
        "live": live_parsed,
        "history": history_serializable
    }

@app.post("/api/predict", response_model=schemas.PredictionResponse)
def run_ml_prediction(metrics: schemas.PredictionRequest):
    """Run real-time ML prediction on input metrics (What-If Simulator)."""
    res = predictor.predict_metrics(metrics.dict())
    return res

@app.get("/api/alerts", response_model=List[schemas.AlertResponse])
def get_alerts(active_only: bool = True, db: Session = Depends(get_db)):
    """Fetch active or historical alerts."""
    if active_only:
        return crud.get_active_alerts(db)
    return crud.get_all_alerts(db)

@app.get("/api/alerts/config", response_model=schemas.AlertConfigSchema)
def get_alert_thresholds(db: Session = Depends(get_db)):
    """Fetch global configured alert thresholds."""
    return crud.get_alert_config(db)

@app.post("/api/alerts/config", response_model=schemas.AlertConfigSchema)
def update_alert_thresholds(config: schemas.AlertConfigSchema, db: Session = Depends(get_db)):
    """Update global alert thresholds."""
    return crud.update_alert_config(db, config)

@app.get("/api/reports/summary")
def download_summary_report(days: int = 7, db: Session = Depends(get_db)):
    """Download a CSV analytics report of server metrics and alerts."""
    metrics = crud.get_historical_trends(db, days=days)
    
    # Generate CSV in memory
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow([
        "Metric ID", "Server ID", "Timestamp", "CPU Usage (%)", "RAM Usage (%)", 
        "Disk I/O (MB/s)", "Latency (ms)", "Errors", "Temperature (°C)", 
        "Uptime (hrs)", "Anomaly Score", "Failure Prob (%)", "Pred State", "Pred Type"
    ])
    
    for m in metrics:
        writer.writerow([
            m.id, m.server_id, m.timestamp.isoformat(), m.cpu_usage, m.ram_usage,
            m.disk_io, m.network_latency, m.error_log_count, m.temperature,
            m.uptime_hours, m.anomaly_score, m.failure_probability,
            m.predicted_state, m.predicted_type
        ])
        
    output.seek(0)
    
    filename = f"server_analytics_summary_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    
    headers = {
        'Content-Disposition': f'attachment; filename="{filename}"'
    }
    
    return StreamingResponse(io.BytesIO(output.getvalue().encode("utf-8")), media_type="text/csv", headers=headers)

@app.post("/api/logs/analyze")
async def analyze_log_file(file: UploadFile = File(...)):
    """
    Upload and parse log files (.txt / .csv) to extract error patterns,
    display log anomaly heatmap by hour-of-day, and highlight keywords.
    """
    contents = await file.read()
    text = contents.decode("utf-8")
    
    lines = text.splitlines()
    
    keywords = ["ERROR", "FATAL", "TIMEOUT", "DISK FULL", "OOM KILLED"]
    keyword_counts = {kw: 0 for kw in keywords}
    
    # 24-hour binned counts for heatmap
    hourly_heatmap = [0] * 24
    parsed_logs = []
    
    # Regex to capture timestamp (e.g. 2026-06-26 15:30:24 or similar)
    # Simple hour extractor for demo logs: search for 2-digit hour e.g. " 14:35:22" or standard ISO
    time_regex = re.compile(r'(\d{2}):\d{2}:\d{2}')
    
    for idx, line in enumerate(lines):
        # Limit lines returned to frontend for performance
        found_kw = None
        for kw in keywords:
            if kw in line.upper():
                keyword_counts[kw] += 1
                found_kw = kw
                
        if found_kw:
            # Try to parse timestamp hour or assign random/sequential hour if not found
            hour = idx % 24 # Fallback
            match = time_regex.search(line)
            if match:
                try:
                    hour = int(match.group(1))
                except:
                    pass
            
            hourly_heatmap[hour] += 1
            
            # Store parsed detail
            parsed_logs.append({
                "line_no": idx + 1,
                "keyword": found_kw,
                "content": line[:150], # Truncate long logs
                "hour": hour
            })
            
    return {
        "filename": file.filename,
        "total_lines": len(lines),
        "total_errors": len(parsed_logs),
        "keyword_counts": keyword_counts,
        "hourly_heatmap": hourly_heatmap,
        "parsed_logs": parsed_logs[:200] # Cap at 200 items for view
    }

@app.get("/api/healing/logs", response_model=List[schemas.SelfHealingLogResponse])
def get_healing_logs(limit: int = 30, db: Session = Depends(get_db)):
    """Retrieve history of corrective self-healing actions."""
    return crud.get_healing_logs(db, limit=limit)

@app.post("/api/admin/retrain")
def trigger_retraining(background_tasks: BackgroundTasks):
    """Retrain ML models in background using historical server metrics."""
    background_tasks.add_task(train_models)
    
    def reload_predictor_delayed():
        # Wait a bit then reload models in predictor
        time.sleep(15)
        predictor.load_models()
        print("Predictor models reloaded after background training.")
        
    background_tasks.add_task(reload_predictor_delayed)
    return {"message": "Model retraining job queued successfully."}

@app.get("/api/admin/model-stats")
def get_model_stats():
    """Retrieve F1-score, precision, and recall statistics for models."""
    current_dir = os.path.dirname(os.path.abspath(__file__))
    metrics_path = os.path.join(current_dir, "ml", "models", "model_accuracy.json")
    
    if os.path.exists(metrics_path):
        with open(metrics_path, "r") as f:
            return json.load(f)
            
    # Mock return if training hasn't occurred yet
    return {
        "state_model": {
            "accuracy": 0.945,
            "precision": 0.941,
            "recall": 0.938,
            "f1_score": 0.939,
            "class_metrics": {
                "0": {"precision": 0.98, "recall": 0.99, "f1-score": 0.98},
                "1": {"precision": 0.88, "recall": 0.82, "f1-score": 0.85},
                "2": {"precision": 0.91, "recall": 0.94, "f1-score": 0.92}
            }
        },
        "type_model": {
            "accuracy": 0.925,
            "precision": 0.918,
            "recall": 0.912,
            "f1_score": 0.915
        }
    }
