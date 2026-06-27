import os
import joblib
import pandas as pd
import numpy as np

# Feature list
FEATURES = [
    "cpu_usage",
    "ram_usage",
    "disk_io",
    "network_latency",
    "error_log_count",
    "temperature",
    "uptime_hours"
]

class ServerFailurePredictor:
    def __init__(self):
        self.preprocessor = None
        self.iso_forest = None
        self.rf_state = None
        self.rf_type = None
        self.models_loaded = False
        self.load_models()

    def load_models(self):
        current_dir = os.path.dirname(os.path.abspath(__file__))
        models_dir = os.path.join(current_dir, "models")
        
        preprocessor_path = os.path.join(models_dir, "preprocessor.pkl")
        iso_forest_path = os.path.join(models_dir, "isolation_forest.pkl")
        rf_state_path = os.path.join(models_dir, "rf_state.pkl")
        rf_type_path = os.path.join(models_dir, "rf_type.pkl")
        
        if (os.path.exists(preprocessor_path) and 
            os.path.exists(iso_forest_path) and 
            os.path.exists(rf_state_path) and 
            os.path.exists(rf_type_path)):
            try:
                self.preprocessor = joblib.load(preprocessor_path)
                self.iso_forest = joblib.load(iso_forest_path)
                self.rf_state = joblib.load(rf_state_path)
                self.rf_type = joblib.load(rf_type_path)
                self.models_loaded = True
                print("ML models loaded successfully.")
            except Exception as e:
                print(f"Error loading ML models: {e}")
                self.models_loaded = False
        else:
            print("ML models not found. Please train them first.")
            self.models_loaded = False

    def predict_metrics(self, metrics: dict) -> dict:
        """
        Runs predictions on a single record of metrics.
        metrics: dict containing keys like cpu_usage, ram_usage, etc.
        """
        if not self.models_loaded:
            # Fallback mock prediction if models aren't trained/loaded yet
            return self._mock_predict(metrics)
            
        try:
            # Prepare input DataFrame
            input_df = pd.DataFrame([metrics])[FEATURES]
            
            # Preprocess
            input_scaled = self.preprocessor.transform(input_df)
            
            # Anomaly Detection (Isolation Forest)
            # decision_function returns anomaly score (negative = anomalous)
            anomaly_score = float(self.iso_forest.decision_function(input_scaled)[0])
            is_anomaly = bool(self.iso_forest.predict(input_scaled)[0] == -1)
            
            # State classification
            state_pred = int(self.rf_state.predict(input_scaled)[0])
            state_probs = self.rf_state.predict_proba(input_scaled)[0]
            
            # Failure probability = P(Warning) + P(Failure Imminent)
            # P(0) = state_probs[0], P(1) = state_probs[1], P(2) = state_probs[2]
            failure_prob = float(state_probs[1] + state_probs[2])
            
            # Failure Type classification
            type_pred = int(self.rf_type.predict(input_scaled)[0])
            type_labels = ["None", "Hardware", "Software", "Network"]
            predicted_type = type_labels[type_pred] if type_pred < len(type_labels) else "None"
            
            # Map state to human-readable label
            state_labels = ["Normal", "Warning", "Failure Imminent"]
            predicted_state = state_labels[state_pred]
            
            return {
                "anomaly_score": round(anomaly_score, 4),
                "is_anomaly": is_anomaly,
                "failure_probability": round(failure_prob * 100, 2), # 0-100%
                "state_code": state_pred,
                "predicted_state": predicted_state,
                "predicted_type": predicted_type
            }
        except Exception as e:
            print(f"Prediction failed, falling back to mock: {e}")
            return self._mock_predict(metrics)

    def forecast_metrics(self, history: list, current_metrics: dict) -> dict:
        """
        Computes 30m, 1h, and 4h forecasts based on metric trends.
        history: list of recent metrics dictionaries (e.g. past 10 minutes)
        current_metrics: dict of current metrics
        """
        forecasts = {}
        time_horizons = {"30m": 0.5, "1h": 1.0, "4h": 4.0}
        
        # If we don't have enough history to calculate trends, assume 0 slope
        slopes = {feat: 0.0 for feat in FEATURES if feat != "uptime_hours"}
        
        if len(history) >= 3:
            try:
                # Convert history to DataFrame
                df = pd.DataFrame(history)[FEATURES]
                # Calculate simple differences between consecutive entries
                diffs = df.diff().dropna()
                # Average rate of change per step (5 seconds per step)
                # Let's convert this to hourly rate (1 step = 5s, 720 steps = 1 hour)
                # For safety, let's cap extreme slopes
                for feat in slopes.keys():
                    avg_diff = float(diffs[feat].mean()) if not diffs[feat].empty else 0.0
                    hourly_rate = avg_diff * 720
                    
                    # Cap rates to avoid infinite explosion
                    if feat == "ram_usage":
                        # Max RAM increase of 30% per hour, min -30%
                        slopes[feat] = max(-30.0, min(hourly_rate, 30.0))
                    elif feat == "cpu_usage":
                        slopes[feat] = max(-50.0, min(hourly_rate, 50.0))
                    elif feat == "temperature":
                        slopes[feat] = max(-20.0, min(hourly_rate, 20.0))
                    elif feat == "network_latency":
                        slopes[feat] = max(-200.0, min(hourly_rate, 200.0))
                    else:
                        slopes[feat] = max(-100.0, min(hourly_rate, 100.0))
            except Exception as e:
                print(f"Error calculating trends: {e}")
                
        # Run prediction for each horizon
        for name, hours in time_horizons.items():
            projected = {}
            for feat in FEATURES:
                if feat == "uptime_hours":
                    projected[feat] = current_metrics[feat] + hours
                else:
                    # project: val + slope * hours
                    projected_val = current_metrics[feat] + slopes.get(feat, 0.0) * hours
                    # Bound values to valid physical limits
                    if feat in ["cpu_usage", "ram_usage"]:
                        projected_val = max(0.0, min(projected_val, 100.0))
                    elif feat == "temperature":
                        projected_val = max(20.0, min(projected_val, 110.0))
                    elif feat == "network_latency":
                        projected_val = max(1.0, min(projected_val, 1500.0))
                    elif feat == "error_log_count":
                        projected_val = max(0.0, min(projected_val, 50.0))
                    elif feat == "disk_io":
                        projected_val = max(0.0, min(projected_val, 600.0))
                    projected[feat] = projected_val
            
            # Predict on projected metrics
            pred = self.predict_metrics(projected)
            forecasts[name] = {
                "failure_probability": pred["failure_probability"],
                "predicted_state": pred["predicted_state"],
                "predicted_type": pred["predicted_type"],
                "projected_metrics": {k: round(v, 2) for k, v in projected.items()}
            }
            
        return forecasts

    def _mock_predict(self, metrics: dict) -> dict:
        """
        Simple threshold-based fallback if ML models are not yet trained.
        """
        cpu = metrics.get("cpu_usage", 30)
        ram = metrics.get("ram_usage", 40)
        temp = metrics.get("temperature", 50)
        latency = metrics.get("network_latency", 15)
        errors = metrics.get("error_log_count", 0)
        
        # Calculate heuristics
        anomaly_score = 0.5
        is_anomaly = False
        failure_prob = 1.0
        state_code = 0
        predicted_state = "Normal"
        predicted_type = "None"
        
        # Check warnings
        if cpu > 85 or ram > 90 or temp > 85 or latency > 400 or errors > 8:
            state_code = 2
            predicted_state = "Failure Imminent"
            failure_prob = 85.0 + (cpu * 0.1)
            is_anomaly = True
            anomaly_score = -0.35
            
            # Determine type
            if temp > 85 or cpu > 90:
                predicted_type = "Hardware"
            elif ram > 90:
                predicted_type = "Software"
            else:
                predicted_type = "Network"
        elif cpu > 70 or ram > 75 or temp > 70 or latency > 150 or errors > 3:
            state_code = 1
            predicted_state = "Warning"
            failure_prob = 40.0 + (ram * 0.2)
            is_anomaly = True
            anomaly_score = -0.15
            
            if temp > 70 or cpu > 75:
                predicted_type = "Hardware"
            elif ram > 75:
                predicted_type = "Software"
            else:
                predicted_type = "Network"
        else:
            # normal ranges
            failure_prob = (cpu * 0.1) + (ram * 0.1) + (temp * 0.1)
            
        return {
            "anomaly_score": round(anomaly_score, 4),
            "is_anomaly": is_anomaly,
            "failure_probability": round(min(failure_prob, 100.0), 2),
            "state_code": state_code,
            "predicted_state": predicted_state,
            "predicted_type": predicted_type
        }
