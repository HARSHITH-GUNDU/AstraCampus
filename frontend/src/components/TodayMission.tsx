import React from 'react';
import { Target, CheckCircle2 } from 'lucide-react';

interface Task {
  id: number;
  title: string;
  course: string;
  due_date: string;
  priority: string;
  status: string;
}

interface TodayMissionProps {
  tasks: Task[];
  onCompleteTask: (taskId: number) => void;
}

export const TodayMission: React.FC<TodayMissionProps> = ({ tasks, onCompleteTask }) => {
  // Filter high priority and non-completed items
  const activeMissions = tasks.filter(t => t.status !== 'Completed').slice(0, 3);

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 flex flex-col h-[280px]">
      <div className="flex items-center gap-2 mb-4">
        <Target className="h-5 w-5 text-indigo-400" />
        <h3 className="font-semibold text-white text-lg">Today's Focus Mission</h3>
      </div>
      
      {activeMissions.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-400 mb-2" />
          <p className="text-sm font-medium text-white">All clear!</p>
          <p className="text-xs text-gray-400">No pending assignments due today.</p>
        </div>
      ) : (
        <div className="flex-1 space-y-3 overflow-y-auto pr-1">
          {activeMissions.map((task) => (
            <div key={task.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-950/60 border border-gray-880 hover:border-gray-700 transition">
              <div className="flex flex-col min-w-0 pr-2">
                <span className="text-sm font-medium text-white truncate">{task.title}</span>
                <span className="text-xs text-indigo-400 font-semibold uppercase tracking-wider">{task.course}</span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                  task.priority === 'High' ? 'bg-red-500/10 text-red-400' : 'bg-yellow-500/10 text-yellow-400'
                }`}>
                  {task.priority}
                </span>
                <button
                  onClick={() => onCompleteTask(task.id)}
                  className="p-1 rounded bg-indigo-600/10 text-indigo-400 hover:bg-indigo-600 hover:text-white transition-colors"
                  title="Mark Completed"
                >
                  <CheckCircle2 className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
