import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Trophy, 
  Flag, 
  CheckCircle2, 
  Target, 
  Award, 
  Flame, 
  Clock, 
  AlertCircle, 
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  Zap,
  Activity,
  Layers,
  EyeOff,
  Lock,
  RefreshCw
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { CategoryIcon, getDifficultyColor } from '../components/challenges/CategoryIcon';

export const PlayerDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string>('GLOBAL');
  const [lbEntries, setLbEntries] = useState<any[]>([]);
  const [lbEnded, setLbEnded] = useState(false);
  const [lbHidden, setLbHidden] = useState(false);
  const [lbMessage, setLbMessage] = useState<string | null>(null);
  const [lbLive, setLbLive] = useState(true);
  const [lbLoading, setLbLoading] = useState(false);

  const fetchLeaderboard = async (eventId: string) => {
    try {
      setLbLoading(true);
      const res = await api.getLeaderboard({
        competitionId: eventId !== 'GLOBAL' ? eventId : undefined,
        limit: 25
      });
      if (res.success) {
        setLbEnded(Boolean(res.isEnded));
        setLbHidden(Boolean(res.leaderboardHidden));
        setLbMessage(res.message || null);
        setLbLive(res.liveLeaderboardEnabled !== false);
        setLbEntries(res.isEnded || res.leaderboardHidden ? [] : (res.leaderboard || []));
      }
    } catch (err) {
      console.error('Failed to load dashboard leaderboard:', err);
    } finally {
      setLbLoading(false);
    }
  };

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.getDashboard();
      if (res.success) {
        setDashboard(res.dashboard);
        const regActive = res.dashboard.registeredActiveCompetitions || [];
        const defaultEvent = regActive.length > 0 ? regActive[0].id : 'GLOBAL';
        setSelectedEventId(defaultEvent);
        await fetchLeaderboard(defaultEvent);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    if (!lbLive || lbEnded) return;
    const timer = setInterval(() => {
      fetchLeaderboard(selectedEventId);
    }, 15000);
    return () => clearInterval(timer);
  }, [selectedEventId, lbLive, lbEnded]);

  const handleDevVerify = async () => {
    try {
      const res = await api.devVerifyEmail();
      if (res.success) {
        setVerifyMsg('Email verified in development sandbox!');
        await refreshUser();
      }
    } catch {
      setVerifyMsg('Verification failed.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center font-mono text-slate-400">
        [+] SYNCING OPERATIVE TELEMETRY FROM GRID...
      </div>
    );
  }

  const d = dashboard || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-mono">
      {/* Dev Email Verification Warning Banner if unverified */}
      {user && !user.isVerified && (
        <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-600/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-300">
            <AlertCircle className="w-5 h-5 shrink-0 text-amber-400" />
            <span>
              Your account email is unverified. In production, check your inbox. In dev mode:
            </span>
          </div>
          <button
            onClick={handleDevVerify}
            className="px-3.5 py-1.5 rounded-lg bg-amber-500 text-black font-bold hover:bg-amber-400 transition-colors shrink-0"
          >
            Dev Instant Verify
          </button>
        </div>
      )}

      {verifyMsg && (
        <div className="p-3 rounded-xl bg-[#00FF88]/15 border border-[#00FF88]/40 text-[#00FF88] text-xs">
          {verifyMsg}
        </div>
      )}

      {/* Operative Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1120] via-[#0E1626] to-[#0B1120] border border-[#1E293B] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={user?.avatar || '/avatars/cyber-1.svg'}
            alt={user?.username}
            className="w-16 h-16 rounded-2xl border-2 border-[#00FF88]/40 bg-slate-900 shadow-[0_0_15px_rgba(0,255,136,0.2)]"
          />
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-white tracking-wide">
                {user?.username}
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#00FF88]/15 text-[#00FF88] border border-[#00FF88]/30">
                ACTIVE OPERATIVE
              </span>
              {user?.role === 'ADMIN' && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950/80 text-red-400 border border-red-700">
                  ADMIN
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 font-sans mt-1">
              Affiliation: <span className="text-[#00F0FF] font-mono">{d.teamName || 'Independent Operative'}</span> • Role: {user?.role}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/challenges"
            className="px-5 py-2.5 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 transition-all text-xs flex items-center gap-2 shadow-[0_0_15px_rgba(0,255,136,0.25)]"
          >
            <Flag className="w-3.5 h-3.5" /> Launch Arena
          </Link>
          <Link
            to={`/profile/${user?.username}`}
            className="px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white border border-[#1E293B] text-xs font-bold transition-all"
          >
            View Public Profile
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>TOTAL SCORE</span>
            <Trophy className="w-4 h-4 text-[#00FF88]" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#00FF88]">
            {d.totalPoints ?? 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Net Points Earned</div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>GLOBAL RANK</span>
            <Target className="w-4 h-4 text-[#00F0FF]" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white">
            #{d.rank ?? 1}
          </div>
          <div className="text-[10px] text-[#00F0FF] mt-1">Leaderboard Position</div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>SOLVES</span>
            <CheckCircle2 className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white">
            {d.solvesCount ?? 0}
            <span className="text-xs text-slate-500 font-normal"> / {d.totalAvailable ?? 11}</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Targets Compromised</div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>COMPLETION RATE</span>
            <Activity className="w-4 h-4 text-[#8B5CF6]" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white">
            {d.solveRate ?? 0}%
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Arena Coverage</div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B] col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>FIRST BLOODS</span>
            <span className="text-lg">🩸</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-red-400">
            {d.firstBloods ?? 0}
          </div>
          <div className="text-[10px] text-red-500/80 mt-1">Pioneered Targets</div>
        </div>
      </div>

      {/* Live Event Leaderboard Section */}
      {lbEnded ? (
        <div className="p-10 sm:p-14 rounded-2xl bg-[#0B1120] border border-[#1E293B] text-center space-y-3">
          <Lock className="w-10 h-10 text-[#00FF88] mx-auto opacity-80" />
          <h3 className="text-xl sm:text-3xl font-extrabold text-white tracking-wide">
            CTF COMPETITION HAS ENDED
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 font-sans">
            Thank you for participating!
          </p>
        </div>
      ) : (
        <div className="p-4 sm:p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[#00FF88] text-[11px] font-bold uppercase tracking-widest">
                // LIVE STANDINGS
              </div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#00FF88]" />
                <span>Event Leaderboard</span>
                {lbLive && !lbHidden && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#00FF88]/10 text-[#00FF88] text-[10px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00FF88] animate-pulse" /> LIVE
                  </span>
                )}
              </h3>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={selectedEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value);
                  fetchLeaderboard(e.target.value);
                }}
                className="bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-3 py-1.5 text-xs text-white outline-none"
              >
                <option value="GLOBAL">Global Standings</option>
                {(d.activeCompetitions || []).map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.title} {c.isRegistered ? '(Registered)' : ''}
                  </option>
                ))}
              </select>
              <button
                onClick={() => fetchLeaderboard(selectedEventId)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#080D1A] border border-[#1E293B] hover:border-[#00FF88]/50 text-xs text-slate-300"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>
          </div>

          {lbHidden ? (
          <div className="py-12 rounded-xl bg-[#080D1A] border border-[#1E293B] text-center space-y-2">
            <EyeOff className="w-8 h-8 text-amber-400 mx-auto" />
            <div className="text-sm font-bold text-white">Leaderboard Hidden</div>
            <p className="text-xs text-slate-400 font-sans">
              {lbMessage || 'The leaderboard is currently hidden by the administrator.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[600px]">
              <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Rank</th>
                  <th className="py-2.5 px-4 font-semibold">Participant Name</th>
                  <th className="py-2.5 px-4 font-semibold">Username</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Solves</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Score</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Last Solve</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {lbLoading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500 animate-pulse">
                      [+] FETCHING LIVE LEADERBOARD...
                    </td>
                  </tr>
                ) : lbEntries.length > 0 ? (
                  lbEntries.map((entry: any) => {
                    const isMe = user && (user.id === entry.id || user.id === entry.userId);
                    return (
                      <tr
                        key={entry.id || entry.userId || entry.rank}
                        className={isMe ? 'bg-[#00FF88]/10 border-l-2 border-[#00FF88]' : 'hover:bg-[#0D1527]'}
                      >
                        <td className="py-2.5 px-4 font-bold text-slate-300">#{entry.rank}</td>
                        <td className="py-2.5 px-4 font-bold text-white">
                          {entry.fullName || entry.username}
                          {isMe && (
                            <span className="ml-2 px-1.5 py-0.5 rounded text-[9px] bg-[#00FF88] text-black font-extrabold">
                              YOU
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[#00F0FF]">{entry.username}</td>
                        <td className="py-2.5 px-4 text-center font-bold text-slate-200">{entry.solvesCount}</td>
                        <td className="py-2.5 px-4 text-right font-extrabold text-[#00FF88]">{entry.totalPoints} PTS</td>
                        <td className="py-2.5 px-4 text-right text-slate-400 text-[11px] whitespace-nowrap">
                          {entry.lastSolveTimeIST || '—'}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No participants registered yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          )}
        </div>
      )}

      {/* Activity Timeline Chart + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Personal Score Progression Line Chart (7 cols) */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[#00FF88] text-[11px] font-bold uppercase tracking-widest">
                // SCORE ACCUMULATION
              </div>
              <h3 className="text-base font-bold text-white">Points Progression</h3>
            </div>
            <TrendingUp className="w-4 h-4 text-[#00FF88]" />
          </div>

          <div className="h-64 w-full pt-2">
            {d.activityChart && d.activityChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={d.activityChart}>
                  <defs>
                    <linearGradient id="scoreGlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00FF88" stopOpacity={0.35}/>
                      <stop offset="95%" stopColor="#00FF88" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="time" stroke="#64748B" tick={{ fontSize: 10, fill: '#64748B' }} />
                  <YAxis stroke="#64748B" tick={{ fontSize: 10, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#1E293B',
                      borderRadius: '8px',
                      fontSize: '11px',
                      color: '#fff'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="points"
                    stroke="#00FF88"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#scoreGlow)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs space-y-2">
                <Flag className="w-8 h-8 opacity-40 text-[#00FF88]" />
                <span>No flag captures recorded yet. Explore challenges to begin graphing!</span>
              </div>
            )}
          </div>
        </div>

        {/* Category Breakdown (5 cols) */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-[#00F0FF] text-[11px] font-bold uppercase tracking-widest">
                  // COMPETENCY MATRIX
                </div>
                <h3 className="text-base font-bold text-white">Category Solves</h3>
              </div>
              <Layers className="w-4 h-4 text-[#00F0FF]" />
            </div>

            <div className="space-y-3">
              {d.categoryBreakdown && Object.keys(d.categoryBreakdown).length > 0 ? (
                Object.entries(d.categoryBreakdown).map(([cat, count]: [string, any]) => (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-slate-300">
                        <CategoryIcon category={cat} className="w-3.5 h-3.5" />
                        {cat}
                      </span>
                      <span className="text-[#00FF88] font-bold">{count} Solved</span>
                    </div>
                    <div className="w-full bg-[#080D1A] rounded-full h-1.5 overflow-hidden border border-[#1E293B]">
                      <div
                        className="bg-[#00FF88] h-full rounded-full"
                        style={{ width: `${Math.min(100, (count / 3) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-slate-500 text-xs">
                  Solve targets across Web, Crypto, and Pwn to populate your competency matrix.
                </div>
              )}
            </div>
          </div>

          {/* Quick recommendation */}
          {d.recommendedChallenges && d.recommendedChallenges.length > 0 && (
            <div className="pt-4 border-t border-[#1E293B]">
              <div className="text-xs font-bold text-slate-400 mb-2">
                Recommended Next Target:
              </div>
              <Link
                to="/challenges"
                className="p-3 rounded-xl bg-[#080D1A] border border-[#1E293B] hover:border-[#00FF88]/50 flex items-center justify-between text-xs group"
              >
                <div>
                  <div className="font-bold text-white group-hover:text-[#00FF88]">
                    {d.recommendedChallenges[0].title}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {d.recommendedChallenges[0].category} • {d.recommendedChallenges[0].points} PTS
                  </div>
                </div>
                <span className="text-[#00FF88] group-hover:translate-x-1 transition-transform">
                  &rarr;
                </span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Recent Submissions Log & Unlocked Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Submissions Table (8 cols) */}
        <div className="lg:col-span-8 p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-slate-400 text-[11px] font-bold uppercase tracking-widest">
                // TELEMETRY LOG
              </div>
              <h3 className="text-base font-bold text-white">Recent Flag Submissions</h3>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold">Challenge</th>
                  <th className="py-2.5 px-3 font-semibold">Category</th>
                  <th className="py-2.5 px-3 font-semibold">Submitted Mask</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {d.recentSubmissions && d.recentSubmissions.length > 0 ? (
                  d.recentSubmissions.map((sub: any) => (
                    <tr key={sub.id} className="hover:bg-[#0D1527] transition-colors">
                      <td className="py-2.5 px-3">
                        {sub.isCorrect ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#00FF88]/15 text-[#00FF88] border border-[#00FF88]/30">
                            ACCEPTED {sub.isFirstBlood && '🩸'}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950/80 text-red-400 border border-red-800">
                            REJECTED
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-white">
                        {sub.challengeTitle}
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">
                        {sub.category}
                      </td>
                      <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">
                        {sub.submittedFlag}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 text-right text-[11px]">
                        {new Date(sub.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No submissions recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Unlocked Achievements (4 cols) */}
        <div className="lg:col-span-4 p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[#F59E0B] text-[11px] font-bold uppercase tracking-widest">
                // BADGES
              </div>
              <h3 className="text-base font-bold text-white">Achievements</h3>
            </div>
            <Award className="w-4 h-4 text-[#F59E0B]" />
          </div>

          <div className="space-y-3">
            {d.achievements && d.achievements.length > 0 ? (
              d.achievements.map((ach: any) => (
                <div
                  key={ach.id}
                  className="p-3.5 rounded-xl bg-[#080D1A] border border-[#1E293B] flex items-center gap-3"
                >
                  <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 text-lg">
                    🏆
                  </div>
                  <div>
                    <div className="font-bold text-white text-xs">{ach.title}</div>
                    <div className="text-[11px] text-slate-400 font-sans mt-0.5">
                      {ach.description}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-slate-500 text-xs">
                Capture flags to unlock achievements!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
