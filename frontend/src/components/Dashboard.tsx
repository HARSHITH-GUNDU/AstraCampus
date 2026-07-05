import React, { useState, useEffect } from 'react';
import { LayoutDashboard, GraduationCap, ClipboardList, CalendarRange, FileText, HelpCircle, BarChart3, LogOut, Sun, Moon } from 'lucide-react';

// Subcomponents
import { ChatAssistant } from './ChatAssistant';
import { TodayMission } from './TodayMission';
import { AcademicPlanner } from './AcademicPlanner';
import { AssignmentManager } from './AssignmentManager';
import { CalendarView } from './CalendarView';
import { PdfSummarizer } from './PdfSummarizer';
import { QuizGenerator } from './QuizGenerator';
import { ProgressAnalytics } from './ProgressAnalytics';
import { AgentActivityPanel } from './AgentActivityPanel';

interface DashboardProps {
  token: string;
  onLogout: () => void;
}

interface Task {
  id: number;
  title: string;
  course: string;
  due_date: string;
  priority: string;
  status: string;
  estimated_hours: number;
}

interface Log {
  id: number;
  agent_name: string;
  action_type: string;
  details: string;
  timestamp: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ token, onLogout }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activities, setActivities] = useState<Log[]>([]);
  const [metrics, setMetrics] = useState({
    total_tasks: 0,
    completed_tasks: 0,
    pending_tasks: 0,
    completion_rate: 100,
    total_study_hours: 0,
    gpa: 'N/A',
    major: ''
  });
  const [darkMode, setDarkMode] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const authHeaders = { 'Authorization': `Bearer ${token}` };
      
      const metricsRes = await fetch('http://localhost:8000/api/v1/dashboard/metrics', { headers: authHeaders });
      const metricsData = await metricsRes.json();
      setMetrics(metricsData);
      
      const tasksRes = await fetch('http://localhost:8000/api/v1/dashboard/tasks', { headers: authHeaders });
      const tasksData = await tasksRes.json();
      if (Array.isArray(tasksData)) setTasks(tasksData);
      
      const actRes = await fetch('http://localhost:8000/api/v1/dashboard/activities', { headers: authHeaders });
      const actData = await actRes.json();
      if (Array.isArray(actData)) setActivities(actData);

    } catch (err) {
      console.error("Error fetching dashboard data", err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  const handleAddTask = async (title: string, course: string, dueDate: string, priority: string, hours: number) => {
    try {
      const res = await fetch('http://localhost:8000/api/v1/dashboard/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          course,
          due_date: new Date(dueDate).toISOString(),
          priority,
          estimated_hours: hours,
          status: 'To Do'
        })
      });
      if (res.ok) {
        fetchDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStatus = async (taskId: number, newStatus: string) => {
    const task = tasks.find((t: Task) => t.id === taskId);
    if (!task) return;
    try {
      const res = await fetch(`http://localhost:8000/api/v1/dashboard/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: task.title,
          course: task.course,
          due_date: task.due_date,
          priority: task.priority,
          estimated_hours: task.estimated_hours,
          status: newStatus
        })
      });
      if (res.ok) {
        fetchDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCompleteTask = async (taskId: number) => {
    await handleUpdateStatus(taskId, 'Completed');
  };

  const tabs = [
    { id: 'overview', name: 'Overview', icon: LayoutDashboard },
    { id: 'tasks', name: 'Assignments', icon: ClipboardList },
    { id: 'planner', name: 'Weekly Planner', icon: CalendarRange },
    { id: 'materials', name: 'Resources (PDF)', icon: FileText },
    { id: 'quizzes', name: 'Quiz Deck', icon: HelpCircle },
    { id: 'analytics', name: 'Analytics', icon: BarChart3 }
  ];

  return (
    <div className={`min-h-screen ${darkMode ? 'bg-[#0b0f19] text-gray-100' : 'bg-gray-100 text-gray-900'} transition-colors duration-300 font-outfit`}>
      {/* Sidebar Navigation */}
      <div className={`fixed inset-y-0 left-0 w-64 border-r ${darkMode ? 'border-gray-800 bg-gray-900/50' : 'border-gray-200 bg-white'} backdrop-blur-xl flex flex-col z-30 transition-colors`}>
        {/* Premium AstraCampus AI Logo */}
        <div className={`h-16 flex items-center gap-3 px-6 border-b ${darkMode ? 'border-gray-800' : 'border-gray-200'}`}>
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <GraduationCap className="h-5.5 w-5.5 text-white" />
          </div>
          <div>
            <h1 className={`text-base font-bold tracking-tight ${darkMode ? 'bg-gradient-to-r from-white via-indigo-200 to-indigo-400' : 'text-gray-900'} bg-clip-text text-transparent`}>AstraCampus AI</h1>
            <span className="text-[9px] text-indigo-550 uppercase tracking-widest font-bold font-mono">Academic OS</span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-4 space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-200 ${
                  activeTab === tab.id 
                    ? 'bg-indigo-600/10 border border-indigo-500/20 text-indigo-600 shadow-inner' 
                    : darkMode ? 'text-gray-400 hover:bg-gray-800/40 hover:text-white border border-transparent' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-transparent'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                {tab.name}
              </button>
            );
          })}
        </nav>

        {/* Footer info & Logout */}
        <div className={`p-4 border-t ${darkMode ? 'border-gray-800' : 'border-gray-200'} space-y-3`}>
          <div className="flex items-center justify-between px-2">
            <span className="text-[10px] text-gray-500 font-semibold tracking-wider uppercase">Theme</span>
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className={`p-1.5 rounded-lg border transition ${
                darkMode ? 'bg-gray-950/60 border-gray-850 hover:bg-gray-800 text-gray-400 hover:text-white' : 'bg-gray-100 border-gray-255 hover:bg-gray-200 text-gray-600'
              }`}
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
          <button 
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-red-500 hover:bg-red-500/10 rounded-xl transition"
          >
            <LogOut className="h-4 w-4" /> Logout Account
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="pl-64 min-h-screen flex flex-col">
        {/* Header */}
        <header className={`h-16 border-b ${darkMode ? 'border-gray-800 bg-gray-900/30' : 'border-gray-200 bg-white/70'} backdrop-blur-md px-8 flex items-center justify-between shrink-0 transition-colors`}>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Major:</span>
            <span className={`text-xs font-bold bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20 ${darkMode ? 'text-white' : 'text-indigo-650'}`}>{metrics.major || "Not set"}</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Current GPA:</span>
            <span className="text-xs font-extrabold text-emerald-500 bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-500/20">{metrics.gpa}</span>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-8 overflow-y-auto">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Grid 1: Chat Assistant & Focus Metrics */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <ChatAssistant token={token} onRefreshMetrics={fetchDashboardData} />
                </div>
                <div className="space-y-6">
                  <TodayMission tasks={tasks} onCompleteTask={handleCompleteTask} />
                  <AgentActivityPanel logs={activities} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tasks' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <AssignmentManager tasks={tasks} onAddTask={handleAddTask} onUpdateStatus={handleUpdateStatus} />
              </div>
              <div>
                <CalendarView tasks={tasks} />
              </div>
            </div>
          )}

          {activeTab === 'planner' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <AcademicPlanner token={token} />
              </div>
              <div>
                <CalendarView tasks={tasks} />
              </div>
            </div>
          )}

          {activeTab === 'materials' && (
            <div className="max-w-5xl mx-auto">
              <PdfSummarizer token={token} />
            </div>
          )}

          {activeTab === 'quizzes' && (
            <div className="max-w-4xl mx-auto">
              <QuizGenerator token={token} />
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="max-w-5xl mx-auto">
              <ProgressAnalytics metrics={metrics} token={token} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
