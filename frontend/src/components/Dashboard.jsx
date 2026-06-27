import React from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { 
  Activity, 
  Cpu, 
  HardDrive, 
  Thermometer, 
  Signal, 
  AlertTriangle, 
  Sparkles,
  Server,
  ShieldCheck,
  Bug
} from 'lucide-react';
import { api } from '../utils/api';

const Dashboard = ({ servers, activeServer, setActiveServer }) => {
  const [metrics, setMetrics] = React.useState(null);
  const [history, setHistory] = React.useState([]);
  const [alerts, setAlerts] = React.useState([]);
  const [healingLogs, setHealingLogs] = React.useState([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (activeServer) {
      fetchRealTimeMetrics();
      const interval = setInterval(fetchRealTimeMetrics, 5000);
      return () => clearInterval(interval);
    }
  }, [activeServer]);

  // General interval for logs and alerts
  React.useEffect(() => {
    fetchLogsAndAlerts();
    const interval = setInterval(fetchLogsAndAlerts, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchRealTimeMetrics = async () => {
    try {
      const data = await api.getServerMetrics(activeServer, 30);
      if (data.live && data.live.metrics) {
        setMetrics(data.live);
      } else if (data.history && data.history.length > 0) {
        // Fallback to latest historical reading if redis cache hasn't loaded yet
        const latest = data.history[data.history.length - 1];
        setMetrics({
          server_id: activeServer,
          status: latest.predicted_state,
          metrics: latest,
          prediction: latest
        });
      }
      setHistory(data.history || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLogsAndAlerts = async () => {
    try {
      const alertData = await api.getAlerts(true);
      setAlerts(alertData);
      
      const healingData = await api.getHealingLogs(10);
      setHealingLogs(healingData);
    } catch (err) {
      console.error(err);
    }
  };

  // Convert history data for Recharts Area chart
  const chartData = React.useMemo(() => {
    return history.map(h => ({
      time: new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      cpu: h.cpu_usage,
      ram: h.ram_usage,
      temp: h.temperature
    }));
  }, [history]);

  // Health helpers
  const getStatusColor = (status) => {
    if (status === "Critical") return "bg-red-500";
    if (status === "Warning") return "bg-yellow-500";
    return "bg-emerald-500";
  };

  const getStatusBorder = (status) => {
    if (status === "Critical") return "border-red-500/30 bg-red-950/10";
    if (status === "Warning") return "border-yellow-500/30 bg-amber-950/10";
    return "border-emerald-500/30 bg-emerald-950/10";
  };

  const getSeverityBadge = (severity) => {
    if (severity === "CRITICAL") return "bg-red-950/80 text-red-400 border-red-900/40";
    if (severity === "WARNING") return "bg-amber-950/80 text-amber-400 border-amber-900/40";
    return "bg-blue-950/80 text-blue-400 border-blue-900/40";
  };

  const activeMetrics = metrics?.metrics || {
    cpu_usage: 0,
    ram_usage: 0,
    disk_io: 0,
    network_latency: 0,
    temperature: 0,
    uptime_hours: 0,
    error_log_count: 0
  };

  const predictionInfo = metrics?.prediction || {
    failure_probability: 0.0,
    predicted_state: "Normal",
    predicted_type: "None",
    anomaly_score: 0.0
  };

  return (
    <div className="space-y-6">
      {/* 1. Multi-Server health status cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {servers.map((srv) => {
          const isSelected = activeServer === srv.id;
          const statusColor = getStatusColor(srv.status);
          
          return (
            <button
              key={srv.id}
              onClick={() => setActiveServer(srv.id)}
              className={`p-4 rounded-2xl border text-left transition-all duration-200 ${
                isSelected 
                  ? 'bg-slate-900 border-accentCyan shadow-[0_0_15px_rgba(6,182,212,0.15)] ring-1 ring-accentCyan/30' 
                  : 'bg-gray-950/40 border-gray-800/80 hover:bg-gray-900/30 hover:border-gray-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono font-bold text-gray-400">{srv.id}</span>
                <span className="relative flex h-2.5 w-2.5">
                  {srv.status !== "Healthy" && (
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${statusColor}`}></span>
                  )}
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${statusColor}`}></span>
                </span>
              </div>
              <h4 className="text-xs font-bold text-white truncate leading-tight">{srv.name}</h4>
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mt-2">
                Status: <span className={
                  srv.status === "Healthy" ? "text-emerald-400" :
                  srv.status === "Warning" ? "text-amber-400" : "text-red-400"
                }>{srv.status}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. Focused Server Main Metrics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Core Live Gauges */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-4 gap-4">
          
          {/* CPU Radial Gauge */}
          <div className="p-5 bg-gray-950/40 border border-gray-900 rounded-2xl flex flex-col items-center text-center justify-between">
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Cpu size={12} className="text-accentBlue" />
              CPU LOAD
            </span>
            <div className="relative h-20 w-20 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="40" cy="40" r="32" className="stroke-gray-800 fill-none" strokeWidth={6} />
                <circle 
                  cx="40" cy="40" r="32" className="stroke-accentBlue fill-none" strokeWidth={6} 
                  strokeDasharray={201} strokeDashoffset={201 - (activeMetrics.cpu_usage / 100) * 201}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-xs font-black text-white">{activeMetrics.cpu_usage}%</span>
            </div>
            <span className="text-[10px] text-gray-400 mt-2 block font-semibold">Fluctuating Load</span>
          </div>

          {/* RAM Radial Gauge */}
          <div className="p-5 bg-gray-950/40 border border-gray-900 rounded-2xl flex flex-col items-center text-center justify-between">
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <HardDrive size={12} className="text-accentCyan" />
              RAM UTILIZATION
            </span>
            <div className="relative h-20 w-20 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="40" cy="40" r="32" className="stroke-gray-800 fill-none" strokeWidth={6} />
                <circle 
                  cx="40" cy="40" r="32" className="stroke-accentCyan fill-none" strokeWidth={6} 
                  strokeDasharray={201} strokeDashoffset={201 - (activeMetrics.ram_usage / 100) * 201}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-xs font-black text-white">{activeMetrics.ram_usage}%</span>
            </div>
            <span className="text-[10px] text-gray-400 mt-2 block font-semibold">Active Caching</span>
          </div>

          {/* CPU Temperature Card */}
          <div className="p-5 bg-gray-950/40 border border-gray-900 rounded-2xl flex flex-col justify-between">
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Thermometer size={12} className="text-accentYellow" />
              CORE TEMP
            </span>
            <div>
              <span className="text-2xl font-black text-white block">{activeMetrics.temperature}°C</span>
              <div className="w-full bg-gray-800 h-1 rounded-full mt-2 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-300 ${
                    activeMetrics.temperature > 80 ? 'bg-red-500' :
                    activeMetrics.temperature > 65 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, activeMetrics.temperature)}%` }}
                ></div>
              </div>
            </div>
            <span className="text-[9px] text-gray-500 font-bold uppercase mt-2 tracking-wider">
              Limit: 80.0°C
            </span>
          </div>

          {/* Network Latency Card */}
          <div className="p-5 bg-gray-950/40 border border-gray-900 rounded-2xl flex flex-col justify-between">
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Signal size={12} className="text-accentGreen" />
              NETWORK LATENCY
            </span>
            <div>
              <span className="text-2xl font-black text-white block">{activeMetrics.network_latency} ms</span>
              <span className="text-[10px] text-gray-400 block mt-1">Disk I/O: {activeMetrics.disk_io} MB/s</span>
            </div>
            <span className="text-[9px] text-gray-500 font-bold uppercase mt-2 tracking-wider">
              Uptime: {activeMetrics.uptime_hours} hrs
            </span>
          </div>

        </div>

        {/* AI Failure Risk assessment */}
        <div className="lg:col-span-4 glass-panel p-5 rounded-2xl flex flex-col justify-between border-l-4 border-l-accentCyan">
          <div>
            <h3 className="text-xs font-bold text-accentCyan uppercase tracking-widest flex items-center gap-1.5 mb-1">
              <Sparkles size={12} className="animate-spin-slow" />
              AI Failure Risk Index
            </h3>
            <span className="text-gray-400 text-[10px]">ML Real-Time Inference</span>
          </div>
          
          <div className="my-4">
            <span className={`text-4xl font-black block tracking-tight ${
              predictionInfo.failure_probability > 75 ? 'text-accentRed' :
              predictionInfo.failure_probability > 40 ? 'text-accentYellow' : 'text-accentGreen'
            }`}>
              {predictionInfo.failure_probability}%
            </span>
            <span className="text-[9px] text-gray-500 font-bold block mt-1 uppercase tracking-wider">
              FAIL PROBABILITY ENVELOPE
            </span>
          </div>

          <div className="pt-3 border-t border-gray-800/80 flex justify-between items-center text-[10px] font-bold">
            <div className="text-left">
              <span className="text-gray-500 block uppercase">Anticipated state</span>
              <span className={`text-xs mt-0.5 block ${
                predictionInfo.predicted_state === "Failure Imminent" ? 'text-accentRed' :
                predictionInfo.predicted_state === "Warning" ? 'text-accentYellow' : 'text-accentGreen'
              }`}>{predictionInfo.predicted_state}</span>
            </div>
            <div className="text-right">
              <span className="text-gray-500 block uppercase">Suspected Target</span>
              <span className="text-white text-xs mt-0.5 block">
                {predictionInfo.predicted_type !== "None" ? `${predictionInfo.predicted_type} Fault` : "Clean"}
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* 3. Live Sparkline / Area Chart */}
      <div className="glass-panel p-6 rounded-2xl">
        <h3 className="text-md font-semibold text-white flex items-center gap-2 mb-6">
          <Activity size={16} className="text-accentCyan" />
          Real-Time Server Load History (5s Intervals)
        </h3>
        
        <div className="h-60 w-full text-xs">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-gray-500">
              Generating active metrics stream...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorRam" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
                <XAxis dataKey="time" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', color: '#f3f4f6' }} />
                <Area type="monotone" dataKey="cpu" name="CPU Usage" stroke="#3b82f6" fillOpacity={1} fill="url(#colorCpu)" strokeWidth={1.5} />
                <Area type="monotone" dataKey="ram" name="RAM Usage" stroke="#06b6d4" fillOpacity={1} fill="url(#colorRam)" strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 4. Split logs: Active Alerts & Self-Healing Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Active Alerts */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col">
          <h3 className="text-md font-semibold text-white mb-4 flex items-center gap-2">
            <AlertTriangle size={16} className="text-accentRed" />
            Active Warning & Critical Alerts
          </h3>
          
          <div className="flex-1 max-h-64 overflow-y-auto space-y-3">
            {alerts.length === 0 ? (
              <div className="h-44 border border-dashed border-gray-800 rounded-xl flex items-center justify-center text-xs text-emerald-400 gap-2">
                <ShieldCheck size={16} />
                No active health alarms. All systems functional.
              </div>
            ) : (
              alerts.map((alert) => (
                <div 
                  key={alert.id} 
                  className={`p-3 rounded-xl border ${getStatusBorder(alert.severity === "CRITICAL" ? "Critical" : "Warning")} text-xs relative`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-mono font-bold text-white">{alert.server_id}</span>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold border ${getSeverityBadge(alert.severity)}`}>
                      {alert.severity}
                    </span>
                  </div>
                  <p className="text-gray-300 font-medium leading-normal">{alert.message}</p>
                  <div className="mt-2 pt-2 border-t border-gray-800/60 flex justify-between text-[10px] text-gray-500 font-semibold">
                    <span>Rec. Action: {alert.recommended_action || "None"}</span>
                    <span>{new Date(alert.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Self Healing Audit Logs */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col">
          <h3 className="text-md font-semibold text-white mb-4 flex items-center gap-2">
            <Bug size={16} className="text-accentGreen" />
            Automated Self-Healing Action Logs
          </h3>
          
          <div className="flex-1 max-h-64 overflow-y-auto space-y-2">
            {healingLogs.length === 0 ? (
              <div className="h-44 border border-dashed border-gray-800 rounded-xl flex items-center justify-center text-xs text-gray-500">
                No corrective self-healing actions triggered in this session.
              </div>
            ) : (
              healingLogs.map((log) => (
                <div 
                  key={log.id} 
                  className="p-3 bg-gray-950/50 border border-gray-900 rounded-xl text-xs flex justify-between items-center gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono font-bold text-accentGreen">{log.server_id}</span>
                      <span className="text-[9px] px-1.5 py-0.5 bg-emerald-950/40 text-emerald-400 border border-emerald-900/30 rounded font-bold uppercase">
                        {log.status}
                      </span>
                    </div>
                    <p className="text-gray-300 text-[11px] font-medium leading-normal">{log.action}</p>
                  </div>
                  <span className="text-[10px] text-gray-500 font-bold shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
