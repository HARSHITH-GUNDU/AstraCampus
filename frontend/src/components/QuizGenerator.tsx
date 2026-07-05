import React, { useState, useEffect } from 'react';
import { HelpCircle, RefreshCw, Layers, CheckCircle2 } from 'lucide-react';
import { Button } from './ui/Button';

interface QuizCard {
  id: number;
  course: string;
  question: string;
  answer: string;
}

interface QuizGeneratorProps {
  token: string;
}

export const QuizGenerator: React.FC<QuizGeneratorProps> = ({ token }) => {
  const [quizzes, setQuizzes] = useState<QuizCard[]>([]);
  const [course, setCourse] = useState('');
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [revealedIds, setRevealedIds] = useState<number[]>([]);

  const fetchQuizzes = async () => {
    setLoadingList(true);
    try {
      const res = await fetch('http://localhost:8000/api/v1/study/quizzes', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setQuizzes(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchQuizzes();
  }, [token]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course || !topic || generating) return;
    setGenerating(true);
    try {
      const res = await fetch('http://localhost:8000/api/v1/study/generate-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ course, topic })
      });
      const data = await res.json();
      if (data.success) {
        setCourse('');
        setTopic('');
        fetchQuizzes();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGenerating(false);
    }
  };

  const toggleReveal = (id: number) => {
    if (revealedIds.includes(id)) {
      setRevealedIds(revealedIds.filter(x => x !== id));
    } else {
      setRevealedIds([...revealedIds, id]);
    }
  };

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 flex flex-col h-[520px]">
      <div className="flex items-center gap-2 mb-4 border-b border-gray-800 pb-3">
        <HelpCircle className="h-5 w-5 text-indigo-400" />
        <h3 className="font-semibold text-white text-lg">AI Quiz & Flashcards Generator</h3>
      </div>

      <form onSubmit={handleGenerate} className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4 shrink-0">
        <input 
          type="text" 
          value={course} 
          onChange={(e) => setCourse(e.target.value)} 
          placeholder="Course Code (e.g. CS-301)"
          className="bg-gray-950 border border-gray-850 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
          required
        />
        <input 
          type="text" 
          value={topic} 
          onChange={(e) => setTopic(e.target.value)} 
          placeholder="Topic (e.g. Big O Notation)"
          className="bg-gray-950 border border-gray-850 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
          required
        />
        <Button 
          type="submit" 
          disabled={generating}
          variant="primary"
          className="text-xs py-2"
        >
          {generating ? <RefreshCw className="h-3.5 w-3.5 animate-spin mx-auto" /> : "Generate Cards"}
        </Button>
      </form>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {loadingList ? (
          <div className="h-full flex items-center justify-center"><RefreshCw className="h-6 w-6 animate-spin text-indigo-400" /></div>
        ) : quizzes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 border border-dashed border-gray-850 rounded-xl py-8">
            <Layers className="h-10 w-10 text-gray-700 mb-2" />
            <p className="text-xs font-semibold text-white">No flashcards available</p>
            <p className="text-[10px] text-gray-400 max-w-[200px] mx-auto mt-0.5">Use the prompt fields above to create exam practice quiz cards.</p>
          </div>
        ) : (
          quizzes.map((q) => (
            <div key={q.id} className="p-4 rounded-xl bg-gray-950/60 border border-gray-850 hover:border-gray-800 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 font-bold uppercase tracking-wider">{q.course}</span>
                <button 
                  onClick={() => toggleReveal(q.id)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                >
                  {revealedIds.includes(q.id) ? "Hide Answer" : "Show Answer"}
                </button>
              </div>
              <p className="text-xs font-semibold text-white leading-relaxed">{q.question}</p>
              {revealedIds.includes(q.id) && (
                <div className="mt-3 pt-2.5 border-t border-gray-850 flex gap-2 animate-fade-in">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-emerald-300 leading-relaxed font-medium">{q.answer}</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
