import React, { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart2, TrendingUp, Award, Clock, Compass } from 'lucide-react';
import { Button } from './ui/Button';

interface Metrics {
  total_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
  completion_rate: number;
  total_study_hours: number;
  gpa: string;
  major: string;
}

interface ProgressAnalyticsProps {
  metrics: Metrics;
  token: string;
}

export const ProgressAnalytics: React.FC<ProgressAnalyticsProps> = ({ metrics, token }) => {
  const [coachAdvice, setCoachAdvice] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchAdvice = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/v1/dashboard/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: "coach progress analytics summary" })
      });
      const data = await res.json();
      setCoachAdvice(data.response);
    } catch (err) {
      setCoachAdvice("Failed to invoke progress coach agent.");
    } finally {
      setLoading(false);
    }
  };

  // Mock study consistency data
  const data = [
    { name: 'Mon', hours: 2 },
    { name: 'Tue', hours: 4 },
    { name: 'Wed', hours: 1.5 },
    { name: 'Thu', hours: 3 },
    { name: 'Fri', hours: metrics.total_study_hours > 0 ? Math.min(metrics.total_study_hours / 2, 6) : 2 },
    { name: 'Sat', hours: 1 },
    { name: 'Sun', hours: 0 }
  ];

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 flex flex-col h-[520px]">
      <div className="flex items-center justify-between mb-4 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2">
          <BarChart2 className="h-5 w-5 text-indigo-400" />
          <h3 className="font-semibold text-white text-lg">Study Analytics & Progress Coach</h3>
        </div>
        <Button 
          onClick={fetchAdvice}
          disabled={loading}
          variant="secondary"
          className="text-xs py-1.5 px-3 bg-indigo-950/30 text-indigo-300 border border-indigo-900 hover:bg-indigo-900/40"
        >
          {loading ? "Analyzing..." : "Ask Coach"}
        </Button>
      </div>

      {/* Numerical Metrics Cards */}
      <div className="grid grid-cols-3 gap-3 mb-4 shrink-0">
        <div className="bg-gray-950/60 border border-gray-850 p-3 rounded-lg text-center">
          <Award className="h-4 w-4 text-amber-400 mx-auto mb-1" />
          <span className="block text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Student GPA</span>
          <span className="text-sm font-bold text-white mt-0.5 block">{metrics.gpa}</span>
        </div>
        <div className="bg-gray-950/60 border border-gray-850 p-3 rounded-lg text-center">
          <TrendingUp className="h-4 w-4 text-emerald-400 mx-auto mb-1" />
          <span className="block text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Tasks Completed</span>
          <span className="text-sm font-bold text-white mt-0.5 block">{metrics.completed_tasks} / {metrics.total_tasks}</span>
        </div>
        <div className="bg-gray-950/60 border border-gray-850 p-3 rounded-lg text-center">
          <Clock className="h-4 w-4 text-indigo-400 mx-auto mb-1" />
          <span className="block text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Allocated Hours</span>
          <span className="text-sm font-bold text-white mt-0.5 block">{metrics.total_study_hours} Hours</span>
        </div>
      </div>

      {/* Chart */}
      <div className="h-[180px] shrink-0 mb-4 bg-gray-950/40 border border-gray-850 rounded-xl p-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis dataKey="name" stroke="#6b7280" fontSize={10} tickLine={false} />
            <YAxis stroke="#6b7280" fontSize={10} tickLine={false} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', color: '#f3f4f6' }}
              itemStyle={{ color: '#6366f1' }}
            />
            <Area type="monotone" dataKey="hours" stroke="#6366f1" fillOpacity={1} fill="url(#colorHours)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Progress Coach Text Response Area */}
      <div className="flex-1 overflow-y-auto border border-gray-850 bg-gray-950/60 rounded-xl p-3 flex flex-col min-h-0">
        <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5 shrink-0">
          <Compass className="h-3.5 w-3.5" /> Coach Insights
        </h4>
        <div className="flex-1 overflow-y-auto pr-1">
          {coachAdvice ? (
            <div className="text-xs text-gray-300 whitespace-pre-line leading-relaxed">{coachAdvice}</div>
          ) : (
            <p className="text-xs text-gray-500 py-4 text-center my-auto">Click "Ask Coach" to receive performance and workload health recommendations.</p>
          )}
        </div>
      </div>
    </div>
  );
};
