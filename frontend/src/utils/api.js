// Determine backend API host dynamically so it works out-of-the-box in local networks
const API_HOST = window.location.hostname === 'localhost' ? 'http://127.0.0.1:8000' : `http://${window.location.hostname}:8000`;
const BASE_URL = `${API_HOST}/api`;

export const getReportDownloadUrl = (days = 7) => {
  return `${BASE_URL}/reports/summary?days=${days}`;
};

export const api = {
  // Servers
  getServers: async () => {
    const res = await fetch(`${BASE_URL}/servers`);
    if (!res.ok) throw new Error("Failed to fetch servers list.");
    return res.json();
  },
  
  addServer: async (id, name) => {
    const res = await fetch(`${BASE_URL}/servers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, name })
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.detail || "Failed to add server.");
    }
    return res.json();
  },

  deleteServer: async (serverId) => {
    const res = await fetch(`${BASE_URL}/servers/${serverId}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error("Failed to decommission server.");
    return res.json();
  },

  // Metrics
  getServerMetrics: async (serverId, limit = 60) => {
    const res = await fetch(`${BASE_URL}/metrics/${serverId}?limit=${limit}`);
    if (!res.ok) throw new Error("Failed to fetch metrics.");
    return res.json();
  },

  // ML Predict (Simulator)
  runPredict: async (metrics) => {
    const res = await fetch(`${BASE_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(metrics)
    });
    if (!res.ok) throw new Error("ML prediction failed.");
    return res.json();
  },

  // Alerts
  getAlerts: async (activeOnly = true) => {
    const res = await fetch(`${BASE_URL}/alerts?active_only=${activeOnly}`);
    if (!res.ok) throw new Error("Failed to fetch alerts.");
    return res.json();
  },

  // Alert Config
  getAlertConfig: async () => {
    const res = await fetch(`${BASE_URL}/alerts/config`);
    if (!res.ok) throw new Error("Failed to fetch alert configurations.");
    return res.json();
  },

  updateAlertConfig: async (config) => {
    const res = await fetch(`${BASE_URL}/alerts/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    if (!res.ok) throw new Error("Failed to update alert configurations.");
    return res.json();
  },

  // Self Healing Logs
  getHealingLogs: async (limit = 20) => {
    const res = await fetch(`${BASE_URL}/healing/logs?limit=${limit}`);
    if (!res.ok) throw new Error("Failed to fetch self-healing records.");
    return res.json();
  },

  // Admin Model Retraining
  retrainModels: async () => {
    const res = await fetch(`${BASE_URL}/admin/retrain`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error("Failed to queue model retraining.");
    return res.json();
  },

  // Admin Model Stats
  getModelStats: async () => {
    const res = await fetch(`${BASE_URL}/admin/model-stats`);
    if (!res.ok) throw new Error("Failed to fetch model statistics.");
    return res.json();
  },

  // Log File Upload
  analyzeLogFile: async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    
    const res = await fetch(`${BASE_URL}/logs/analyze`, {
      method: 'POST',
      body: formData
    });
    if (!res.ok) throw new Error("Log analysis failed.");
    return res.json();
  }
};
