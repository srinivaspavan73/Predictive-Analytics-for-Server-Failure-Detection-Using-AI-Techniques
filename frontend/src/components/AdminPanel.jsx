import React from 'react';
import { 
  Settings, 
  Trash2, 
  Plus, 
  Cpu, 
  Percent, 
  Thermometer, 
  Signal, 
  CheckCircle2, 
  AlertTriangle,
  Play
} from 'lucide-react';
import { api } from '../utils/api';

const AdminPanel = ({ servers, onServersChange }) => {
  const [cpuLimit, setCpuLimit] = React.useState(80);
  const [ramLimit, setRamLimit] = React.useState(85);
  const [tempLimit, setTempLimit] = React.useState(80);
  const [latencyLimit, setLatencyLimit] = React.useState(300);
  const [errorsLimit, setErrorsLimit] = React.useState(5);
  
  const [newSrvId, setNewSrvId] = React.useState('');
  const [newSrvName, setNewSrvName] = React.useState('');
  const [submittingSrv, setSubmittingSrv] = React.useState(false);
  const [savingConfig, setSavingConfig] = React.useState(false);
  const [retraining, setRetraining] = React.useState(false);
  
  const [modelStats, setModelStats] = React.useState(null);
  
  React.useEffect(() => {
    loadConfig();
    loadModelStats();
  }, []);

  const loadConfig = async () => {
    try {
      const data = await api.getAlertConfig();
      setCpuLimit(data.cpu_limit);
      setRamLimit(data.ram_limit);
      setTempLimit(data.temp_limit);
      setLatencyLimit(data.latency_limit);
      setErrorsLimit(data.errors_limit);
    } catch (err) {
      console.error(err);
    }
  };

  const loadModelStats = async () => {
    try {
      const data = await api.getModelStats();
      setModelStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await api.updateAlertConfig({
        cpu_limit: parseFloat(cpuLimit),
        ram_limit: parseFloat(ramLimit),
        temp_limit: parseFloat(tempLimit),
        latency_limit: parseFloat(latencyLimit),
        errors_limit: parseInt(errorsLimit)
      });
      alert("Alert configurations updated successfully!");
    } catch (err) {
      alert("Failed to save alert configurations.");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAddServer = async (e) => {
    e.preventDefault();
    if (!newSrvId || !newSrvName) return;
    setSubmittingSrv(true);
    try {
      await api.addServer(newSrvId, newSrvName);
      setNewSrvId('');
      setNewSrvName('');
      // Trigger servers list reload in parent App
      onServersChange();
    } catch (err) {
      alert(err.message || "Failed to add server.");
    } finally {
      setSubmittingSrv(false);
    }
  };

  const handleDecommission = async (id) => {
    if (!window.confirm(`Are you sure you want to decommission and remove server ${id}?`)) return;
    try {
      await api.deleteServer(id);
      onServersChange();
    } catch (err) {
      alert("Failed to decommission server.");
    }
  };

  const handleRetrain = async () => {
    setRetraining(true);
    try {
      await api.retrainModels();
      alert("ML training job dispatched to background. Predictor will automatically reload new weights in 15 seconds.");
      setTimeout(loadModelStats, 16000);
    } catch (err) {
      alert("Failed to trigger ML retraining.");
    } finally {
      setRetraining(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Admin & Configuration Panel</h2>
        <p className="text-gray-400 text-sm mt-1">
          Adjust trigger thresholds, onboard or decommission active hardware nodes, and retrain ML predictors.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Threshold Adjuster */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-md font-semibold text-white mb-4 flex items-center gap-2">
              <Settings size={16} className="text-accentCyan" />
              Alert Limits (Metric Triggers)
            </h3>
            
            <form onSubmit={handleSaveConfig} className="space-y-4 text-xs font-semibold text-gray-300">
              <div className="space-y-1">
                <label className="flex justify-between">
                  <span>Max CPU Utilization (%)</span>
                  <span className="text-accentCyan">{cpuLimit}%</span>
                </label>
                <input 
                  type="range" min="10" max="100" 
                  value={cpuLimit} 
                  onChange={(e) => setCpuLimit(e.target.value)}
                  className="w-full accent-accentCyan h-1.5 bg-gray-950 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <label className="flex justify-between">
                  <span>Max RAM Utilization (%)</span>
                  <span className="text-accentCyan">{ramLimit}%</span>
                </label>
                <input 
                  type="range" min="10" max="100" 
                  value={ramLimit} 
                  onChange={(e) => setRamLimit(e.target.value)}
                  className="w-full accent-accentCyan h-1.5 bg-gray-950 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <label className="flex justify-between">
                  <span>Max CPU Temperature (°C)</span>
                  <span className="text-accentCyan">{tempLimit} °C</span>
                </label>
                <input 
                  type="range" min="40" max="100" 
                  value={tempLimit} 
                  onChange={(e) => setTempLimit(e.target.value)}
                  className="w-full accent-accentCyan h-1.5 bg-gray-950 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <label className="flex justify-between">
                  <span>Max Network Latency (ms)</span>
                  <span className="text-accentCyan">{latencyLimit} ms</span>
                </label>
                <input 
                  type="range" min="50" max="1000" step="10"
                  value={latencyLimit} 
                  onChange={(e) => setLatencyLimit(e.target.value)}
                  className="w-full accent-accentCyan h-1.5 bg-gray-950 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <label className="flex justify-between">
                  <span>Max Error Logs / interval</span>
                  <span className="text-accentCyan">{errorsLimit} errors</span>
                </label>
                <input 
                  type="range" min="1" max="25" 
                  value={errorsLimit} 
                  onChange={(e) => setErrorsLimit(e.target.value)}
                  className="w-full accent-accentCyan h-1.5 bg-gray-950 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <button 
                type="submit"
                disabled={savingConfig}
                className="w-full mt-4 py-2.5 bg-gradient-to-tr from-accentCyan to-accentBlue hover:from-accentCyan/90 hover:to-accentBlue/90 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 rounded-xl text-xs font-bold text-white transition-all shadow-md glow-cyan"
              >
                {savingConfig ? "Saving configuration..." : "Save Config Thresholds"}
              </button>
            </form>
          </div>

          {/* Model Retraining block */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-md font-semibold text-white mb-2 flex items-center gap-2">
              <Cpu size={16} className="text-accentGreen" />
              Retrain Predictive Classifier
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed mb-4">
              Trigger background training to re-fit preprocessor bounds, Isolation Forest outlier envelopes, and Random Forest weights.
            </p>
            <button
              onClick={handleRetrain}
              disabled={retraining}
              className="w-full py-2.5 bg-emerald-950/30 hover:bg-emerald-900/30 border border-emerald-900/50 disabled:bg-gray-900 disabled:border-gray-800 disabled:text-gray-500 text-emerald-400 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all"
            >
              <Play size={12} className={retraining ? "animate-spin" : ""} />
              {retraining ? "Training in progress..." : "Retrain ML Engine Now"}
            </button>
          </div>
        </div>

        {/* Right Columns: Server Management & Accuracy */}
        <div className="lg:col-span-2 space-y-6">
          {/* Server Provisioning list */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-md font-semibold text-white mb-4">Server Pool Monitoring</h3>
            
            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-950 text-gray-500 uppercase tracking-wider font-bold">
                  <tr>
                    <th className="p-3 rounded-l-xl">ID</th>
                    <th className="p-3">Friendly Name</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right rounded-r-xl">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-900">
                  {servers.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-950/40 transition-colors">
                      <td className="p-3 font-mono font-bold text-gray-200">{s.id}</td>
                      <td className="p-3 text-gray-300 font-medium">{s.name}</td>
                      <td className="p-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wider ${
                          s.status === "Healthy" ? "bg-emerald-950/50 text-emerald-400 border border-emerald-900/30" :
                          s.status === "Warning" ? "bg-amber-950/50 text-amber-400 border border-amber-900/30" :
                          "bg-red-950/50 text-red-400 border border-red-900/30"
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            s.status === "Healthy" ? "bg-emerald-400" :
                            s.status === "Warning" ? "bg-amber-400" : "bg-red-400"
                          }`}></span>
                          {s.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button 
                          onClick={() => handleDecommission(s.id)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-950/20 border border-transparent hover:border-red-900/30 transition-all"
                          title="Decommission Server"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Add Server Form */}
            <form onSubmit={handleAddServer} className="mt-5 pt-5 border-t border-gray-900 flex flex-col sm:flex-row gap-3">
              <input 
                type="text" placeholder="Server ID (e.g. SRV-06)" required
                value={newSrvId} onChange={(e) => setNewSrvId(e.target.value.toUpperCase())}
                className="bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accentCyan flex-1 sm:max-w-[150px]"
              />
              <input 
                type="text" placeholder="Friendly name (e.g. Storage cluster 2)" required
                value={newSrvName} onChange={(e) => setNewSrvName(e.target.value)}
                className="bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accentCyan flex-1"
              />
              <button 
                type="submit"
                disabled={submittingSrv}
                className="py-2 px-4 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-xs font-bold text-accentCyan hover:text-white flex items-center justify-center gap-2 rounded-xl transition-all"
              >
                <Plus size={14} />
                Provision Server
              </button>
            </form>
          </div>

          {/* Model Accuracy Statistics */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-md font-semibold text-white mb-4">ML Model Validation Metrics</h3>
            
            {!modelStats ? (
              <div className="h-28 flex items-center justify-center border border-dashed border-gray-800 rounded-xl text-xs text-gray-500">
                Awaiting ML metrics payload...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* State Model Stats */}
                <div className="p-4 bg-gray-950/40 border border-gray-900 rounded-xl">
                  <h4 className="text-xs font-bold text-accentCyan uppercase tracking-widest mb-3">
                    STATE CLASSIFIER (RF)
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                      <span className="text-gray-500 text-[10px] uppercase font-bold block">Accuracy</span>
                      <span className="text-white text-lg font-extrabold block">{(modelStats.state_model.accuracy * 100).toFixed(1)}%</span>
                    </div>
                    <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                      <span className="text-gray-500 text-[10px] uppercase font-bold block">F1-Score</span>
                      <span className="text-white text-lg font-extrabold block">{(modelStats.state_model.f1_score * 100).toFixed(1)}%</span>
                    </div>
                    <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                      <span className="text-gray-500 text-[10px] uppercase font-bold block">Precision</span>
                      <span className="text-white text-lg font-extrabold block">{(modelStats.state_model.precision * 100).toFixed(1)}%</span>
                    </div>
                    <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                      <span className="text-gray-500 text-[10px] uppercase font-bold block">Recall</span>
                      <span className="text-white text-lg font-extrabold block">{(modelStats.state_model.recall * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                </div>

                {/* Type Model Stats */}
                <div className="p-4 bg-gray-950/40 border border-gray-900 rounded-xl">
                  <h4 className="text-xs font-bold text-accentGreen uppercase tracking-widest mb-3">
                    TYPE CLASSIFIER (RF)
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                      <span className="text-gray-500 text-[10px] uppercase font-bold block">Accuracy</span>
                      <span className="text-white text-lg font-extrabold block">{(modelStats.type_model.accuracy * 100).toFixed(1)}%</span>
                    </div>
                    <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                      <span className="text-gray-500 text-[10px] uppercase font-bold block">F1-Score</span>
                      <span className="text-white text-lg font-extrabold block">{(modelStats.type_model.f1_score * 100).toFixed(1)}%</span>
                    </div>
                    <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                      <span className="text-gray-500 text-[10px] uppercase font-bold block">Precision</span>
                      <span className="text-white text-lg font-extrabold block">{(modelStats.type_model.precision * 100).toFixed(1)}%</span>
                    </div>
                    <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                      <span className="text-gray-500 text-[10px] uppercase font-bold block">Recall</span>
                      <span className="text-white text-lg font-extrabold block">{(modelStats.type_model.recall * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                </div>

              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default AdminPanel;
