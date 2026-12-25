import React, { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { CyberLogo } from '../components/common/CyberLogo';
import { api } from '../services/api';
import { Lock, AlertCircle, CheckCircle2 } from 'lucide-react';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await api.resetPassword({ token, newPassword });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err: any) {
      setError(err.message || 'Password reset failed.');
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
            Provision New Passphrase
          </h2>
        </div>

        <div className="p-8 rounded-2xl bg-[#0B1120] border border-[#1E293B] shadow-2xl space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800 text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="text-center space-y-3 py-4">
              <CheckCircle2 className="w-10 h-10 text-[#00FF88] mx-auto" />
              <div className="text-sm font-bold text-white">Passphrase Updated!</div>
              <p className="text-slate-400 font-sans">
                Redirecting to authentication portal...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold block">New Passphrase</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-4 py-3 text-white outline-none"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold block">Confirm Passphrase</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-4 py-3 text-white outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 transition-all text-xs disabled:opacity-50"
              >
                {loading ? 'Re-encrypting...' : 'Update Passphrase'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
