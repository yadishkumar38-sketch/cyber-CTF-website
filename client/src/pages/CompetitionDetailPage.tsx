import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  Flag,
  Trophy,
  CheckCircle2,
  ArrowLeft,
  Users,
  EyeOff,
  AlertCircle,
  Lock,
  RefreshCw
} from 'lucide-react';
import { api } from '../services/api';
import { Competition, LeaderboardEntry } from '../types';
import { CategoryIcon, getDifficultyColor } from '../components/challenges/CategoryIcon';
import { ChallengeDetailModal } from '../components/challenges/ChallengeDetailModal';
import { useAuth } from '../context/AuthContext';

export const CompetitionDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [competition, setCompetition] = useState<Competition | null>(null);
  const [scoreboard, setScoreboard] = useState<LeaderboardEntry[]>([]);
  const [isEnded, setIsEnded] = useState(false);
  const [leaderboardHidden, setLeaderboardHidden] = useState(false);
  const [scoreboardMessage, setScoreboardMessage] = useState<string | null>(null);
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'CHALLENGES' | 'SCOREBOARD' | 'RULES'>('SCOREBOARD');
  const [selectedChallengeSlug, setSelectedChallengeSlug] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    label: string;
  }>({ days: 0, hours: 0, minutes: 0, seconds: 0, label: 'CALCULATING' });

  const fetchScoreboardOnly = useCallback(async () => {
    if (!slug) return;
    try {
      const scoreRes = await api.getCompetitionScoreboard(slug);
      if (scoreRes.success) {
        setIsEnded(Boolean(scoreRes.isEnded));
        setLeaderboardHidden(Boolean(scoreRes.leaderboardHidden));
        setScoreboardMessage(scoreRes.message || null);
        setLiveEnabled(scoreRes.liveLeaderboardEnabled !== false);
        setScoreboard(scoreRes.isEnded || scoreRes.leaderboardHidden ? [] : (scoreRes.leaderboard || []));
      }
    } catch (err) {
      console.error('Failed to refresh scoreboard:', err);
    }
  }, [slug]);

  const fetchDetails = useCallback(async () => {
    if (!slug) return;
    try {
      setLoading(true);
      const [compRes, scoreRes] = await Promise.all([
        api.getCompetitionDetails(slug),
        api.getCompetitionScoreboard(slug)
      ]);

      if (compRes.success) {
        setCompetition(compRes.competition);
        if (compRes.competition.isEnded) {
          setIsEnded(true);
        }
      }
      if (scoreRes.success) {
        setIsEnded(Boolean(scoreRes.isEnded));
        setLeaderboardHidden(Boolean(scoreRes.leaderboardHidden));
        setScoreboardMessage(scoreRes.message || null);
        setLiveEnabled(scoreRes.liveLeaderboardEnabled !== false);
        setScoreboard(scoreRes.isEnded || scoreRes.leaderboardHidden ? [] : (scoreRes.leaderboard || []));
      }
    } catch (err) {
      console.error('Failed to load competition details:', err);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  // Live scoreboard polling when enabled and event is not ended
  useEffect(() => {
    if (!slug || isEnded || !liveEnabled) return;
    const timer = setInterval(() => {
      fetchScoreboardOnly();
    }, 10000);
    return () => clearInterval(timer);
  }, [slug, isEnded, liveEnabled, fetchScoreboardOnly]);

  // Countdown clock effect
  useEffect(() => {
    if (!competition) return;

    const updateTimer = () => {
      if (isEnded || competition.status === 'ENDED' || competition.isEnded) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, label: 'EVENT ENDED' });
        return;
      }

      const now = new Date().getTime();
      const start = new Date(competition.startTime).getTime();
      const end = new Date(competition.endTime).getTime();

      let targetTime = end;
      let label = 'ENDS IN';

      if (now < start) {
        targetTime = start;
        label = 'STARTS IN';
      } else if (now >= end && !competition.isPractice) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, label: 'EVENT ENDED' });
        // Re-sync with authoritative backend immediately when countdown crosses 0
        fetchDetails();
        return;
      }

      const diff = targetTime - now;
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, label: 'EVENT ENDED' });
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds, label });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [competition, isEnded, fetchDetails]);

  const handleRegister = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!slug) return;
    try {
      setRegistering(true);
      setFeedback(null);
      const res = await api.registerForCompetition(slug);
      if (res.success) {
        setFeedback({ text: res.message || 'Registered successfully!', type: 'success' });
        await fetchDetails();
      }
    } catch (err: any) {
      setFeedback({ text: err.message || 'Registration failed.', type: 'error' });
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center font-mono text-slate-400 text-xs animate-pulse">
        [+] INITIALIZING SECURE COMPETITION GRID CONSOLE...
      </div>
    );
  }

  if (!competition) {
    return (
      <div className="py-24 text-center text-slate-400 font-mono text-xs">
        Competition record not found.
      </div>
    );
  }

  const eventEnded = isEnded || competition.isEnded || competition.status === 'ENDED';

  if (eventEnded) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-24 font-mono">
        <div className="p-12 sm:p-16 rounded-3xl bg-[#0B1120] border border-[#1E293B] text-center space-y-4 shadow-2xl">
          <Lock className="w-12 h-12 text-[#00FF88] mx-auto opacity-80" />
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-wide">
            CTF COMPETITION HAS ENDED
          </h1>
          <p className="text-sm sm:text-base text-slate-300 font-sans">
            Thank you for participating!
          </p>
          <div className="pt-4">
            <Link
              to="/competitions"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#080D1A] border border-[#1E293B] hover:border-[#00FF88]/50 text-xs text-slate-200 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Events
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-mono">
      {/* Back button */}
      <div>
        <Link
          to="/competitions"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Tournaments
        </Link>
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

      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0B1120] border border-[#1E293B] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-3xl">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`px-3 py-1 text-[11px] font-bold rounded-lg border ${
                eventEnded
                  ? 'bg-slate-800 text-slate-300 border-slate-600'
                  : competition.status === 'ACTIVE'
                  ? 'bg-[#00FF88]/15 text-[#00FF88] border-[#00FF88]/40'
                  : 'bg-blue-950/70 text-blue-400 border-blue-800'
              }`}
            >
              {eventEnded ? 'ENDED' : competition.status}
            </span>
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#00F0FF]" />
              {competition.registeredCount ?? scoreboard.length} Registered
            </span>
            {!eventEnded && (
              competition.isRegistered ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00FF88]/10 text-[#00FF88] border border-[#00FF88]/30 text-[11px] font-bold">
                  <CheckCircle2 className="w-3 h-3" /> Registered
                </span>
              ) : (
                <button
                  onClick={handleRegister}
                  disabled={registering}
                  className="px-3.5 py-1 rounded-lg bg-[#00F0FF] text-black font-extrabold hover:bg-[#00F0FF]/90 text-[11px] transition-all disabled:opacity-50"
                >
                  {registering ? 'Registering...' : 'Register for Event'}
                </button>
              )
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{competition.title}</h1>
          <p className="text-xs text-slate-400 font-sans leading-relaxed">{competition.description}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-slate-400 pt-1">
            <span>Start: <strong className="text-slate-200">{competition.startTimeIST || new Date(competition.startTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</strong></span>
            <span>End: <strong className="text-slate-200">{competition.endTimeIST || new Date(competition.endTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</strong></span>
          </div>
        </div>

        {/* Countdown Box */}
        <div className="p-5 rounded-2xl bg-[#080D1A] border border-[#1E293B] min-w-[230px] text-center space-y-2">
          <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            <Clock className="w-3.5 h-3.5 text-[#00FF88]" />
            <span>{timeLeft.label}</span>
          </div>
          {eventEnded ? (
            <div className="text-lg font-extrabold text-slate-300 py-1">
              CTF Competition Has Ended
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2 rounded-lg bg-[#0B1120] border border-[#1E293B]">
                <div className="text-lg font-extrabold text-white">{String(timeLeft.days).padStart(2, '0')}</div>
                <div className="text-[9px] text-slate-500">DAY</div>
              </div>
              <div className="p-2 rounded-lg bg-[#0B1120] border border-[#1E293B]">
                <div className="text-lg font-extrabold text-white">{String(timeLeft.hours).padStart(2, '0')}</div>
                <div className="text-[9px] text-slate-500">HRS</div>
              </div>
              <div className="p-2 rounded-lg bg-[#0B1120] border border-[#1E293B]">
                <div className="text-lg font-extrabold text-white">{String(timeLeft.minutes).padStart(2, '0')}</div>
                <div className="text-[9px] text-slate-500">MIN</div>
              </div>
              <div className="p-2 rounded-lg bg-[#0B1120] border border-[#1E293B]">
                <div className="text-lg font-extrabold text-[#00FF88]">{String(timeLeft.seconds).padStart(2, '0')}</div>
                <div className="text-[9px] text-slate-500">SEC</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-[#1E293B] flex gap-6 text-xs overflow-x-auto">
        <button
          onClick={() => setActiveTab('SCOREBOARD')}
          className={`pb-3 font-bold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'SCOREBOARD' ? 'border-[#00FF88] text-[#00FF88]' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Trophy className="w-4 h-4" /> Scoreboard
        </button>
        <button
          onClick={() => setActiveTab('CHALLENGES')}
          className={`pb-3 font-bold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'CHALLENGES' ? 'border-[#00FF88] text-[#00FF88]' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Flag className="w-4 h-4" /> Challenges ({competition.challenges?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('RULES')}
          className={`pb-3 font-bold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'RULES' ? 'border-[#00FF88] text-[#00FF88]' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Rules
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'CHALLENGES' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {eventEnded ? (
            <div className="col-span-full p-14 rounded-2xl bg-[#0B1120] border border-[#1E293B] text-center space-y-2">
              <Lock className="w-9 h-9 text-slate-500 mx-auto" />
              <h3 className="text-lg font-bold text-white">CTF Competition Has Ended</h3>
              <p className="text-xs text-slate-400 font-sans">Flag submissions for this event are closed.</p>
            </div>
          ) : competition.challenges && competition.challenges.length > 0 ? (
            competition.challenges.map((ch) => (
              <div
                key={ch.id}
                onClick={() => setSelectedChallengeSlug(ch.slug)}
                className="cursor-pointer p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] hover:border-[#00FF88]/50 hover:bg-[#0D1527] transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-lg border ${getDifficultyColor(ch.difficulty)}`}>
                      {ch.difficulty}
                    </span>
                    <span className="text-base font-extrabold text-[#00FF88]">
                      {ch.points} PTS
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                    <CategoryIcon category={ch.category} className="w-3.5 h-3.5" />
                    <span>{ch.category}</span>
                  </div>

                  <h3 className="font-bold text-white text-base group-hover:text-[#00F0FF] transition-colors">
                    {ch.title}
                  </h3>
                </div>

                <div className="mt-6 pt-4 border-t border-[#1E293B] flex items-center justify-between text-xs text-slate-500">
                  <span>{ch.solvesCount} Solvers</span>
                  <span className="text-[#00FF88] group-hover:translate-x-1 transition-transform font-bold">
                    Probe Target &rarr;
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full py-16 text-center text-slate-500">
              No challenges released for this competition yet.
            </div>
          )}
        </div>
      ) : activeTab === 'SCOREBOARD' ? (
        eventEnded ? (
          <div className="p-16 rounded-2xl bg-[#0B1120] border border-[#1E293B] text-center space-y-3">
            <Lock className="w-10 h-10 text-slate-500 mx-auto" />
            <h2 className="text-2xl font-extrabold text-white">CTF Competition Has Ended</h2>
            <p className="text-xs text-slate-400 font-sans max-w-md mx-auto">
              The public scoreboard for this event is now closed and participant standings are no longer displayed.
            </p>
          </div>
        ) : leaderboardHidden ? (
          <div className="p-16 rounded-2xl bg-[#0B1120] border border-[#1E293B] text-center space-y-3">
            <EyeOff className="w-10 h-10 text-amber-400 mx-auto" />
            <h2 className="text-xl font-bold text-white">Leaderboard Hidden</h2>
            <p className="text-xs text-slate-400 font-sans">
              {scoreboardMessage || 'The leaderboard is currently hidden by the administrator.'}
            </p>
          </div>
        ) : (
          <div className="p-4 sm:p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-400">
                Registered Participants: <span className="text-[#00FF88] font-bold">{scoreboard.length}</span>
                {liveEnabled && (
                  <span className="ml-3 inline-flex items-center gap-1.5 text-[10px] text-[#00FF88]">
                    <span className="w-2 h-2 rounded-full bg-[#00FF88] animate-pulse" /> LIVE
                  </span>
                )}
              </div>
              <button
                onClick={fetchScoreboardOnly}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#080D1A] border border-[#1E293B] hover:border-[#00FF88]/50 text-xs text-slate-300 self-start sm:self-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[640px]">
                <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Rank</th>
                    <th className="py-3 px-4 font-semibold">Participant Name</th>
                    <th className="py-3 px-4 font-semibold">Username</th>
                    <th className="py-3 px-4 font-semibold text-center">Solves</th>
                    <th className="py-3 px-4 font-semibold text-right">Score</th>
                    <th className="py-3 px-4 font-semibold text-right">Last Solve</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B]">
                  {scoreboard.length > 0 ? (
                    scoreboard.map((entry) => {
                      const isCurrent = user && (user.id === entry.userId || user.id === entry.id);
                      return (
                        <tr
                          key={entry.userId || entry.id || entry.rank}
                          className={`transition-colors ${
                            isCurrent
                              ? 'bg-[#00FF88]/10 border-l-2 border-[#00FF88]'
                              : 'hover:bg-[#0D1527]'
                          }`}
                        >
                          <td className="py-3.5 px-4 font-bold">
                            <span
                              className={`inline-flex items-center justify-center w-8 h-7 rounded-lg text-xs ${
                                entry.rank === 1
                                  ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40'
                                  : entry.rank === 2
                                  ? 'bg-slate-300/20 text-slate-200 border border-slate-400/40'
                                  : entry.rank === 3
                                  ? 'bg-amber-700/20 text-amber-400 border border-amber-600/40'
                                  : 'bg-[#080D1A] text-slate-400 border border-[#1E293B]'
                              }`}
                            >
                              #{entry.rank}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-white">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={entry.avatar || '/avatars/cyber-1.svg'}
                                alt={entry.username}
                                className="w-7 h-7 rounded-lg bg-slate-800 shrink-0"
                              />
                              <span>{entry.fullName || entry.username}</span>
                              {isCurrent && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] bg-[#00FF88] text-black font-extrabold">
                                  YOU
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#00F0FF]">
                            {entry.username}
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-slate-200">
                            {entry.solvesCount}
                          </td>
                          <td className="py-3.5 px-4 text-right font-extrabold text-[#00FF88]">
                            {entry.totalPoints} PTS
                          </td>
                          <td className="py-3.5 px-4 text-right text-slate-400 text-[11px] whitespace-nowrap">
                            {entry.lastSolveTimeIST || (entry.lastSolveTime
                              ? new Date(entry.lastSolveTime).toLocaleString('en-IN', {
                                  timeZone: 'Asia/Kolkata',
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                }) + ' IST'
                              : '—')}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        No participants registered for this event yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        <div className="p-8 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap font-mono">
          <h3 className="text-base font-bold text-white font-mono">
            Rules of Engagement &amp; Competition Parameters
          </h3>
          <p>{competition.rules || 'Standard CyberNove rules apply. No attacking infrastructure or sharing flags.'}</p>
        </div>
      )}

      {/* Modal */}
      {selectedChallengeSlug && !eventEnded && (
        <ChallengeDetailModal
          challengeIdOrSlug={selectedChallengeSlug}
          onClose={() => setSelectedChallengeSlug(null)}
          onSolveSuccess={() => {
            fetchDetails();
          }}
        />
      )}
    </div>
  );
};
