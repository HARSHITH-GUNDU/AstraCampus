import React from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

interface Task {
  id: number;
  title: string;
  course: string;
  due_date: string;
  priority: string;
}

interface CalendarViewProps {
  tasks: Task[];
}

export const CalendarView: React.FC<CalendarViewProps> = ({ tasks }) => {
  const today = new Date();
  const currentMonth = today.toLocaleString('default', { month: 'long' });
  const currentYear = today.getFullYear();

  // Simple layout mapping tasks to calendar dates
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 flex flex-col h-[520px]">
      <div className="flex items-center justify-between mb-4 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-indigo-400" />
          <h3 className="font-semibold text-white text-lg">Academic Calendar</h3>
        </div>
        <div className="flex items-center gap-3">
          <button className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white transition">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs font-semibold text-white tracking-wider uppercase">{currentMonth} {currentYear}</span>
          <button className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white transition">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-gray-400 mb-2">
        <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
      </div>

      <div className="grid grid-cols-7 grid-rows-5 gap-1.5 flex-1">
        {Array.from({ length: 35 }).map((_, idx) => {
          const dayNumber = (idx % 31) + 1;
          const dayTasks = tasks.filter(t => {
            const d = new Date(t.due_date);
            return d.getDate() === dayNumber && d.getMonth() === today.getMonth();
          });

          return (
            <div key={idx} className="bg-gray-950/60 border border-gray-850 rounded-lg p-1.5 flex flex-col justify-between hover:border-gray-700 transition min-h-[68px]">
              <span className={`text-[10px] self-start font-bold ${
                dayNumber === today.getDate() ? 'text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded' : 'text-gray-500'
              }`}>
                {dayNumber}
              </span>
              <div className="space-y-0.5 overflow-hidden">
                {dayTasks.slice(0, 2).map(t => (
                  <div 
                    key={t.id} 
                    className={`text-[8px] font-semibold py-0.5 px-1 rounded truncate text-left ${
                      t.priority === 'High' ? 'bg-red-500/10 text-red-400' : 'bg-indigo-500/10 text-indigo-400'
                    }`}
                    title={t.title}
                  >
                    {t.title}
                  </div>
                ))}
                {dayTasks.length > 2 && (
                  <div className="text-[7px] text-gray-400 text-left font-medium">+{dayTasks.length - 2} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
