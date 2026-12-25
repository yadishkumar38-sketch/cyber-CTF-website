import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CyberLogo } from '../components/common/CyberLogo';
import { Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, Key, UserCheck } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOrUsername || !password) {
      setError('Please provide your handle/email and passphrase.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await login(emailOrUsername, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (type: 'admin' | 'player') => {
    if (type === 'admin') {
      setEmailOrUsername('admin@cybernove.org');
      setPassword('CyberNove#2026');
    } else {
      setEmailOrUsername('player1@cybernove.org');
      setPassword('CyberNove#2026');
    }
    setError(null);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 bg-grid-cyber font-mono">
      <div className="w-full max-w-md space-y-6">
        {/* Branding header */}
        <div className="text-center space-y-2">
          <CyberLogo size="lg" className="justify-center" />
          <h2 className="text-xl font-bold text-white tracking-wide mt-4">
            Operative Authentication
          </h2>
          <p className="text-xs text-slate-400 font-sans">
            Enter cryptographic credentials to initialize arena session.
          </p>
        </div>

        {/* Demo Fast-Login Presets */}
        <div className="p-4 rounded-xl bg-[#090F1D] border border-[#1E293B] space-y-2">
          <div className="text-[11px] font-bold text-[#00F0FF] uppercase flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5" /> Quick Demo Credentials:
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleQuickFill('player')}
              className="px-3 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-slate-300 border border-slate-700/80 hover:text-white transition-all text-left flex flex-col"
            >
              <span className="font-bold text-[#00FF88]">Player Demo</span>
              <span className="text-[10px] text-slate-500">player1@cybernove.org</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('admin')}
              className="px-3 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-slate-300 border border-slate-700/80 hover:text-white transition-all text-left flex flex-col"
            >
              <span className="font-bold text-red-400">Admin Demo</span>
              <span className="text-[10px] text-slate-500">admin@cybernove.org</span>
            </button>
          </div>
        </div>

        {/* Login Card */}
        <div className="p-8 rounded-2xl bg-[#0B1120] border border-[#1E293B] shadow-2xl space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-slate-300 font-bold block">
                Handle or Email Address
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={emailOrUsername}
                  onChange={(e) => setEmailOrUsername(e.target.value)}
                  placeholder="operative_handle or user@email.com"
                  className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-4 py-3 text-white outline-none transition-colors"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-slate-300 font-bold block">
                  Passphrase
                </label>
                <Link
                  to="/forgot-password"
                  className="text-[11px] text-[#00F0FF] hover:underline"
                >
                  Forgot Key?
                </Link>
              </div>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-4 py-3 text-white outline-none transition-colors"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 transition-all text-xs flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,255,136,0.3)] disabled:opacity-50 mt-2"
            >
              {loading ? (
                'Decrypting Session...'
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" /> Authenticate Session
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-[#1E293B] text-center text-xs text-slate-400 font-sans">
            Don't have an operative ID?{' '}
            <Link to="/register" className="text-[#00FF88] font-mono hover:underline font-bold">
              Join the Arena &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
