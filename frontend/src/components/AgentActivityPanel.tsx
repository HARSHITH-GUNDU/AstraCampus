import React from 'react';
import { ShieldCheck, Activity, Cpu } from 'lucide-react';

interface Log {
  id: number;
  agent_name: string;
  action_type: string;
  details: string;
  timestamp: string;
}

interface AgentActivityPanelProps {
  logs: Log[];
}

export const AgentActivityPanel: React.FC<AgentActivityPanelProps> = ({ logs }) => {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 flex flex-col h-[280px]">
      <div className="flex items-center justify-between mb-4 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-indigo-400" />
          <h3 className="font-semibold text-white text-lg font-outfit">Multi-Agent Activity Log</h3>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
          <ShieldCheck className="h-3.5 w-3.5" /> Secure MCP
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
        {logs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-500">
            <Cpu className="h-8 w-8 text-gray-800 mb-1.5" />
            <p className="text-xs">No recorded agent activity.</p>
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="p-3 bg-gray-950/60 border border-gray-850 rounded-lg hover:border-gray-800 transition flex items-start gap-2.5">
              <div className="p-1 rounded bg-indigo-500/10 text-indigo-400 shrink-0">
                <Cpu className="h-3.5 w-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white truncate">{log.agent_name}</span>
                  <span className="text-[9px] text-gray-500 font-medium shrink-0">{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
                <span className="text-[10px] text-indigo-400 font-semibold uppercase tracking-wider block mt-0.5">{log.action_type}</span>
                <p className="text-xs text-gray-300 mt-1 leading-relaxed">{log.details}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
