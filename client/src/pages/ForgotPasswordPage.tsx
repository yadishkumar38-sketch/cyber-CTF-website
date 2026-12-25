import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CyberLogo } from '../components/common/CyberLogo';
import { api } from '../services/api';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, Key } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    try {
      setLoading(true);
      setError(null);
      const res = await api.forgotPassword(email);
      setSubmitted(true);
      if (res.devToken) {
        setDevToken(res.devToken);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to dispatch reset request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 bg-grid-cyber font-mono text-xs">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <CyberLogo size="lg" className="justify-center" />
          <h2 className="text-xl font-bold text-white tracking-wide mt-4">
            Passphrase Recovery
          </h2>
          <p className="text-xs text-slate-400 font-sans">
            Request an emergency cryptographic session reset link.
          </p>
        </div>

        <div className="p-8 rounded-2xl bg-[#0B1120] border border-[#1E293B] shadow-2xl space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800 text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {submitted ? (
            <div className="space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-[#00FF88]/15 border border-[#00FF88]/40 text-[#00FF88] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-white">Reset Dispatch Sent</h3>
              <p className="text-xs text-slate-400 font-sans">
                If an operative account matches <span className="text-[#00FF88]">{email}</span>, a token has been generated.
              </p>

              {devToken && (
                <div className="p-3 rounded-xl bg-[#090F1D] border border-cyan-800 text-left space-y-2">
                  <div className="text-[10px] text-[#00F0FF] font-bold flex items-center gap-1">
                    <Key className="w-3 h-3" /> DEVELOPMENT RESET TOKEN:
                  </div>
                  <div className="p-2 bg-black rounded text-[10px] text-slate-300 break-all select-all font-mono">
                    {devToken}
                  </div>
                  <Link
                    to={`/reset-password?token=${devToken}`}
                    className="block text-center py-2 rounded-lg bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/40 text-xs font-bold hover:bg-[#00F0FF]/25"
                  >
                    Click to Reset Now &rarr;
                  </Link>
                </div>
              )}

              <Link
                to="/login"
                className="inline-flex items-center gap-1 text-[#00FF88] hover:underline pt-2 font-bold"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Authentication
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold block">
                  Registered Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operative@cybernove.org"
                  className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-4 py-3 text-white outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#00F0FF] text-black font-extrabold hover:bg-[#00F0FF]/90 transition-all text-xs disabled:opacity-50"
              >
                {loading ? 'Transmitting Request...' : 'Dispatch Reset Token'}
              </button>

              <div className="text-center pt-2">
                <Link to="/login" className="text-slate-400 hover:text-white flex items-center justify-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
