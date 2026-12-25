import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Zap, 
  Flag, 
  Trophy, 
  Flame, 
  ShieldCheck, 
  Terminal, 
  ArrowRight, 
  Users, 
  CheckCircle2, 
  Activity, 
  Award,
  Lock,
  ChevronRight,
  Clock
} from 'lucide-react';
import { api } from '../services/api';
import { LandingStats } from '../types';
import { InteractiveTerminal } from '../components/common/InteractiveTerminal';
import { CategoryIcon, getDifficultyColor } from '../components/challenges/CategoryIcon';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<LandingStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLanding = async () => {
      try {
        const res = await api.getLandingStats();
        if (res.success) {
          setData(res);
        }
      } catch (err) {
        console.error('Failed to load landing stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLanding();
  }, []);

  return (
    <div className="relative min-h-screen bg-[#060913] text-slate-100 overflow-hidden">
      {/* Background Cyber Grid */}
      <div className="absolute inset-0 bg-grid-cyber opacity-70 pointer-events-none" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[550px] bg-radial-vignette pointer-events-none" />

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20 lg:pt-16 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Headline & Action Buttons */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#00FF88]/10 border border-[#00FF88]/30 text-xs font-mono text-[#00FF88]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00FF88] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00FF88]"></span>
              </span>
              <span>CYBERNOVE COMPETITION PLATFORM // 2026 EDITION</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white font-mono leading-tight">
              Enter the <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00FF88] via-[#00F0FF] to-blue-400 cyber-glow-green">
                Cyber Arena.
              </span>
            </h1>

            <p className="text-lg text-slate-300 font-sans max-w-xl leading-relaxed">
              CyberNove is an authorized cybersecurity competition ground. Probe high-fidelity targets, analyze cryptographic systems, decompile binaries, and capture verified flags.
            </p>

            <div className="p-4 rounded-xl bg-[#090F1D]/80 border border-[#1E293B] text-xs font-mono text-[#00F0FF] flex items-center gap-3">
              <span className="text-xl">⚡</span>
              <div>
                <span className="font-bold">MISSION STATEMENT:</span> "Think. Exploit. Capture. Conquer."
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2 font-mono text-sm">
              <Link
                to="/challenges"
                className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 transition-all shadow-[0_0_20px_rgba(0,255,136,0.35)]"
              >
                <Flag className="w-4 h-4" />
                <span>Explore Challenges</span>
              </Link>

              {!user && (
                <Link
                  to="/register"
                  className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white border border-[#1E293B] font-bold transition-all"
                >
                  <Zap className="w-4 h-4 text-[#00F0FF]" />
                  <span>Join the Arena</span>
                </Link>
              )}

              <Link
                to="/leaderboard"
                className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-transparent hover:bg-slate-900/60 text-slate-300 hover:text-white border border-slate-800 transition-all"
              >
                <Trophy className="w-4 h-4 text-[#F59E0B]" />
                <span>View Leaderboard</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Live Interactive Shell */}
          <div className="lg:col-span-5">
            <InteractiveTerminal />
          </div>
        </div>

        {/* Live Quick Stats Bar */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B] font-mono">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>ACTIVE OPERATIVES</span>
              <Users className="w-4 h-4 text-[#00F0FF]" />
            </div>
            <div className="text-3xl font-extrabold text-white">
              {data?.stats?.totalUsers ?? '132'}
            </div>
            <div className="text-[11px] text-[#00FF88] mt-1 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00FF88]"></span> Registered Competitors
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B] font-mono">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>TARGETS LIVE</span>
              <Flag className="w-4 h-4 text-[#00FF88]" />
            </div>
            <div className="text-3xl font-extrabold text-white">
              {data?.stats?.totalChallenges ?? '11'}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Across 9 CTF Categories</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B] font-mono">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>FLAGS CAPTURED</span>
              <CheckCircle2 className="w-4 h-4 text-[#F59E0B]" />
            </div>
            <div className="text-3xl font-extrabold text-white">
              {data?.stats?.totalSolves ?? '458'}
            </div>
            <div className="text-[11px] text-amber-400 mt-1">Verified Submissions</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B] font-mono">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>ACTIVE TOURNAMENTS</span>
              <Flame className="w-4 h-4 text-[#EF4444]" />
            </div>
            <div className="text-3xl font-extrabold text-white">
              {data?.stats?.competitionsCount ?? '2'}
            </div>
            <div className="text-[11px] text-red-400 mt-1">Live Competitive Pools</div>
          </div>
        </div>
      </section>

      {/* Featured Challenges Showcase */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8">
          <div>
            <div className="text-[#00FF88] font-mono text-xs font-bold tracking-widest uppercase mb-1">
              // ACTIVE TARGET INVENTORY
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-mono text-white">
              Featured Challenges
            </h2>
          </div>
          <Link
            to="/challenges"
            className="mt-3 md:mt-0 inline-flex items-center gap-1.5 text-xs font-mono text-[#00F0FF] hover:underline"
          >
            <span>Explore All Targets</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
          {data?.featuredChallenges?.map((ch) => (
            <Link
              key={ch.id}
              to="/challenges"
              className="group p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B] hover:border-[#00FF88]/50 hover:bg-[#0D1527] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${getDifficultyColor(ch.difficulty)}`}>
                    {ch.difficulty}
                  </span>
                  <span className="text-[#00FF88] font-bold text-xs">
                    {ch.points} PTS
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                  <CategoryIcon category={ch.category} className="w-3.5 h-3.5" />
                  <span className="truncate">{ch.category}</span>
                </div>

                <h3 className="font-bold text-sm text-white group-hover:text-[#00FF88] transition-colors line-clamp-1">
                  {ch.title}
                </h3>
              </div>

              <div className="mt-4 pt-3 border-t border-[#1E293B] flex items-center justify-between text-[11px] text-slate-400">
                <span>{ch.solveCount} Solves</span>
                <span className="text-[#00F0FF] group-hover:translate-x-1 transition-transform">
                  Probe &rarr;
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* CTF Categories Grid */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-[#00F0FF] font-mono text-xs font-bold tracking-widest uppercase mb-1">
            // SPECIALIZED DOMAINS
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-mono text-white mb-3">
            Exploitation Categories
          </h2>
          <p className="text-sm text-slate-400 font-sans">
            Comprehensive domains spanning low-level binary exploitation to modern web and cryptography.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.categories?.map((cat, idx) => (
            <Link
              key={idx}
              to={`/challenges?category=${encodeURIComponent(cat.name)}`}
              className="p-5 rounded-2xl bg-[#090E1B] border border-[#1E293B] hover:border-[#00F0FF]/40 hover:bg-[#0D1527] transition-all group font-mono"
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2.5 rounded-xl bg-slate-800/80 group-hover:bg-[#00F0FF]/15 transition-colors">
                  <CategoryIcon category={cat.name} className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-sm text-white group-hover:text-[#00F0FF] transition-colors">
                  {cat.name}
                </h3>
              </div>
              <p className="text-xs text-slate-400 font-sans leading-relaxed">
                {cat.desc}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Global Leaderboard Preview & Upcoming Tournaments */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Leaderboard Preview (7 cols) */}
          <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] font-mono">
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="text-[#00FF88] text-xs font-bold uppercase tracking-widest">
                  // TOP OPERATIVES
                </div>
                <h3 className="text-xl font-bold text-white">Global Leaderboard</h3>
              </div>
              <Link
                to="/leaderboard"
                className="text-xs text-[#00F0FF] hover:underline flex items-center gap-1"
              >
                <span>Full Scoreboard</span> &rarr;
              </Link>
            </div>

            <div className="space-y-2.5">
              {data?.topPlayers?.map((player) => (
                <div
                  key={player.id}
                  className="p-3 rounded-xl bg-[#080D1A] border border-[#1E293B] flex items-center justify-between text-xs hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-6 h-6 flex items-center justify-center font-bold rounded-lg text-[11px] ${
                        player.rank === 1
                          ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40'
                          : player.rank === 2
                          ? 'bg-slate-300/20 text-slate-300 border border-slate-400/40'
                          : player.rank === 3
                          ? 'bg-amber-600/20 text-amber-500 border border-amber-600/40'
                          : 'text-slate-500'
                      }`}
                    >
                      #{player.rank}
                    </span>
                    <img
                      src={player.avatar || '/avatars/cyber-1.svg'}
                      alt={player.username}
                      className="w-7 h-7 rounded-lg bg-slate-800"
                    />
                    <div>
                      <div className="font-bold text-white flex items-center gap-1.5">
                        {player.username}
                        {player.firstBloods > 0 && (
                          <span className="text-[10px] text-red-400">🩸x{player.firstBloods}</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500">{player.teamName}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-[#00FF88] font-bold">{player.totalPoints} PTS</div>
                    <div className="text-[10px] text-slate-500">{player.solvesCount} Solves</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Competitions Card (5 cols) */}
          <div className="lg:col-span-5 p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] font-mono flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <div className="text-[#F59E0B] text-xs font-bold uppercase tracking-widest">
                    // TOURNAMENTS
                  </div>
                  <h3 className="text-xl font-bold text-white">Upcoming Events</h3>
                </div>
                <Link
                  to="/competitions"
                  className="text-xs text-[#00F0FF] hover:underline"
                >
                  View All &rarr;
                </Link>
              </div>

              <div className="space-y-4">
                {data?.competitions?.map((comp) => (
                  <div
                    key={comp.id}
                    className="p-4 rounded-xl bg-[#080D1A] border border-[#1E293B] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">{comp.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          new Date() < new Date(comp.startTime)
                            ? 'bg-blue-950/80 text-blue-400 border border-blue-800'
                            : 'bg-[#00FF88]/20 text-[#00FF88] border border-[#00FF88]/40 animate-pulse'
                        }`}
                      >
                        {new Date() < new Date(comp.startTime) ? 'UPCOMING' : 'LIVE ARENA'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-sans line-clamp-2">
                      {comp.description}
                    </p>
                    <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1">
                      <span>{new Date(comp.startTime).toLocaleDateString()}</span>
                      <Link
                        to={`/competitions/${comp.slug}`}
                        className="text-[#00FF88] hover:underline font-bold"
                      >
                        Enter Event &rarr;
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#1E293B] text-xs text-slate-400">
              <div className="flex items-center gap-2 text-slate-300 font-bold mb-1">
                <ShieldCheck className="w-4 h-4 text-[#00FF88]" />
                Server-Enforced Match Windows
              </div>
              <p className="text-[11px] text-slate-500">
                Flag submissions are automatically locked outside the sanctioned tournament timeline.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Rules & Ethical Notice Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="p-8 rounded-3xl bg-gradient-to-r from-[#0A1020] via-[#0F172A] to-[#0A1020] border border-[#1E293B] font-mono">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="md:col-span-2 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#00FF88]">
                <Lock className="w-4 h-4" />
                AUTHORIZED SECURITY OPERATIONS ONLY
              </div>
              <h3 className="text-2xl font-bold text-white">
                Ethical Engagement & Competition Integrity
              </h3>
              <p className="text-xs text-slate-300 font-sans leading-relaxed">
                CyberNove CTF is designed exclusively for authorized educational and defensive training purposes. Denial of service attacks against platform infrastructure, flag leakage, and automated brute forcing are strictly monitored by rate limiters and audit trails.
              </p>
            </div>
            <div className="flex md:justify-end">
              <Link
                to="/register"
                className="px-6 py-3 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 transition-all text-xs"
              >
                Register Security Handle
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
