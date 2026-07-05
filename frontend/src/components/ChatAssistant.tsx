import React, { useState } from 'react';
import { Send, Bot, Sparkles, User, RefreshCw } from 'lucide-react';

interface ChatMessage {
  sender: 'user' | 'agent';
  agentName?: string;
  text: string;
}

interface ChatAssistantProps {
  token: string;
  onRefreshMetrics: () => void;
}

export const ChatAssistant: React.FC<ChatAssistantProps> = ({ token, onRefreshMetrics }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { sender: 'agent', agentName: 'Coordinator Agent', text: 'Hello! I am your AstraCampus AI Coordinator. Ask me to create a weekly study plan, test your progress, or help summarize resource materials.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userQuery = input;
    setInput('');
    setMessages(prev => [...prev, { sender: 'user', text: userQuery }]);
    setLoading(true);

    try {
      const res = await fetch('http://localhost:8000/api/v1/dashboard/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: userQuery })
      });
      const data = await res.json();
      
      setMessages(prev => [...prev, { 
        sender: 'agent', 
        agentName: data.active_agent, 
        text: data.response 
      }]);
      
      // Dynamic refresh triggers across components
      onRefreshMetrics();
    } catch (err) {
      setMessages(prev => [...prev, { sender: 'agent', agentName: 'System Error', text: 'Failed to reach AstraCampus coordinator. Verify your backend is running.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[520px] rounded-xl border border-gray-800 bg-gray-900/60 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-indigo-950/40 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-indigo-400" />
          <span className="font-semibold text-white">Academic Co-Pilot Chat</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400">
          <Sparkles className="h-3.5 w-3.5 animate-pulse" />
          Multi-Agent Routed
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            {m.sender !== 'user' && (
              <div className="h-8 w-8 rounded-lg bg-indigo-900/60 border border-indigo-700/50 flex items-center justify-center shrink-0">
                <Bot className="h-4.5 w-4.5 text-indigo-400" />
              </div>
            )}
            <div className={`max-w-[75%] rounded-xl p-3 text-sm ${
              m.sender === 'user' 
                ? 'bg-indigo-650 text-white rounded-tr-none' 
                : 'bg-gray-800/80 text-gray-200 border border-gray-700/50 rounded-tl-none'
            }`}>
              {m.agentName && (
                <div className="text-[10px] uppercase tracking-wider font-semibold text-indigo-400 mb-1">
                  {m.agentName}
                </div>
              )}
              <div className="whitespace-pre-line leading-relaxed">{m.text}</div>
            </div>
            {m.sender === 'user' && (
              <div className="h-8 w-8 rounded-lg bg-gray-850 flex items-center justify-center shrink-0 border border-gray-700">
                <User className="h-4.5 w-4.5 text-gray-300" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex gap-3 justify-start items-center">
            <div className="h-8 w-8 rounded-lg bg-indigo-900/60 flex items-center justify-center animate-spin">
              <RefreshCw className="h-4.5 w-4.5 text-indigo-400" />
            </div>
            <span className="text-xs text-indigo-400 animate-pulse font-medium">Orchestrating agent consensus...</span>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} className="p-3 bg-gray-900 border-t border-gray-800 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask planner for a study plan, or summarize material..."
          className="flex-1 px-4 py-2 text-sm bg-gray-950 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-indigo-500 transition"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading}
          className="p-2.5 bg-indigo-650 hover:bg-indigo-750 text-white rounded-lg transition-colors flex items-center justify-center shadow-lg shadow-indigo-600/20 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};
