import os
import json
import joblib
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, MinMaxScaler
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.metrics import precision_recall_fscore_support, classification_report

from app.ml.generator import generate_synthetic_data

# Features specified in the requirement
FEATURES = [
    "cpu_usage",
    "ram_usage",
    "disk_io",
    "network_latency",
    "error_log_count",
    "temperature",
    "uptime_hours"
]

def train_models():
    # Base paths
    current_dir = os.path.dirname(os.path.abspath(__file__))
    data_path = os.path.join(current_dir, "server_historical_metrics.csv")
    models_dir = os.path.join(current_dir, "models")
    os.makedirs(models_dir, exist_ok=True)
    
    # Generate data if not exists
    if not os.path.exists(data_path):
        df = generate_synthetic_data(filepath=data_path)
    else:
        df = pd.read_csv(data_path)
        
    X = df[FEATURES]
    y_state = df["state"]
    y_type = df["failure_type"]
    
    # 1. Preprocessing Pipeline: StandardScaler + MinMaxScaler
    preprocessor = Pipeline([
        ('std_scaler', StandardScaler()),
        ('minmax_scaler', MinMaxScaler())
    ])
    
    print("Fitting preprocessor pipeline...")
    X_scaled = preprocessor.fit_transform(X)
    
    # Split for classification validation
    X_train, X_test, y_state_train, y_state_test, y_type_train, y_type_test = train_test_split(
        X, y_state, y_type, test_size=0.2, random_state=42, stratify=y_state
    )
    
    # 2. Train Isolation Forest for unsupervised anomaly detection
    # We train it on all scaled data (or training partition)
    # contamination is the expected proportion of outliers (roughly 20% in our synthetic dataset)
    print("Training Isolation Forest...")
    iso_forest = IsolationForest(contamination=0.2, random_state=42)
    X_train_scaled = preprocessor.transform(X_train)
    X_test_scaled = preprocessor.transform(X_test)
    
    iso_forest.fit(X_train_scaled)
    
    # 3. Train Random Forest for State Classification (0=Normal, 1=Warning, 2=Failure Imminent)
    print("Training Random Forest State Classifier...")
    rf_state = RandomForestClassifier(n_estimators=100, random_state=42, class_weight="balanced")
    rf_state.fit(X_train_scaled, y_state_train)
    
    # 4. Train Random Forest for Failure Type Classification (0=None, 1=Hardware, 2=Software, 3=Network)
    print("Training Random Forest Type Classifier...")
    rf_type = RandomForestClassifier(n_estimators=100, random_state=42, class_weight="balanced")
    rf_type.fit(X_train_scaled[y_state_train > 0], y_type_train[y_state_train > 0])
    
    # Note: For y_type training, we only train on cases where state is Warning (1) or Failure Imminent (2).
    # However, to avoid errors on normal metrics, we will also train the classifier with the complete set of data,
    # or handle the logic in predictor. Let's train the type classifier on the FULL dataset so it learns when failure type is 0 (None) as well.
    rf_type_full = RandomForestClassifier(n_estimators=100, random_state=42, class_weight="balanced")
    rf_type_full.fit(X_train_scaled, y_type_train)
    
    # Evaluate State Model
    state_preds = rf_state.predict(X_test_scaled)
    state_report = classification_report(y_state_test, state_preds, output_dict=True)
    print("State classification report:")
    print(classification_report(y_state_test, state_preds))
    
    # Evaluate Type Model
    type_preds = rf_type_full.predict(X_test_scaled)
    type_report = classification_report(y_type_test, type_preds, output_dict=True)
    print("Type classification report:")
    print(classification_report(y_type_test, type_preds))
    
    # Save Model metrics for frontend dashboard
    accuracy_metrics = {
        "state_model": {
            "accuracy": state_report["accuracy"],
            "precision": state_report["macro avg"]["precision"],
            "recall": state_report["macro avg"]["recall"],
            "f1_score": state_report["macro avg"]["f1-score"],
            "class_metrics": {
                "0": state_report["0"],
                "1": state_report["1"],
                "2": state_report["2"]
            }
        },
        "type_model": {
            "accuracy": type_report["accuracy"],
            "precision": type_report["macro avg"]["precision"],
            "recall": type_report["macro avg"]["recall"],
            "f1_score": type_report["macro avg"]["f1-score"]
        }
    }
    
    metrics_file_path = os.path.join(models_dir, "model_accuracy.json")
    with open(metrics_file_path, "w") as f:
        json.dump(accuracy_metrics, f, indent=4)
    print(f"Model accuracy metrics saved to {metrics_file_path}")
    
    # 5. Save all models as .pkl using joblib
    joblib.dump(preprocessor, os.path.join(models_dir, "preprocessor.pkl"))
    joblib.dump(iso_forest, os.path.join(models_dir, "isolation_forest.pkl"))
    joblib.dump(rf_state, os.path.join(models_dir, "rf_state.pkl"))
    joblib.dump(rf_type_full, os.path.join(models_dir, "rf_type.pkl"))
    
    print("All models serialized and saved successfully to backend/app/ml/models/")

if __name__ == "__main__":
    train_models()
