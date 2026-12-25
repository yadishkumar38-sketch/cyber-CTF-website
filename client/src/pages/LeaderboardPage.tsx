import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Lock,
  EyeOff,
  RefreshCw
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { api } from '../services/api';
import { Competition, LeaderboardEntry } from '../types';
import { useAuth } from '../context/AuthContext';

const LINE_COLORS = [
  '#00FF88', '#00F0FF', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#38BDF8', '#10B981'
];

export const LeaderboardPage: React.FC = () => {
  const { user } = useAuth();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('GLOBAL');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [progressionData, setProgressionData] = useState<any[]>([]);
  const [topPlayerNames, setTopPlayerNames] = useState<string[]>([]);
  const [isEnded, setIsEnded] = useState(false);
  const [leaderboardHidden, setLeaderboardHidden] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    api.getCompetitions()
      .then((res) => {
        if (res.success && Array.isArray(res.competitions)) {
          setCompetitions(res.competitions);
        }
      })
      .catch(() => {});
  }, []);

  const fetchScoreboard = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      const competitionId = selectedEvent !== 'GLOBAL' ? selectedEvent : undefined;
      const [lbRes, progRes] = await Promise.all([
        api.getLeaderboard({ search: search.trim() || undefined, page, limit: 20, competitionId }),
        api.getScoreProgression(competitionId)
      ]);

      if (lbRes.success) {
        setIsEnded(Boolean(lbRes.isEnded));
        setLeaderboardHidden(Boolean(lbRes.leaderboardHidden));
        setStatusMessage(lbRes.message || null);
        setLiveEnabled(lbRes.liveLeaderboardEnabled !== false);
        if (lbRes.isEnded || lbRes.leaderboardHidden) {
          setLeaderboard([]);
          setTotal(0);
          setTotalPages(1);
        } else {
          setLeaderboard(lbRes.leaderboard || []);
          setTotalPages(lbRes.totalPages || 1);
          setTotal(lbRes.total || 0);
        }
      }

      if (progRes.success) {
        setProgressionData(progRes.progression || []);
        setTopPlayerNames(progRes.topPlayers || []);
      }
    } catch (err) {
      console.error('Failed to load scoreboard:', err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [page, search, selectedEvent]);

  useEffect(() => {
    fetchScoreboard(true);
  }, [fetchScoreboard]);

  useEffect(() => {
    if (!liveEnabled || isEnded) return;
    const timer = setInterval(() => {
      fetchScoreboard(false);
    }, 15000);
    return () => clearInterval(timer);
  }, [liveEnabled, isEnded, fetchScoreboard]);

  const top3 = leaderboard.slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-mono">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1E293B] pb-6">
        <div>
          <div className="text-[#00FF88] text-xs font-bold tracking-widest uppercase mb-1">
            // LIVE STANDINGS &amp; TIE-BREAKING (ASIA/KOLKATA)
          </div>
          <h1 className="text-3xl font-extrabold text-white">
            Leaderboard
          </h1>
          <p className="text-xs text-slate-400 font-sans mt-1">
            All registered participants appear immediately. Equal points tie-broken by earliest solve timestamp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isEnded && (
            <>
              <select
                value={selectedEvent}
                onChange={(e) => {
                  setSelectedEvent(e.target.value);
                  setPage(1);
                }}
                className="bg-[#0B1120] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-4 py-2.5 text-xs text-white outline-none"
              >
                <option value="GLOBAL">Global Standings</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.status})
                  </option>
                ))}
              </select>

              <div className="px-4 py-2.5 rounded-xl bg-[#0B1120] border border-[#1E293B] text-xs text-slate-300 flex items-center gap-2">
                <span>Participants: <span className="text-[#00FF88] font-bold">{total}</span></span>
                {liveEnabled && !leaderboardHidden && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#00FF88]">
                    <span className="w-2 h-2 rounded-full bg-[#00FF88] animate-pulse" /> LIVE
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Ended / Hidden States */}
      {isEnded ? (
        <div className="p-16 sm:p-20 rounded-3xl bg-[#0B1120] border border-[#1E293B] text-center space-y-4 shadow-2xl">
          <Lock className="w-12 h-12 text-[#00FF88] mx-auto opacity-80" />
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-wide">
            CTF COMPETITION HAS ENDED
          </h2>
          <p className="text-sm sm:text-base text-slate-300 font-sans">
            Thank you for participating!
          </p>
        </div>
      ) : leaderboardHidden ? (
        <div className="p-16 rounded-2xl bg-[#0B1120] border border-[#1E293B] text-center space-y-3">
          <EyeOff className="w-10 h-10 text-amber-400 mx-auto" />
          <h2 className="text-xl font-bold text-white">Leaderboard Hidden</h2>
          <p className="text-xs text-slate-400 font-sans">
            {statusMessage || 'The leaderboard is currently hidden by the administrator.'}
          </p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium Cards */}
          {top3.length > 0 && !search && page === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              {top3[1] && (
                <div className="order-2 md:order-1 p-6 rounded-2xl bg-gradient-to-b from-[#131B2E] to-[#0A0F1D] border border-slate-500/40 flex flex-col items-center text-center space-y-3">
                  <div className="w-10 h-10 rounded-full bg-slate-400/20 text-slate-300 border border-slate-400 flex items-center justify-center font-bold text-sm">
                    2
                  </div>
                  <img
                    src={top3[1].avatar || '/avatars/cyber-2.svg'}
                    alt={top3[1].username}
                    className="w-16 h-16 rounded-2xl bg-slate-800 border-2 border-slate-400/60"
                  />
                  <div>
                    <h3 className="font-bold text-white text-base">{top3[1].fullName || top3[1].username}</h3>
                    <span className="text-[11px] text-[#00F0FF]">{top3[1].username}</span>
                  </div>
                  <div className="text-xl font-extrabold text-[#00F0FF]">
                    {top3[1].totalPoints} PTS
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {top3[1].solvesCount} Solves
                  </div>
                </div>
              )}

              {top3[0] && (
                <div className="order-1 md:order-2 p-6 rounded-2xl bg-gradient-to-b from-[#1F1E15] to-[#0A0F1D] border-2 border-yellow-500/60 relative flex flex-col items-center text-center space-y-3 md:-translate-y-2 shadow-[0_0_30px_rgba(234,179,8,0.12)]">
                  <div className="absolute -top-3 px-3 py-0.5 rounded-full bg-yellow-500 text-black text-[10px] font-extrabold tracking-widest uppercase">
                    ARENA LEADER
                  </div>
                  <div className="w-12 h-12 rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500 flex items-center justify-center font-extrabold text-base">
                    1
                  </div>
                  <img
                    src={top3[0].avatar || '/avatars/cyber-1.svg'}
                    alt={top3[0].username}
                    className="w-20 h-20 rounded-2xl bg-slate-800 border-2 border-yellow-500"
                  />
                  <div>
                    <h3 className="font-extrabold text-white text-lg">{top3[0].fullName || top3[0].username}</h3>
                    <span className="text-xs text-[#00F0FF]">{top3[0].username}</span>
                  </div>
                  <div className="text-2xl font-extrabold text-[#00FF88]">
                    {top3[0].totalPoints} PTS
                  </div>
                  <div className="text-xs text-slate-400">
                    {top3[0].solvesCount} Solves
                  </div>
                </div>
              )}

              {top3[2] && (
                <div className="order-3 p-6 rounded-2xl bg-gradient-to-b from-[#1C1613] to-[#0A0F1D] border border-amber-700/40 flex flex-col items-center text-center space-y-3">
                  <div className="w-10 h-10 rounded-full bg-amber-700/20 text-amber-500 border border-amber-600 flex items-center justify-center font-bold text-sm">
                    3
                  </div>
                  <img
                    src={top3[2].avatar || '/avatars/cyber-3.svg'}
                    alt={top3[2].username}
                    className="w-16 h-16 rounded-2xl bg-slate-800 border-2 border-amber-600/60"
                  />
                  <div>
                    <h3 className="font-bold text-white text-base">{top3[2].fullName || top3[2].username}</h3>
                    <span className="text-[11px] text-[#00F0FF]">{top3[2].username}</span>
                  </div>
                  <div className="text-xl font-extrabold text-[#F59E0B]">
                    {top3[2].totalPoints} PTS
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {top3[2].solvesCount} Solves
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Dynamic Score Progression Timeline Chart */}
          {progressionData.length > 0 && !search && (
            <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[#00F0FF] text-[11px] font-bold uppercase tracking-widest">
                    // TEMPORAL SCORE EVOLUTION (IST)
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Top Contenders Score Race
                  </h3>
                </div>
                <TrendingUp className="w-4 h-4 text-[#00F0FF]" />
              </div>

              <div className="h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={progressionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="timeLabel" stroke="#64748B" tick={{ fontSize: 10, fill: '#64748B' }} />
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
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                    {topPlayerNames.map((pName, idx) => (
                      <Line
                        key={pName}
                        type="stepAfter"
                        dataKey={pName}
                        stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Scoreboard Table */}
          <div className="p-4 sm:p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search participant name or username..."
                  className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>

              <div className="flex items-center gap-3 justify-between sm:justify-end">
                <span className="text-xs text-slate-400">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => fetchScoreboard(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#080D1A] border border-[#1E293B] hover:border-[#00FF88]/50 text-xs text-slate-300"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>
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
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500 animate-pulse">
                        [+] QUERYING REAL-TIME REGISTRY...
                      </td>
                    </tr>
                  ) : leaderboard.length > 0 ? (
                    leaderboard.map((entry) => {
                      const isCurrent = user && (user.id === entry.id || user.id === entry.userId);
                      return (
                        <tr
                          key={entry.id || entry.userId || entry.rank}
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
                            <div className="flex items-center gap-3">
                              <img
                                src={entry.avatar || '/avatars/cyber-1.svg'}
                                alt={entry.username}
                                className="w-8 h-8 rounded-lg bg-slate-800 shrink-0"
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

                          <td className="py-3.5 px-4 text-right font-extrabold text-[#00FF88] text-sm">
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
                        No registered participants found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-[#1E293B]">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#080D1A] text-slate-300 border border-[#1E293B] disabled:opacity-40 hover:bg-slate-800 text-xs"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="text-xs text-slate-400">
                  Page {page} of {totalPages}
                </span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  className="flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#080D1A] text-slate-300 border border-[#1E293B] disabled:opacity-40 hover:bg-slate-800 text-xs"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
