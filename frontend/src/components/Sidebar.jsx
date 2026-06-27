import React from 'react';
import { 
  LayoutDashboard, 
  Cpu, 
  FileText, 
  BarChart3, 
  Settings, 
  Info,
  ShieldAlert,
  Server,
  Activity
} from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab, servers }) => {
  // Aggregate health status counts
  const stats = React.useMemo(() => {
    const counts = { Healthy: 0, Warning: 0, Critical: 0 };
    servers.forEach(s => {
      if (counts[s.status] !== undefined) {
        counts[s.status]++;
      } else {
        counts.Healthy++; // Default fallback
      }
    });
    return counts;
  }, [servers]);

  const navItems = [
    { id: 'dashboard', label: 'Live Dashboard', icon: LayoutDashboard },
    { id: 'prediction', label: 'Failure Prediction', icon: Cpu },
    { id: 'logs', label: 'Log Analysis', icon: FileText },
    { id: 'historical', label: 'Historical Reports', icon: BarChart3 },
    { id: 'admin', label: 'Admin Configuration', icon: Settings },
    { id: 'about', label: 'Info & Architecture', icon: Info },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-gray-800 flex flex-col h-screen fixed left-0 top-0 z-20">
      {/* Brand Header */}
      <div className="p-6 border-b border-gray-800 flex items-center gap-3">
        <div className="p-2 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-lg text-white glow-cyan">
          <Activity size={20} className="animate-pulse" />
        </div>
        <div>
          <h1 className="font-bold text-sm tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-white via-gray-200 to-gray-400">
            AETHER GUARD
          </h1>
          <span className="text-[10px] text-accentCyan font-semibold uppercase tracking-widest">
            AI Server Shield
          </span>
        </div>
      </div>

      {/* Health Status Aggregator */}
      <div className="p-4 mx-4 my-5 bg-gray-950/60 rounded-xl border border-gray-800/80">
        <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-3">
          SYSTEM HEALTH POOL
        </span>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 bg-emerald-950/20 border border-emerald-900/30 rounded-lg">
            <span className="text-emerald-500 font-semibold text-lg block">{stats.Healthy}</span>
            <span className="text-[9px] text-emerald-600 uppercase font-bold">Healthy</span>
          </div>
          <div className="p-2 bg-amber-950/20 border border-amber-900/30 rounded-lg">
            <span className="text-amber-500 font-semibold text-lg block">{stats.Warning}</span>
            <span className="text-[9px] text-amber-600 uppercase font-bold">Warn</span>
          </div>
          <div className="p-2 bg-rose-950/20 border border-rose-900/30 rounded-lg">
            <span className="text-rose-500 font-semibold text-lg block">{stats.Critical}</span>
            <span className="text-[9px] text-rose-600 uppercase font-bold">Crit</span>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group ${
                isActive 
                  ? 'bg-gradient-to-r from-accentCyan/20 to-accentBlue/10 text-accentCyan border-l-4 border-accentCyan shadow-[inset_1px_0_0_rgba(255,255,255,0.05)]' 
                  : 'text-gray-400 hover:bg-gray-800/50 hover:text-white'
              }`}
            >
              <Icon 
                size={18} 
                className={`transition-colors duration-200 ${
                  isActive ? 'text-accentCyan' : 'text-gray-400 group-hover:text-white'
                }`} 
              />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Info Badge at bottom */}
      <div className="p-4 border-t border-gray-800 text-center bg-gray-950/40">
        <div className="flex items-center justify-center gap-2 text-xs text-gray-500 font-medium">
          <Server size={14} className="text-accentBlue" />
          <span>v1.0.0-Beta (ML enabled)</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
