import React from 'react';
import { 
  Network, 
  Database, 
  Cpu, 
  Lock, 
  Radio, 
  Activity, 
  Layers, 
  LineChart, 
  Info,
  Server,
  CloudLightning,
  Workflow
} from 'lucide-react';

const AboutInfo = () => {
  const useCases = [
    { title: "Data Centers", desc: "Monitors thousands of physical rack units, heating anomalies, and disk storage crashes.", icon: Database },
    { title: "Cloud Platforms", desc: "Aggregates virtual machine utilization and triggers auto-scaling or service migrations.", icon: Network },
    { title: "Banking Systems", desc: "Ensures near-zero downtime for core banking nodes and detects database throttling events.", icon: Lock },
    { title: "E-Commerce", desc: "Handles shopping cart microservice leaks and predicts flash sale traffic-induced hardware failures.", icon: CloudLightning },
    { title: "Healthcare IT", desc: "Secures continuous uptime for high-reliability medical record logging systems.", icon: Activity },
    { title: "Telecom Networks", desc: "Monitors radio towers, switches, and high-volume edge gateways for packets drop rates.", icon: Radio },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">System Info & Architecture</h2>
        <p className="text-gray-400 text-sm mt-1">
          Detailed overview of Aether Guard's predictive mechanisms, use cases, and modular designs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* ML Engine details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
            <div className="absolute right-0 bottom-0 opacity-5 pointer-events-none translate-x-10 translate-y-10">
              <Cpu size={250} />
            </div>
            
            <h3 className="text-lg font-semibold text-accentCyan flex items-center gap-2 mb-4">
              <Workflow size={20} />
              AI Failure Prediction Pipeline
            </h3>
            
            <div className="space-y-4 text-gray-300 text-sm leading-relaxed">
              <p>
                Aether Guard leverages a hybrid machine learning pipeline built on <strong className="text-white">Scikit-learn</strong>, combining unsupervised anomaly detection with supervised state classification to detect and intercept server failures.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div className="p-4 bg-gray-950/40 border border-gray-800 rounded-xl">
                  <span className="text-white font-semibold text-sm flex items-center gap-2 mb-2">
                    <span className="w-2 h-2 rounded-full bg-accentCyan"></span>
                    Unsupervised Outlier Isolation
                  </span>
                  <p className="text-gray-400 text-xs leading-normal">
                    An <strong>Isolation Forest</strong> model runs continuous assessments on scaled metrics. It measures multi-dimensional metric anomalies without requiring explicit failure labels, returning negative anomaly scores for outlying feature vectors.
                  </p>
                </div>
                
                <div className="p-4 bg-gray-950/40 border border-gray-800 rounded-xl">
                  <span className="text-white font-semibold text-sm flex items-center gap-2 mb-2">
                    <span className="w-2 h-2 rounded-full bg-accentBlue"></span>
                    Supervised State Classifier
                  </span>
                  <p className="text-gray-400 text-xs leading-normal">
                    A dual <strong>Random Forest Classifier</strong> system outputs precise failure probability percentages (0–100%) and failure types (Hardware, Software, Network). It is pre-trained on a 12,000-sample metric matrix.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-accentBlue/5 border border-accentBlue/20 rounded-xl mt-4 flex gap-3">
                <LineChart size={36} className="text-accentBlue shrink-0 mt-0.5" />
                <div>
                  <span className="text-white font-medium text-sm block mb-1">Extrapolative Forecasting</span>
                  <p className="text-gray-400 text-xs">
                    Forecasts (30m, 1h, 4h) are computed by fitting a linear trend (slope) to the last 10 minutes of server readings. The future coordinates are projected forward and processed by the Random Forest models to yield anticipated failure risks.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Federated Learning Panel */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-lg font-semibold text-accentGreen flex items-center gap-2 mb-4">
              <Layers size={20} />
              Federated Learning Concepts
            </h3>
            
            <div className="text-gray-300 text-sm leading-relaxed space-y-3">
              <p>
                In high-security bank systems and distributed networks, transmitting raw server health metrics to a single dashboard creates bandwidth strain and security vulnerabilities.
              </p>
              <div className="p-4 bg-emerald-950/10 border border-emerald-900/30 rounded-xl flex flex-col md:flex-row gap-4 mt-2">
                <div className="flex-1">
                  <strong className="text-white text-xs block mb-1">Local Edge Training</strong>
                  <p className="text-gray-400 text-[11px] leading-normal">
                    Each individual server acts as an edge node, training model weights locally on its own CPU/RAM cycles based on its unique workload profile.
                  </p>
                </div>
                <div className="flex-1">
                  <strong className="text-white text-xs block mb-1">Weight Aggregation (FedAvg)</strong>
                  <p className="text-gray-400 text-[11px] leading-normal">
                    Instead of raw logs, nodes only transmit parameter weights. An aggregator combines these weights to improve the global classifier.
                  </p>
                </div>
                <div className="flex-1">
                  <strong className="text-white text-xs block mb-1">Privacy Preserving</strong>
                  <p className="text-gray-400 text-[11px] leading-normal">
                    Database schemas, transactional server loads, and sensitive client logs never leave the node boundary, securing local networks.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Domains and IoT */}
        <div className="space-y-6">
          {/* Domain Use Cases */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
              <Server size={18} className="text-accentYellow" />
              Target Industries
            </h3>
            <div className="space-y-4">
              {useCases.map((uc, i) => {
                const Icon = uc.icon;
                return (
                  <div key={i} className="flex gap-3">
                    <div className="p-2 rounded-lg bg-gray-800/80 text-accentYellow shrink-0 self-start">
                      <Icon size={16} />
                    </div>
                    <div>
                      <span className="font-semibold text-sm text-gray-200 block">{uc.title}</span>
                      <span className="text-xs text-gray-400">{uc.desc}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* IoT Sensor Placeholder */}
          <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
            <div className="absolute right-2 top-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accentRed opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-accentRed"></span>
              </span>
            </div>
            
            <h3 className="text-md font-semibold text-white flex items-center gap-2 mb-3">
              <Radio size={16} className="text-accentRed" />
              IoT Rack Integration
            </h3>
            <p className="text-gray-400 text-xs leading-normal mb-4">
              Connect external telemetry modules directly. Standard placeholders verify cabinet hardware status:
            </p>
            
            <div className="space-y-2 text-xs">
              <div className="flex justify-between p-2 bg-gray-950/40 border border-gray-800 rounded-lg">
                <span className="text-gray-400">Rack Door Sensor:</span>
                <span className="text-emerald-500 font-bold">LOCKED</span>
              </div>
              <div className="flex justify-between p-2 bg-gray-950/40 border border-gray-800 rounded-lg">
                <span className="text-gray-400">Ambient Intake Temp:</span>
                <span className="text-white font-bold">22.4 °C</span>
              </div>
              <div className="flex justify-between p-2 bg-gray-950/40 border border-gray-800 rounded-lg">
                <span className="text-gray-400">Fans RPM (Rack 4A):</span>
                <span className="text-white font-bold">4,200 RPM</span>
              </div>
              <div className="flex justify-between p-2 bg-gray-950/40 border border-gray-800 rounded-lg">
                <span className="text-gray-400">Intrusion Sensor:</span>
                <span className="text-emerald-500 font-bold">SECURE</span>
              </div>
            </div>
            
            <div className="mt-4 pt-3 border-t border-gray-800/80 text-center">
              <span className="text-[10px] text-gray-500 font-medium">
                MQTT Stream: <code className="text-accentRed">mqtt://broker.local:1883</code>
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AboutInfo;
