import React, { useState } from 'react';
import { SystemLog, LogType } from '../types/schema';
import { 
  Terminal, 
  Info, 
  Activity, 
  AlertTriangle, 
  DollarSign, 
  Trash2, 
  Clock, 
  ChevronDown, 
  ChevronUp 
} from 'lucide-react';

interface AuditTrailProps {
  logs: SystemLog[];
  onClearLogs?: () => void;
}

export const AuditTrail: React.FC<AuditTrailProps> = ({ logs, onClearLogs }) => {
  const [logFilter, setLogFilter] = useState<'ALL' | LogType>('ALL');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // Filter logs locally based on selected tab
  const filteredLogs = logs.filter(log => {
    if (logFilter === 'ALL') return true;
    return log.type === logFilter;
  });

  const getLogColors = (type: LogType) => {
    switch (type) {
      case 'FINANCIAL':
        return {
          text: 'text-emerald-400',
          bg: 'bg-emerald-950/40',
          border: 'border-emerald-900/50',
          icon: <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
        };
      case 'WARNING':
        return {
          text: 'text-rose-400 font-bold',
          bg: 'bg-rose-950/40',
          border: 'border-rose-900/50',
          icon: <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
        };
      case 'ACTION':
        return {
          text: 'text-sky-400',
          bg: 'bg-sky-950/40',
          border: 'border-sky-900/50',
          icon: <Activity className="w-3.5 h-3.5 text-sky-400" />
        };
      case 'INFO':
      default:
        return {
          text: 'text-indigo-300',
          bg: 'bg-indigo-950/40',
          border: 'border-indigo-900/50',
          icon: <Info className="w-3.5 h-3.5 text-indigo-300" />
        };
    }
  };

  const toggleExpand = (id: string) => {
    if (expandedLogId === id) {
      setExpandedLogId(null);
    } else {
      setExpandedLogId(id);
    }
  };

  const handleClearClick = async () => {
    if (window.confirm("Are you sure you want to clear all system logs from the server?")) {
      try {
        const response = await fetch('/api/logs', {
          method: 'DELETE'
        });
        if (response.ok) {
          if (onClearLogs) {
            onClearLogs();
          }
        }
      } catch (error) {
        console.error("Failed to clear logs on server:", error);
      }
    }
  };

  return (
    <section className="bg-slate-900 text-slate-100 rounded-2xl p-6 shadow-2xl border border-slate-800 flex flex-col h-[550px]">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2 font-mono">
          <Terminal size={14} className="text-indigo-400" /> SYSTEM AUDIT TRAIL
        </h2>
        
        <div className="flex items-center gap-3">
          {/* Clear Logs Button */}
          {logs.length > 0 && (
            <button
              onClick={handleClearClick}
              title="Clear All Logs"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/40 hover:text-rose-400 border border-slate-700/60 hover:border-rose-900/50 transition-colors text-slate-400 flex items-center gap-1 text-[10px] font-bold font-mono"
            >
              <Trash2 size={12} />
              <span>CLEAR</span>
            </button>
          )}

          {/* Live Indicator */}
          <span className="flex h-2 w-2 relative" title="System Live Telemetry Connected">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-1 mb-4 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[10px] font-mono">
        {(['ALL', 'INFO', 'ACTION', 'WARNING', 'FINANCIAL'] as const).map(t => (
          <button
            key={t}
            onClick={() => setLogFilter(t)}
            className={`flex-1 py-1 rounded text-center transition-colors ${
              logFilter === t 
                ? 'bg-slate-800 text-white font-bold border border-slate-700' 
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Logs Window */}
      <div className="flex-1 overflow-y-auto space-y-2.5 font-mono text-[11px] custom-scrollbar pr-1 bg-slate-950/60 p-4 rounded-xl border border-slate-950">
        {filteredLogs.length > 0 ? (
          filteredLogs.map(log => {
            const colors = getLogColors(log.type);
            const isExpanded = expandedLogId === log.id;
            const hasMetadata = log.metadata && Object.keys(log.metadata).length > 0;

            return (
              <div 
                key={log.id} 
                className={`border border-slate-900 rounded-lg p-2.5 hover:bg-slate-900/40 transition-colors ${colors.bg} ${colors.border}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Clock size={10} />
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase bg-slate-950 border border-slate-800 flex items-center gap-1 ${colors.text}`}>
                        {colors.icon}
                        {log.type}
                      </span>
                    </div>
                    <p className="text-slate-200 font-medium leading-relaxed mt-1 break-words">
                      {log.message}
                    </p>
                  </div>

                  {/* Expand button for metadata */}
                  {hasMetadata && (
                    <button
                      onClick={() => toggleExpand(log.id)}
                      className="p-1 rounded bg-slate-900/60 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors self-start mt-0.5"
                      title={isExpanded ? "Collapse Details" : "Expand Details"}
                    >
                      {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                  )}
                </div>

                {/* Metadata Panel */}
                {hasMetadata && isExpanded && (
                  <div className="mt-2 text-left">
                    <div className="text-[9px] text-slate-500 mb-1 flex items-center gap-1">
                      <span>payload_metadata.json</span>
                    </div>
                    <pre className="p-2 bg-black/60 rounded text-[9px] text-slate-400 overflow-x-auto max-w-full leading-normal border border-slate-900">
                      {JSON.stringify(log.metadata, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 italic text-center gap-2 py-8">
            <Info size={18} className="text-slate-600 animate-pulse" />
            <span>No system events recorded.</span>
          </div>
        )}
      </div>
    </section>
  );
};
