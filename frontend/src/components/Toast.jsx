import React from 'react';
import { X, AlertTriangle, ShieldCheck, Bug } from 'lucide-react';

const Toast = ({ message, severity, onClose }) => {
  const styles = {
    INFO: {
      bg: "bg-blue-950/80 border-blue-900/60",
      icon: ShieldCheck,
      iconColor: "text-blue-400",
      accent: "bg-blue-500",
      title: "Information Alert"
    },
    WARNING: {
      bg: "bg-amber-950/80 border-amber-900/60",
      icon: AlertTriangle,
      iconColor: "text-amber-400",
      accent: "bg-amber-500",
      title: "Warning Alert"
    },
    CRITICAL: {
      bg: "bg-red-950/80 border-red-900/60",
      icon: Bug,
      iconColor: "text-red-400",
      accent: "bg-red-500",
      title: "Critical Failure Alert"
    }
  };

  const config = styles[severity] || styles.INFO;
  const Icon = config.icon;

  React.useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 6000); // Auto close after 6s
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`p-4 rounded-xl border ${config.bg} shadow-lg backdrop-blur-md flex gap-3 relative max-w-sm w-full animate-slide-in`}>
      {/* Accent strip */}
      <div className={`w-1 rounded-full absolute left-0 top-3 bottom-3 ${config.accent}`}></div>
      
      {/* Icon */}
      <div className={`shrink-0 ${config.iconColor} p-1 bg-gray-900/40 rounded-lg h-fit`}>
        <Icon size={18} />
      </div>
      
      {/* Content */}
      <div className="flex-1 pr-4">
        <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-0.5">
          {config.title}
        </h4>
        <p className="text-xs text-gray-300 leading-normal font-medium">{message}</p>
      </div>

      {/* Close button */}
      <button 
        onClick={onClose}
        className="text-gray-500 hover:text-white transition-colors duration-150 shrink-0 absolute right-3 top-3"
      >
        <X size={14} />
      </button>
    </div>
  );
};

export default Toast;
