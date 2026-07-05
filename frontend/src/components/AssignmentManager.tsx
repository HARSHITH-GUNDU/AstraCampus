import React, { useState } from 'react';
import { ClipboardList, PlusCircle, Clock } from 'lucide-react';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';

interface Task {
  id: number;
  title: string;
  course: string;
  due_date: string;
  priority: string;
  status: string;
  estimated_hours: number;
}

interface AssignmentManagerProps {
  tasks: Task[];
  onAddTask: (title: string, course: string, dueDate: string, priority: string, hours: number) => void;
  onUpdateStatus: (taskId: number, newStatus: string) => void;
}

export const AssignmentManager: React.FC<AssignmentManagerProps> = ({ 
  tasks, 
  onAddTask, 
  onUpdateStatus 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [hours, setHours] = useState(2);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !course || !dueDate) return;
    onAddTask(title, course, dueDate, priority, hours);
    setTitle('');
    setCourse('');
    setDueDate('');
    setPriority('Medium');
    setHours(2);
    setIsOpen(false);
  };

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 flex flex-col h-[520px]">
      <div className="flex items-center justify-between mb-4 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-indigo-400" />
          <h3 className="font-semibold text-white text-lg">Assignments Manager</h3>
        </div>
        <Button 
          onClick={() => setIsOpen(true)}
          variant="primary"
          className="flex items-center gap-1.5 text-xs py-1.5 px-3"
        >
          <PlusCircle className="h-4 w-4" /> Add Task
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {tasks.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-400">
            <ClipboardList className="h-10 w-10 text-gray-700 mb-2" />
            <p className="text-sm">No tasks added yet.</p>
          </div>
        ) : (
          tasks.map((task) => (
            <div key={task.id} className="p-4 rounded-xl bg-gray-950/60 border border-gray-850 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h4 className="text-sm font-semibold text-white">{task.title}</h4>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-gray-400">
                  <span className="text-indigo-400 font-medium">{task.course}</span>
                  <span>•</span>
                  <span>Due: {new Date(task.due_date).toLocaleDateString()}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {task.estimated_hours}h
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                  task.priority === 'High' ? 'bg-red-500/10 text-red-400' : 'bg-yellow-500/10 text-yellow-400'
                }`}>
                  {task.priority}
                </span>

                <select
                  value={task.status}
                  onChange={(e) => onUpdateStatus(task.id, e.target.value)}
                  className="bg-gray-900 border border-gray-800 text-xs text-gray-300 rounded px-2 py-1 focus:outline-none focus:border-indigo-500"
                >
                  <option value="To Do">To Do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>
          ))
        )}
      </div>

      <Dialog isOpen={isOpen} onClose={() => setIsOpen(false)} title="Create Academic Assignment">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Assignment Title</label>
            <input 
              type="text" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              placeholder="e.g. Midterm Lab Report"
              className="w-full bg-gray-950 border border-gray-850 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Course Code</label>
              <input 
                type="text" 
                value={course} 
                onChange={(e) => setCourse(e.target.value)} 
                placeholder="e.g. CS-301"
                className="w-full bg-gray-950 border border-gray-850 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Due Date</label>
              <input 
                type="date" 
                value={dueDate} 
                onChange={(e) => setDueDate(e.target.value)} 
                className="w-full bg-gray-950 border border-gray-850 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Priority Level</label>
              <select 
                value={priority} 
                onChange={(e) => setPriority(e.target.value)}
                className="w-full bg-gray-950 border border-gray-850 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Est. Study Hours</label>
              <input 
                type="number" 
                value={hours} 
                onChange={(e) => setHours(Number(e.target.value))} 
                className="w-full bg-gray-950 border border-gray-850 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                min="1"
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-gray-850">
            <Button type="button" variant="secondary" onClick={() => setIsOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Mission</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
