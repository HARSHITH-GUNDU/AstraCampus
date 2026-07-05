import React, { useState } from 'react';
import { CalendarRange, Sparkles, RefreshCw } from 'lucide-react';
import { Button } from './ui/Button';

interface AcademicPlannerProps {
  token: string;
}

export const AcademicPlanner: React.FC<AcademicPlannerProps> = ({ token }) => {
  const [loading, setLoading] = useState(false);
  const [planHtml, setPlanHtml] = useState<string>('');

  const generateWeeklyPlan = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/v1/dashboard/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: "generate study plan schedule calendar" })
      });
      const data = await res.json();
      setPlanHtml(data.response);
    } catch (err) {
      setPlanHtml("Error connecting to planner agent. Verify api backend server is operational.");
    } finally {
      setLoading(false);
    }
  };

  const renderPlanText = (text: string) => {
    // Basic Markdown Table Parser
    const lines = text.split('\n');
    const tableRows: string[][] = [];
    let isTable = false;

    const parsedElements = lines.map((line, idx) => {
      const trimmed = line.trim();
      
      // Table detection
      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        isTable = true;
        if (trimmed.includes('---')) return null; // Skip separators
        const cells = trimmed.split('|').map(c => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
        tableRows.push(cells);
        return null;
      }

      // If we were parsing a table and the table ended, render the table
      if (isTable && (!trimmed.startsWith('|') || idx === lines.length - 1)) {
        isTable = false;
        const currentRows = [...tableRows];
        tableRows.length = 0; // Clear
        
        return (
          <div key={`table-${idx}`} className="overflow-x-auto my-4 rounded-lg border border-gray-800 bg-gray-950/60 shadow-lg">
            <table className="min-w-full divide-y divide-gray-800 text-xs">
              <thead className="bg-indigo-950/30 text-indigo-400 font-bold uppercase tracking-wider">
                <tr>
                  {currentRows[0]?.map((cell, cIdx) => (
                    <th key={cIdx} className="px-4 py-3 text-left font-semibold">{cell}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-850 text-gray-300">
                {currentRows.slice(1).map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-gray-900/40 transition-colors">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-3">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      if (trimmed.startsWith('###')) {
        return <h3 key={idx} className="text-base font-bold text-indigo-400 mt-4 mb-2">{trimmed.replace('###', '').trim()}</h3>;
      }
      if (trimmed.startsWith('##')) {
        return <h2 key={idx} className="text-lg font-bold text-white mt-5 mb-2">{trimmed.replace('##', '').trim()}</h2>;
      }
      if (trimmed.startsWith('#')) {
        return <h1 key={idx} className="text-xl font-extrabold text-white mt-6 mb-3">{trimmed.replace('#', '').trim()}</h1>;
      }
      if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
        return (
          <ul key={idx} className="list-disc list-inside space-y-1 my-1 pl-2">
            <li className="text-xs text-gray-300">{trimmed.substring(1).trim()}</li>
          </ul>
        );
      }

      if (trimmed === '') return <div key={idx} className="h-2" />;

      return <p key={idx} className="text-xs text-gray-300 leading-relaxed my-1.5">{trimmed}</p>;
    });

    return parsedElements;
  };

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 flex flex-col h-[520px]">
      <div className="flex items-center justify-between mb-4 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2">
          <CalendarRange className="h-5 w-5 text-indigo-400" />
          <h3 className="font-semibold text-white text-lg">AI Academic Planner</h3>
        </div>
        <Button 
          onClick={generateWeeklyPlan} 
          disabled={loading}
          variant="secondary"
          className="flex items-center gap-2 text-xs py-1.5 px-3 bg-indigo-950/30 text-indigo-300 border border-indigo-900 hover:bg-indigo-900/40"
        >
          {loading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {planHtml ? "Regenerate" : "Generate Schedule"}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto pr-1">
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
            <RefreshCw className="h-8 w-8 text-indigo-400 animate-spin" />
            <p className="text-sm text-indigo-300 font-medium">Orchestrating study schedule metrics...</p>
          </div>
        ) : planHtml ? (
          <div className="space-y-1">
            {renderPlanText(planHtml)}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-gray-880 rounded-lg">
            <CalendarRange className="h-12 w-12 text-gray-700 mb-3" />
            <p className="text-sm font-semibold text-white">No active study plan generated</p>
            <p className="text-xs text-gray-400 mt-1 max-w-[280px]">Click generate to invoke the Academic Planner Agent using your current assignment timeline.</p>
          </div>
        )}
      </div>
    </div>
  );
};
