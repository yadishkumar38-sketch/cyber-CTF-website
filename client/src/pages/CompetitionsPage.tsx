import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Flag,
  Users,
  CheckCircle2,
  ArrowRight,
  AlertCircle
} from 'lucide-react';
import { api } from '../services/api';
import { Competition } from '../types';
import { useAuth } from '../context/AuthContext';

export const CompetitionsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchComps = async () => {
    try {
      setLoading(true);
      const res = await api.getCompetitions();
      if (res.success) {
        setCompetitions(res.competitions || []);
      }
    } catch (err) {
      console.error('Failed to load competitions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComps();
  }, [user?.id]);

  const handleRegister = async (comp: Competition) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      setRegisteringId(comp.id);
      setFeedback(null);
      const res = await api.registerForCompetition(comp.slug);
      if (res.success) {
        setFeedback({ text: res.message || `Registered for ${comp.title}!`, type: 'success' });
        await fetchComps();
      }
    } catch (err: any) {
      setFeedback({ text: err.message || 'Registration failed.', type: 'error' });
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-mono">
      {/* Page Header */}
      <div className="border-b border-[#1E293B] pb-6">
        <div className="text-[#F59E0B] text-xs font-bold tracking-widest uppercase mb-1">
          // ACTIVE &amp; UPCOMING EVENTS (ASIA/KOLKATA)
        </div>
        <h1 className="text-3xl font-extrabold text-white">
          CTF Tournaments &amp; Arenas
        </h1>
        <p className="text-xs text-slate-400 font-sans mt-1">
          Register to immediately join an event's live scoreboard. Ended events are automatically removed from active listings.
        </p>
      </div>

      {feedback && (
        <div className={`p-4 rounded-xl border text-xs flex items-center justify-between ${
          feedback.type === 'success'
            ? 'bg-[#00FF88]/10 border-[#00FF88]/40 text-[#00FF88]'
            : 'bg-red-950/50 border-red-700 text-red-300'
        }`}>
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Competitions Grid */}
      {loading ? (
        <div className="py-24 text-center text-slate-400 text-xs animate-pulse">
          [+] RETRIEVING TOURNAMENT SCHEDULE...
        </div>
      ) : competitions.length === 0 ? (
        <div className="p-16 rounded-2xl bg-[#0B1120] border border-[#1E293B] text-center space-y-3">
          <Calendar className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No Active Events Right Now</h3>
          <p className="text-xs text-slate-400 font-sans">
            Previous competitions have ended and are archived. Check back soon for upcoming CTF tournaments!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {competitions.map((comp) => {
            const isLive = comp.status === 'ACTIVE';
            const isUpcoming = comp.status === 'UPCOMING';

            return (
              <div
                key={comp.id}
                className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] hover:border-[#00FF88]/40 transition-all space-y-5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`px-3 py-1 text-xs font-bold rounded-lg border ${
                        isLive
                          ? 'bg-[#00FF88]/15 text-[#00FF88] border-[#00FF88]/40'
                          : isUpcoming
                          ? 'bg-blue-950/70 text-blue-400 border-blue-800'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {comp.status}
                    </span>
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#00F0FF]" />
                        {comp.registeredCount ?? 0} Registered
                      </span>
                      <span className="flex items-center gap-1">
                        <Flag className="w-3.5 h-3.5 text-[#00FF88]" />
                        {comp.challengeCount} Challenges
                      </span>
                    </div>
                  </div>

                  <h3 className="text-xl font-bold text-white">
                    {comp.title}
                  </h3>

                  <p className="text-xs text-slate-400 font-sans leading-relaxed line-clamp-3">
                    {comp.description}
                  </p>

                  <div className="p-3.5 rounded-xl bg-[#080D1A] border border-[#1E293B] text-xs space-y-2">
                    <div className="flex items-center justify-between text-slate-300 gap-2">
                      <span className="flex items-center gap-1.5 text-slate-400 shrink-0">
                        <Calendar className="w-3.5 h-3.5 text-[#00F0FF]" /> Starts:
                      </span>
                      <span className="text-right">{comp.startTimeIST || new Date(comp.startTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-300 gap-2">
                      <span className="flex items-center gap-1.5 text-slate-400 shrink-0">
                        <Clock className="w-3.5 h-3.5 text-amber-400" /> Ends:
                      </span>
                      <span className="text-right">{comp.endTimeIST || new Date(comp.endTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#1E293B] flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-xs text-slate-500">
                    {comp.totalSolves} Solves Recorded
                  </span>

                  <div className="flex items-center gap-2">
                    {comp.isRegistered ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#00FF88]/10 text-[#00FF88] border border-[#00FF88]/30 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Registered
                      </span>
                    ) : (
                      <button
                        onClick={() => handleRegister(comp)}
                        disabled={registeringId === comp.id}
                        className="px-4 py-2 rounded-xl bg-[#00F0FF] text-black font-extrabold hover:bg-[#00F0FF]/90 text-xs transition-all disabled:opacity-50"
                      >
                        {registeringId === comp.id ? 'Registering...' : 'Register'}
                      </button>
                    )}

                    <Link
                      to={`/competitions/${comp.slug}`}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 text-xs transition-all shadow-[0_0_12px_rgba(0,255,136,0.2)]"
                    >
                      <span>Enter</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
