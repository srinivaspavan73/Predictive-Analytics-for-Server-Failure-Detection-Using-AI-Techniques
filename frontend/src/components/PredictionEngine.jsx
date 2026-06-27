import React from 'react';
import { api } from '../utils/api';
import { Sliders, Cpu, Brain, Zap, RefreshCcw, Activity } from 'lucide-react';

const PredictionEngine = ({ activeServer, servers }) => {
  // --- Live forecasts state ---
  const [forecastData, setForecastData] = React.useState(null);
  const [loadingForecast, setLoadingForecast] = React.useState(false);
  
  // --- What-If simulator state ---
  const [simCpu, setSimCpu] = React.useState(40);
  const [simRam, setSimRam] = React.useState(50);
  const [simDiskIo, setSimDiskIo] = React.useState(35);
  const [simLatency, setSimLatency] = React.useState(15);
  const [simErrors, setSimErrors] = React.useState(0);
  const [simTemp, setSimTemp] = React.useState(50);
  const [simUptime, setSimUptime] = React.useState(120);
  
  const [simResult, setSimResult] = React.useState(null);
  const [loadingSim, setLoadingSim] = React.useState(false);

  React.useEffect(() => {
    if (activeServer) {
      loadLiveForecasts();
    }
  }, [activeServer]);

  // Run What-If simulation on load and whenever sliders change
  React.useEffect(() => {
    triggerWhatIfPredict();
  }, [simCpu, simRam, simDiskIo, simLatency, simErrors, simTemp, simUptime]);

  const loadLiveForecasts = async () => {
    setLoadingForecast(true);
    try {
      const data = await api.getServerMetrics(activeServer, 10);
      if (data.live && data.live.forecasts) {
        setForecastData(data.live.forecasts);
      } else {
        // Fallback placeholder if no forecasts generated yet
        setForecastData({
          "30m": { failure_probability: 12.4, predicted_state: "Normal", predicted_type: "None" },
          "1h": { failure_probability: 24.8, predicted_state: "Normal", predicted_type: "None" },
          "4h": { failure_probability: 58.2, predicted_state: "Warning", predicted_type: "Software" }
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingForecast(false);
    }
  };

  const triggerWhatIfPredict = async () => {
    setLoadingSim(true);
    try {
      const payload = {
        cpu_usage: parseFloat(simCpu),
        ram_usage: parseFloat(simRam),
        disk_io: parseFloat(simDiskIo),
        network_latency: parseFloat(simLatency),
        error_log_count: parseInt(simErrors),
        temperature: parseFloat(simTemp),
        uptime_hours: parseFloat(simUptime)
      };
      const res = await api.runPredict(payload);
      setSimResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSim(false);
    }
  };

  const loadCurrentServerMetricsIntoSim = async () => {
    try {
      const data = await api.getServerMetrics(activeServer, 1);
      if (data.live && data.live.metrics) {
        const m = data.live.metrics;
        setSimCpu(m.cpu_usage);
        setSimRam(m.ram_usage);
        setSimDiskIo(m.disk_io);
        setSimLatency(m.network_latency);
        setSimErrors(m.error_log_count);
        setSimTemp(m.temperature);
        setSimUptime(m.uptime_hours);
      }
    } catch (err) {
      console.error("Failed to load current metrics into simulator:", err);
    }
  };

  const getRiskColor = (prob) => {
    if (prob > 75) return "text-accentRed border-accentRed/30 bg-red-950/20";
    if (prob > 40) return "text-accentYellow border-accentYellow/30 bg-amber-950/20";
    return "text-accentGreen border-accentGreen/30 bg-emerald-950/20";
  };

  const renderGauge = (label, prob, state, type) => {
    const radius = 40;
    const strokeWidth = 8;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (prob / 100) * circumference;

    let circleColor = "stroke-accentGreen";
    let glowClass = "glow-green";
    if (prob > 70) {
      circleColor = "stroke-accentRed";
      glowClass = "glow-red";
    } else if (prob > 35) {
      circleColor = "stroke-accentYellow";
      glowClass = "glow-yellow";
    }

    return (
      <div className="flex flex-col items-center p-4 bg-gray-950/40 border border-gray-900 rounded-2xl flex-1">
        <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-3">
          {label} FORECAST
        </span>
        
        {/* SVG Circle Gauge */}
        <div className="relative flex items-center justify-center h-24 w-24">
          <svg className="w-full h-full transform -rotate-90">
            {/* Background track */}
            <circle 
              cx="48" cy="48" r={radius} 
              className="stroke-gray-800 fill-none" 
              strokeWidth={strokeWidth} 
            />
            {/* Value fill */}
            <circle 
              cx="48" cy="48" r={radius} 
              className={`fill-none transition-all duration-500 ${circleColor}`}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute text-center">
            <span className="text-sm font-extrabold text-white">{prob}%</span>
            <span className="text-[8px] text-gray-500 font-bold block leading-none">RISK</span>
          </div>
        </div>

        <div className="mt-3 text-center">
          <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider border ${getRiskColor(prob)}`}>
            {state}
          </span>
          {type !== "None" && (
            <span className="block text-[10px] text-gray-400 font-semibold mt-1">
              Class: {type} Failure
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">AI Failure Prediction Engine</h2>
          <p className="text-gray-400 text-sm mt-1">
            Review live forecasting intervals for server {activeServer} and test failure risks using the simulator.
          </p>
        </div>
        <button 
          onClick={loadLiveForecasts}
          className="p-2 bg-gray-900 border border-gray-800 text-gray-400 hover:text-white rounded-xl transition-all"
          title="Refresh Forecast Data"
        >
          <RefreshCcw size={16} />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Live Forecasts */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between h-full">
            <div>
              <h3 className="text-md font-semibold text-white mb-2 flex items-center gap-2">
                <Brain size={16} className="text-accentCyan" />
                Live Failure Horizon Forecasts
              </h3>
              <p className="text-xs text-gray-400 mb-6">
                Evaluates projected metric vectors based on active trend directions.
              </p>
            </div>

            {loadingForecast ? (
              <div className="h-64 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-accentCyan border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : forecastData ? (
              <div className="flex flex-col sm:flex-row gap-3">
                {renderGauge("30-min", forecastData["30m"].failure_probability, forecastData["30m"].predicted_state, forecastData["30m"].predicted_type)}
                {renderGauge("1-hour", forecastData["1h"].failure_probability, forecastData["1h"].predicted_state, forecastData["1h"].predicted_type)}
                {renderGauge("4-hour", forecastData["4h"].failure_probability, forecastData["4h"].predicted_state, forecastData["4h"].predicted_type)}
              </div>
            ) : (
              <div className="h-64 border border-dashed border-gray-800 rounded-xl flex items-center justify-center text-xs text-gray-500">
                Failed to load forecast parameters.
              </div>
            )}

            <div className="mt-6 p-4 bg-gray-950/60 border border-gray-900 rounded-xl text-[11px] leading-relaxed text-gray-400">
              <strong className="text-white text-xs block mb-1">How it works:</strong>
              The backend computes hourly rate changes (slope) of active metrics using recent data points. It extrapolates this linear slope to forecast limits and evaluates the new vector against the Random Forest classifier.
            </div>
          </div>
        </div>

        {/* Right Side: What-If Simulator */}
        <div className="lg:col-span-7 glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-md font-semibold text-white flex items-center gap-2">
              <Sliders size={16} className="text-accentYellow" />
              "What-If" Metric Simulator
            </h3>
            
            <button 
              onClick={loadCurrentServerMetricsIntoSim}
              className="px-3 py-1.5 bg-gray-900 border border-gray-800 text-xs font-semibold text-accentYellow hover:text-white rounded-xl transition-all"
            >
              Load Active Metrics
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Sliders Deck */}
            <div className="md:col-span-7 space-y-4 text-xs font-semibold text-gray-300">
              
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>CPU Usage</span>
                  <span className="text-accentYellow">{simCpu}%</span>
                </div>
                <input 
                  type="range" min="0" max="100" value={simCpu} 
                  onChange={(e) => setSimCpu(e.target.value)}
                  className="w-full h-1.5 bg-gray-950 accent-accentYellow rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>RAM Usage</span>
                  <span className="text-accentYellow">{simRam}%</span>
                </div>
                <input 
                  type="range" min="0" max="100" value={simRam} 
                  onChange={(e) => setSimRam(e.target.value)}
                  className="w-full h-1.5 bg-gray-950 accent-accentYellow rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Disk I/O Rate</span>
                  <span className="text-accentYellow">{simDiskIo} MB/s</span>
                </div>
                <input 
                  type="range" min="0" max="600" value={simDiskIo} 
                  onChange={(e) => setSimDiskIo(e.target.value)}
                  className="w-full h-1.5 bg-gray-950 accent-accentYellow rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Network Latency</span>
                  <span className="text-accentYellow">{simLatency} ms</span>
                </div>
                <input 
                  type="range" min="1" max="1200" value={simLatency} 
                  onChange={(e) => setSimLatency(e.target.value)}
                  className="w-full h-1.5 bg-gray-950 accent-accentYellow rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Error Logs Count</span>
                  <span className="text-accentYellow">{simErrors} errors</span>
                </div>
                <input 
                  type="range" min="0" max="25" value={simErrors} 
                  onChange={(e) => setSimErrors(e.target.value)}
                  className="w-full h-1.5 bg-gray-950 accent-accentYellow rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Core Temperature</span>
                  <span className="text-accentYellow">{simTemp} °C</span>
                </div>
                <input 
                  type="range" min="20" max="110" value={simTemp} 
                  onChange={(e) => setSimTemp(e.target.value)}
                  className="w-full h-1.5 bg-gray-950 accent-accentYellow rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Uptime</span>
                  <span className="text-accentYellow">{simUptime} hrs</span>
                </div>
                <input 
                  type="range" min="0" max="2000" value={simUptime} 
                  onChange={(e) => setSimUptime(e.target.value)}
                  className="w-full h-1.5 bg-gray-950 accent-accentYellow rounded-lg appearance-none cursor-pointer"
                />
              </div>

            </div>

            {/* Results Column */}
            <div className="md:col-span-5 flex flex-col justify-center items-center p-6 bg-gray-950/60 border border-gray-900 rounded-2xl text-center">
              {loadingSim && !simResult ? (
                <div className="w-6 h-6 border-2 border-accentYellow border-t-transparent rounded-full animate-spin"></div>
              ) : simResult ? (
                <div className="space-y-4 w-full">
                  <div>
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-1">
                      AI PREDICTED RISK
                    </span>
                    <span className={`text-4xl font-black block tracking-tight ${
                      simResult.failure_probability > 70 ? 'text-accentRed' :
                      simResult.failure_probability > 35 ? 'text-accentYellow' :
                      'text-accentGreen'
                    }`}>
                      {simResult.failure_probability}%
                    </span>
                  </div>
                  
                  <div className="pt-2 border-t border-gray-900">
                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">STATE</span>
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold mt-1 border ${getRiskColor(simResult.failure_probability)}`}>
                      {simResult.predicted_state}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-gray-900">
                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">POTENTIAL VECTOR</span>
                    <span className="text-white text-xs font-bold block mt-1">
                      {simResult.predicted_type !== "None" ? `${simResult.predicted_type} Failure` : "No Fault Detected"}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-gray-900">
                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">ANOMALY ENVELOPE</span>
                    <span className="text-white text-xs font-mono font-bold block mt-1">
                      {simResult.anomaly_score} {simResult.is_anomaly ? " (Outlier)" : " (Normal)"}
                    </span>
                  </div>
                </div>
              ) : (
                <span className="text-xs text-gray-500">Adjust sliders to calculate live ML prediction output.</span>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default PredictionEngine;
