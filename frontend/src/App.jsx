import React from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import PredictionEngine from './components/PredictionEngine';
import LogAnalysis from './components/LogAnalysis';
import HistoricalAnalytics from './components/HistoricalAnalytics';
import AdminPanel from './components/AdminPanel';
import AboutInfo from './components/AboutInfo';
import Toast from './components/Toast';
import { api } from './utils/api';
import { ShieldAlert } from 'lucide-react';

function App() {
  const [activeTab, setActiveTab] = React.useState('dashboard');
  const [servers, setServers] = React.useState([]);
  const [activeServer, setActiveServer] = React.useState('');
  const [toasts, setToasts] = React.useState([]);
  
  // Track previous status to raise toasts on status changes
  const prevStatuses = React.useRef({});

  React.useEffect(() => {
    loadServers();
    const interval = setInterval(loadServers, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadServers = async () => {
    try {
      const data = await api.getServers();
      setServers(data);
      
      // Select first server as active on initial load
      if (data.length > 0 && !activeServer) {
        setActiveServer(data[0].id);
      }

      // Raise toast alerts if status degraded
      data.forEach(srv => {
        const prev = prevStatuses.current[srv.id];
        if (prev && prev !== srv.status) {
          if (srv.status === "Critical") {
            addToast(`Server ${srv.id} status degraded to CRITICAL. ML detects imminent failure risk!`, "CRITICAL");
          } else if (srv.status === "Warning") {
            addToast(`Server ${srv.id} is behaving abnormally. Warning thresholds crossed.`, "WARNING");
          } else if (srv.status === "Healthy" && (prev === "Warning" || prev === "Critical")) {
            addToast(`Server ${srv.id} health status restored to Healthy. Self-healing completed.`, "INFO");
          }
        }
        // Update cache
        prevStatuses.current[srv.id] = srv.status;
      });

    } catch (err) {
      console.error("Failed to load servers list:", err);
    }
  };

  const addToast = (message, severity) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, severity }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard 
            servers={servers} 
            activeServer={activeServer} 
            setActiveServer={setActiveServer} 
          />
        );
      case 'prediction':
        return (
          <PredictionEngine 
            activeServer={activeServer} 
            servers={servers}
          />
        );
      case 'logs':
        return <LogAnalysis />;
      case 'historical':
        return <HistoricalAnalytics servers={servers} />;
      case 'admin':
        return (
          <AdminPanel 
            servers={servers} 
            onServersChange={loadServers} 
          />
        );
      case 'about':
        return <AboutInfo />;
      default:
        return <Dashboard servers={servers} activeServer={activeServer} setActiveServer={setActiveServer} />;
    }
  };

  return (
    <div className="min-h-screen bg-darkBg text-gray-100 flex">
      {/* Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        servers={servers} 
      />

      {/* Main Content Area */}
      <main className="flex-1 pl-64 min-h-screen flex flex-col">
        {/* Top Navbar */}
        <header className="h-16 border-b border-gray-800 bg-slate-900/60 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">
              Focused Node:
            </span>
            <span className="px-2.5 py-1 bg-gray-950 border border-gray-800 rounded-lg text-xs font-mono font-bold text-accentCyan">
              {activeServer || "None"}
            </span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-950/20 border border-emerald-900/30 px-3 py-1.5 rounded-xl">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              ML Service Online
            </div>
          </div>
        </header>

        {/* Content Body */}
        <div className="p-8 flex-1 max-w-7xl w-full mx-auto">
          {renderActiveTab()}
        </div>
      </main>

      {/* Toast Notifications Stack */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 w-80">
        {toasts.map(toast => (
          <Toast 
            key={toast.id}
            message={toast.message}
            severity={toast.severity}
            onClose={() => removeToast(toast.id)}
          />
        ))}
      </div>
    </div>
  );
}

export default App;
