import React from 'react';
import { Upload, FileCode, CheckCircle2, AlertCircle, RefreshCcw } from 'lucide-react';
import { api } from '../utils/api';

const LogAnalysis = () => {
  const [file, setFile] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState(null);
  const [dragActive, setDragActive] = React.useState(false);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      setFile(droppedFile);
      await uploadAndAnalyze(droppedFile);
    }
  };

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      await uploadAndAnalyze(selectedFile);
    }
  };

  const uploadAndAnalyze = async (fileToUpload) => {
    setLoading(true);
    try {
      const data = await api.analyzeLogFile(fileToUpload);
      setResult(data);
    } catch (err) {
      console.error(err);
      alert("Error analyzing log file.");
    } finally {
      setLoading(false);
    }
  };

  const loadDemoLogs = async () => {
    setLoading(true);
    // Create a mock File object containing simulated log lines
    const mockLogLines = [
      "2026-06-26 00:15:32 INFO [sys-agent] Heartbeat status normal",
      "2026-06-26 01:22:10 WARN [disk-monitor] Space utilization exceeds 75% on /dev/sda1",
      "2026-06-26 02:40:15 ERROR [kernel] OOM KILLED: Process 14522 (mysqld) invoked oom-killer",
      "2026-06-26 02:40:17 FATAL [mysql-init] Database service crashed on startup",
      "2026-06-26 04:05:11 INFO [sys-agent] Restarted mysqld container successfully",
      "2026-06-26 08:12:44 ERROR [http-server] TIMEOUT: GET /api/v1/checkout exceeded 15000ms threshold",
      "2026-06-26 08:13:02 ERROR [http-server] TIMEOUT: GET /api/v1/checkout exceeded 15000ms threshold",
      "2026-06-26 12:22:04 WARN [net-check] Latency peak detected: 485ms",
      "2026-06-26 14:15:30 FATAL [storage] DISK FULL: Write operation failed on /var/log/syslog",
      "2026-06-26 14:15:35 ERROR [storage] DISK FULL: Core dump written to auxiliary buffer",
      "2026-06-26 15:33:42 INFO [traffic-balancer] Routing path recalculated",
      "2026-06-26 18:44:59 ERROR [net-core] TIMEOUT: Connection refused by upstream gateway 10.0.0.1",
      "2026-06-26 21:05:10 WARN [temp-sensor] Core temperature rising: 74 C",
      "2026-06-26 21:10:44 ERROR [kernel] OOM KILLED: Process 28400 (node-runner) killed due to RAM allocation limits",
      "2026-06-26 23:45:12 INFO [sys-agent] Automated cron log cleaning finished"
    ];
    
    // Join lines to string, convert to Blob, and create a File
    const logContent = mockLogLines.join('\n');
    const demoBlob = new Blob([logContent], { type: 'text/plain' });
    const demoFile = new File([demoBlob], 'demo_server_incident.log', { type: 'text/plain' });
    
    setFile(demoFile);
    await uploadAndAnalyze(demoFile);
  };

  // Helper to color highlight keywords
  const highlightLine = (text, kw) => {
    if (!kw) return text;
    const parts = text.split(new RegExp(`(${kw})`, 'gi'));
    return (
      <span>
        {parts.map((part, i) => 
          part.toUpperCase() === kw.toUpperCase() 
            ? <span key={i} className="px-1.5 py-0.5 rounded bg-red-950 text-red-400 font-bold border border-red-900/40 text-[10px] uppercase tracking-wider">{part}</span> 
            : part
        )}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Log Analysis Module</h2>
          <p className="text-gray-400 text-sm mt-1">
            Analyze server logs to automatically capture patterns, identify anomalies, and map hourly incident heatmaps.
          </p>
        </div>
        <button 
          onClick={loadDemoLogs}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-xs font-semibold text-accentCyan hover:text-white transition-all duration-200"
        >
          <RefreshCcw size={14} />
          Load Demo Logs
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Upload File Panel */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-md font-semibold text-white mb-4">Upload Server Logs</h3>
            
            <div 
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all duration-200 ${
                dragActive 
                  ? 'border-accentCyan bg-accentCyan/5' 
                  : 'border-gray-800 hover:border-gray-700 bg-gray-950/20'
              }`}
            >
              <input 
                id="file-upload" 
                type="file" 
                className="hidden" 
                accept=".txt,.csv,.log" 
                onChange={handleFileChange}
              />
              
              <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-3">
                <div className="p-4 bg-gray-900/60 rounded-full text-accentCyan border border-gray-800">
                  <Upload size={24} />
                </div>
                <div>
                  <span className="text-sm font-semibold text-gray-200 block">
                    {file ? file.name : "Drag & Drop log file"}
                  </span>
                  <span className="text-xs text-gray-500 mt-1 block">
                    Supports .txt, .csv, or .log files
                  </span>
                </div>
                <span className="px-4 py-2 bg-gray-900 hover:bg-gray-800 border border-gray-800 rounded-xl text-xs font-bold text-white transition-all">
                  Browse Files
                </span>
              </label>
            </div>

            {loading && (
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-400 py-3 bg-gray-950/40 rounded-xl border border-gray-900">
                <div className="w-4 h-4 border-2 border-accentCyan border-t-transparent rounded-full animate-spin"></div>
                Analyzing server logs...
              </div>
            )}
            
            {result && !loading && (
              <div className="mt-4 p-4 bg-emerald-950/10 border border-emerald-900/20 rounded-xl flex items-center gap-3">
                <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                <div className="text-xs">
                  <span className="text-emerald-400 font-bold block">Analysis Completed</span>
                  <span className="text-gray-400 block mt-0.5">Parsed {result.total_lines} lines, isolated {result.total_errors} error matches.</span>
                </div>
              </div>
            )}
          </div>

          {/* Keyword Counters */}
          {result && (
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-md font-semibold text-white mb-4">Anomaly Keyword Count</h3>
              <div className="space-y-3">
                {Object.entries(result.keyword_counts).map(([kw, count]) => (
                  <div key={kw} className="flex items-center justify-between p-2 bg-gray-950/40 border border-gray-800/80 rounded-xl">
                    <span className="text-xs font-semibold text-gray-300">{kw}</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                      count > 0 ? 'bg-red-950/60 text-red-400 border border-red-900/40' : 'bg-gray-900 text-gray-500'
                    }`}>
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Heatmap and Log timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Anomaly Heatmap Card */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-md font-semibold text-white mb-4">Hour-of-Day Anomaly Heatmap</h3>
            
            {!result ? (
              <div className="h-28 flex items-center justify-center border border-dashed border-gray-800 rounded-xl text-xs text-gray-500">
                Upload a log file to render heatmap coordinates.
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-12 gap-1.5">
                  {result.hourly_heatmap.map((count, hour) => {
                    // Heatmap coloring intensity
                    let bgClass = "bg-gray-950 border-gray-900";
                    if (count > 0 && count <= 2) bgClass = "bg-red-950/30 border-red-900/20 text-red-500";
                    else if (count > 2 && count <= 5) bgClass = "bg-red-950/60 border-red-900/40 text-red-400";
                    else if (count > 5) bgClass = "bg-red-900/50 border-red-700/40 text-red-300 glow-red";
                    
                    return (
                      <div 
                        key={hour} 
                        className={`aspect-square flex flex-col justify-between p-1.5 border rounded-lg text-center ${bgClass}`}
                        title={`${count} anomalies recorded during hour ${hour}:00`}
                      >
                        <span className="text-[9px] text-gray-500 font-bold block leading-none">
                          {hour}h
                        </span>
                        <span className="text-xs font-extrabold block mt-1 leading-none">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between items-center mt-3 text-[10px] text-gray-500 font-semibold uppercase tracking-wider px-1">
                  <span>00:00 (Midnight)</span>
                  <div className="flex gap-2">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-gray-950 border border-gray-900 rounded-sm"></span> 0</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-red-950/30 border border-red-900/20 rounded-sm"></span> 1-2</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-red-950/60 border border-red-900/40 rounded-sm"></span> 3-5</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-red-900/50 border border-red-700/40 rounded-sm"></span> 6+</span>
                  </div>
                  <span>23:00 (PM)</span>
                </div>
              </div>
            )}
          </div>

          {/* Timeline of isolated error occurrences */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-md font-semibold text-white mb-4">Isolated Incident Log (Max 200)</h3>
            
            {!result ? (
              <div className="h-44 flex items-center justify-center border border-dashed border-gray-800 rounded-xl text-xs text-gray-500">
                Awaiting file upload telemetry analysis...
              </div>
            ) : result.parsed_logs.length === 0 ? (
              <div className="h-44 flex items-center justify-center bg-gray-950/40 border border-gray-800 rounded-xl text-xs text-emerald-400">
                No error keywords detected! Server log is clean.
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto space-y-2 border border-gray-800/80 rounded-xl p-3 bg-gray-950/30">
                {result.parsed_logs.map((log, index) => (
                  <div 
                    key={index}
                    className="p-3 bg-gray-950/80 border border-gray-900 rounded-xl text-xs font-mono flex items-start gap-3 hover:bg-gray-900/40 transition-colors"
                  >
                    <span className="text-gray-500 font-bold text-[10px] pt-0.5">#{log.line_no}</span>
                    <div className="flex-1 text-gray-300 leading-normal">
                      {highlightLine(log.content, log.keyword)}
                    </div>
                    <span className="text-[10px] text-gray-500 font-bold bg-gray-900 px-2 py-0.5 rounded border border-gray-800">
                      Hour {log.hour}:00
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default LogAnalysis;
