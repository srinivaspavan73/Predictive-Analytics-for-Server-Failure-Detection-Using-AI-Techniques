# Aether Guard: AI-Powered Server Failure Analytics Dashboard

Aether Guard is a real-time server health monitoring and failure prediction system that utilizes Machine Learning to detect operational anomalies and forecast failures.

---

## Technical Architecture

- **Frontend**: React.js + Tailwind CSS + Recharts (time-series graphs, heatmaps, radial gauges)
- **Backend**: Python + FastAPI
- **ML Engine**: Scikit-learn (Isolation Forest for anomaly isolation + Random Forest Classifiers for state and type predictions)
- **Database**: PostgreSQL (fallback to SQLite locally) + Redis (fallback to RAM cache locally)
- **Deployment**: Docker / Docker Compose

---

## Standalone Local Development

### 1. Backend Service Setup

First, ensure you have Python 3.10+ (preferably 3.12.4) installed.

```bash
# Navigate to backend directory
cd backend

# Create a virtual environment
python -m venv .venv

# Activate virtual environment
# On Windows (PowerShell):
.venv\Scripts\Activate.ps1
# On Linux/macOS:
source .venv/bin/activate

# Install required python packages
pip install -r requirements.txt

# Run synthetic data generator & train ML models
python -m app.ml.train

# Start the FastAPI development server
python -m uvicorn app.main:app --reload
```

The API documentation will be available at `http://127.0.0.1:8000/docs`.

### 2. Frontend Dashboard Setup

Ensure you have Node.js 18+ installed.

```bash
# Navigate to frontend directory
cd frontend

# Install npm dependencies
npm install

# Run the Vite React development server
npm run dev
```

The Aether Guard dashboard will run locally at `http://localhost:5173`.

---

## Docker Compose Quickstart

For a single-command setup running PostgreSQL, Redis, FastAPI, and Nginx (frontend):

```bash
# Build and launch all containers
docker-compose up --build
```

- **Frontend Dashboard**: `http://localhost:3000`
- **FastAPI API Documentation**: `http://localhost:8000/docs`
- **PostgreSQL Database**: Port `5432`
- **Redis Cache**: Port `6379`

---

## Project Walkthrough & Verification

1. **Dashboard Metrics**: Toggle between the 5 simulated servers. Metrics refresh dynamically every 5 seconds.
2. **AI Failure Predictions**: Review the 30-minute, 1-hour, and 4-hour forecasts.
3. **What-If Simulator**: Navigate to the Failure Prediction tab and adjust metrics sliders to see the ML failure probability output update in real time.
4. **Self-Healing Loop**: If a server enters a critical degradation state (e.g., RAM leak or overheating), the system automatically triggers a corrective self-healing action and logs it in the audit feed.
5. **Log Analysis**: Drag and drop log files (or click "Load Demo Logs") to instantly highlight failure keywords and render a time-of-day incident heatmap.
6. **Reports Export**: Click "Export CSV Report" on the Historical tab to download raw historical metrics.
