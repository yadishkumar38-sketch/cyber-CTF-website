import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CyberLogo } from '../components/common/CyberLogo';
import { Zap, AlertCircle, Shield, Check } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('/avatars/cyber-1.svg');
  const [agreed, setAgreed] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const avatars = [
    '/avatars/cyber-1.svg',
    '/avatars/cyber-2.svg',
    '/avatars/cyber-3.svg',
    '/avatars/cyber-4.svg',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !email || !password) {
      setError('All fields are required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!agreed) {
      setError('You must agree to the CyberNove Authorized Rules of Engagement.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await register(username, email, password, selectedAvatar, fullName.trim() || username);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Try a different username or email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[90vh] flex items-center justify-center px-4 py-12 bg-grid-cyber font-mono">
      <div className="w-full max-w-lg space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <CyberLogo size="lg" className="justify-center" />
          <h2 className="text-xl font-bold text-white tracking-wide mt-4">
            Initialize Operative Identity
          </h2>
          <p className="text-xs text-slate-400 font-sans">
            Provision new cryptographic handle for the CyberNove arena.
          </p>
        </div>

        {/* Card */}
        <div className="p-8 rounded-2xl bg-[#0B1120] border border-[#1E293B] shadow-2xl space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Avatar Selector */}
            <div className="space-y-2">
              <label className="text-slate-300 font-bold block">
                Select Tactical Avatar
              </label>
              <div className="flex items-center gap-3">
                {avatars.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setSelectedAvatar(av)}
                    className={`relative p-1 rounded-xl border transition-all ${
                      selectedAvatar === av
                        ? 'border-[#00FF88] bg-[#00FF88]/15 shadow-[0_0_10px_rgba(0,255,136,0.3)]'
                        : 'border-[#1E293B] bg-[#080D1A] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={av} alt="avatar option" className="w-12 h-12 rounded-lg" />
                    {selectedAvatar === av && (
                      <span className="absolute -top-1 -right-1 bg-[#00FF88] text-black rounded-full p-0.5">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-300 font-bold block">
                Full Name (Participant Name)
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-4 py-3 text-white outline-none transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-300 font-bold block">
                Operative Handle (Username)
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. shadow_infiltrator"
                className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-4 py-3 text-white outline-none transition-colors"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-300 font-bold block">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operative@domain.com"
                className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-4 py-3 text-white outline-none transition-colors"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-300 font-bold block">
                Passphrase (min 6 characters)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-4 py-3 text-white outline-none transition-colors"
                required
              />
            </div>

            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer text-slate-400 font-sans text-xs">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-700 bg-slate-900 text-[#00FF88] focus:ring-0"
                />
                <span>
                  I pledge to engage strictly in authorized security practice and abide by the CyberNove Code of Ethics.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 transition-all text-xs flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,255,136,0.3)] disabled:opacity-50 mt-4"
            >
              {loading ? (
                'Minting Operative Credentials...'
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5" /> Enlist in CyberNove Arena
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-[#1E293B] text-center text-xs text-slate-400 font-sans">
            Already registered?{' '}
            <Link to="/login" className="text-[#00FF88] font-mono hover:underline font-bold">
              Access Terminal &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
