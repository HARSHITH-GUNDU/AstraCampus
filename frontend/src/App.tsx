import React, { useState } from 'react';
import { GraduationCap, LogIn, UserPlus } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { Button } from './components/ui/Button';

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('astra_token'));
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [major, setMajor] = useState('');
  const [gpa, setGpa] = useState('3.80'); // standard default starting GPA
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Auth username password form data payload
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);

    try {
      const res = await fetch('http://localhost:8000/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formData
      });
      const data = await res.json();
      if (res.ok && data.access_token) {
        localStorage.setItem('astra_token', data.access_token);
        setToken(data.access_token);
      } else {
        setError(data.detail || 'Access credentials invalid.');
      }
    } catch (err) {
      setError('Cannot connect to backend server. Make sure FastAPI port 8000 is active.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('http://localhost:8000/api/v1/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          password,
          full_name: fullName,
          major,
          gpa
        })
      });
      const data = await res.json();
      if (res.ok) {
        setIsRegistering(false);
        setPassword('');
        setError('Registration complete! Please log in.');
      } else {
        setError(data.detail || 'Error during account creation.');
      }
    } catch (err) {
      setError('Cannot connect to server. Check local backend.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('astra_token');
    setToken(null);
  };

  if (token) {
    return <Dashboard token={token} onLogout={handleLogout} />;
  }

  return (
    <div className="min-h-screen bg-[#0b0f19] text-gray-100 flex flex-col justify-center items-center px-4 font-outfit">
      <div className="w-full max-w-md bg-gray-900/60 backdrop-blur-xl border border-gray-800 rounded-2xl p-8 shadow-2xl">
        <div className="flex flex-col items-center mb-6">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-650 flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-3">
            <GraduationCap className="h-6.5 w-6.5 text-white" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">AstraCampus AI</h2>
          <p className="text-xs text-indigo-400 font-semibold uppercase tracking-wider mt-1">Autonomous Academic Operating System</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-indigo-950/20 border border-indigo-900/30 text-xs text-indigo-300 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4">
          {isRegistering && (
            <>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Full Name</label>
                <input 
                  type="text" 
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full bg-gray-950 border border-gray-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Major</label>
                  <input 
                    type="text" 
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    placeholder="e.g. Computer Science"
                    className="w-full bg-gray-950 border border-gray-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Target GPA</label>
                  <input 
                    type="text" 
                    value={gpa}
                    onChange={(e) => setGpa(e.target.value)}
                    className="w-full bg-gray-950 border border-gray-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Email Address</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. student@university.edu"
              className="w-full bg-gray-950 border border-gray-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-gray-950 border border-gray-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          <Button type="submit" variant="primary" className="w-full flex justify-center items-center gap-2 py-2.5 mt-2">
            {isRegistering ? <UserPlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
            {isRegistering ? "Create Student Account" : "Access Operating System"}
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-gray-850 text-center">
          <button 
            onClick={() => { setIsRegistering(!isRegistering); setError(''); }}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
          >
            {isRegistering ? "Already have an account? Sign In" : "Need an Academic OS Profile? Sign Up"}
          </button>
        </div>
      </div>
    </div>
  );
}
