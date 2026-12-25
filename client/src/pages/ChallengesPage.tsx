import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Search, 
  Filter, 
  Flag, 
  CheckCircle2, 
  Download, 
  Lightbulb, 
  Sparkles,
  ArrowUpDown,
  RotateCcw
} from 'lucide-react';
import { api } from '../services/api';
import { Challenge, ChallengeCategory, Difficulty } from '../types';
import { CategoryIcon, getDifficultyColor } from '../components/challenges/CategoryIcon';
import { ChallengeDetailModal } from '../components/challenges/ChallengeDetailModal';
import { useAuth } from '../context/AuthContext';

export const ChallengesPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChallengeSlug, setSelectedChallengeSlug] = useState<string | null>(null);

  // Filters state
  const [category, setCategory] = useState<string>(searchParams.get('category') || 'ALL');
  const [difficulty, setDifficulty] = useState<string>('ALL');
  const [status, setStatus] = useState<string>('ALL'); // ALL, SOLVED, UNSOLVED
  const [search, setSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<'points-asc' | 'points-desc' | 'solves'>('points-asc');

  const categories = [
    'ALL',
    'Web Exploitation',
    'Cryptography',
    'Digital Forensics',
    'Reverse Engineering',
    'Binary Exploitation',
    'OSINT',
    'Steganography',
    'Miscellaneous',
    'Secure Coding'
  ];

  const difficulties = ['ALL', 'EASY', 'MEDIUM', 'HARD', 'INSANE'];

  const fetchChallenges = async () => {
    try {
      setLoading(true);
      const res = await api.getChallenges({
        category: category !== 'ALL' ? category : undefined,
        difficulty: difficulty !== 'ALL' ? difficulty : undefined,
        status: status !== 'ALL' ? status : undefined,
        search: search.trim() ? search.trim() : undefined
      });
      if (res.success) {
        setChallenges(res.challenges);
      }
    } catch (err) {
      console.error('Failed to load challenges:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenges();
  }, [category, difficulty, status]);

  // Sort challenges
  const sortedChallenges = [...challenges].sort((a, b) => {
    if (sortBy === 'points-asc') return a.points - b.points;
    if (sortBy === 'points-desc') return b.points - a.points;
    if (sortBy === 'solves') return b.solveCount - a.solveCount;
    return 0;
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchChallenges();
  };

  const handleResetFilters = () => {
    setCategory('ALL');
    setDifficulty('ALL');
    setStatus('ALL');
    setSearch('');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-mono">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1E293B] pb-6">
        <div>
          <div className="text-[#00FF88] text-xs font-bold tracking-widest uppercase mb-1">
            // OPERATIONAL RECONNAISSANCE
          </div>
          <h1 className="text-3xl font-extrabold text-white">
            Challenge Explorer
          </h1>
          <p className="text-xs text-slate-400 font-sans mt-1">
            Browse, filter, and infiltrate authorized targets across 9 cybersecurity vectors.
          </p>
        </div>

        {/* Global Solve Counter summary */}
        <div className="flex items-center gap-3 text-xs">
          <div className="px-3.5 py-2 rounded-xl bg-[#0B1120] border border-[#1E293B] text-slate-300">
            Targets Active: <span className="text-[#00FF88] font-bold">{challenges.length}</span>
          </div>
          {user && (
            <div className="px-3.5 py-2 rounded-xl bg-[#0B1120] border border-[#1E293B] text-slate-300">
              Captured: <span className="text-[#00F0FF] font-bold">{challenges.filter(c => c.isSolved).length}</span>
            </div>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
        {/* Search input and sort controls */}
        <div className="flex flex-col md:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search target by keyword or description..."
              className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 outline-none"
            />
          </form>

          <div className="flex items-center gap-2 text-xs">
            {/* Difficulty select */}
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="bg-[#080D1A] border border-[#1E293B] text-slate-300 rounded-xl px-3 py-2 outline-none"
            >
              <option value="ALL">All Difficulties</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
              <option value="INSANE">Insane</option>
            </select>

            {/* Status select (if user logged in) */}
            {user && (
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="bg-[#080D1A] border border-[#1E293B] text-slate-300 rounded-xl px-3 py-2 outline-none"
              >
                <option value="ALL">All Status</option>
                <option value="UNSOLVED">Unsolved Only</option>
                <option value="SOLVED">Solved Only</option>
              </select>
            )}

            {/* Sort by */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#080D1A] border border-[#1E293B] text-slate-300 rounded-xl px-3 py-2 outline-none"
            >
              <option value="points-asc">Points: Low to High</option>
              <option value="points-desc">Points: High to Low</option>
              <option value="solves">Most Solved</option>
            </select>

            <button
              onClick={handleResetFilters}
              title="Reset Filters"
              className="p-2 rounded-xl bg-[#080D1A] border border-[#1E293B] text-slate-400 hover:text-white"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#1E293B]/60 text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${
                category === cat
                  ? 'bg-[#00FF88]/15 border-[#00FF88] text-[#00FF88] shadow-[0_0_10px_rgba(0,255,136,0.2)]'
                  : 'bg-[#080D1A] border-[#1E293B] text-slate-400 hover:text-white hover:border-slate-700'
              }`}
            >
              {cat !== 'ALL' && <CategoryIcon category={cat} className="w-3.5 h-3.5" />}
              <span>{cat}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Challenges Grid */}
      {loading ? (
        <div className="py-24 text-center text-slate-400 animate-pulse text-xs">
          [+] RETRIEVING TARGET REGISTRY FROM CYBER GRID...
        </div>
      ) : sortedChallenges.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sortedChallenges.map((ch) => (
            <div
              key={ch.id}
              onClick={() => setSelectedChallengeSlug(ch.slug)}
              className={`cursor-pointer p-6 rounded-2xl border transition-all duration-200 relative group flex flex-col justify-between ${
                ch.isSolved
                  ? 'bg-[#09111E] border-[#00FF88]/40 hover:border-[#00FF88]'
                  : 'bg-[#0B1120] border-[#1E293B] hover:border-[#00F0FF]/50 hover:bg-[#0D1527]'
              }`}
            >
              {/* Solved corner ribbon/tag */}
              {ch.isSolved && (
                <div className="absolute top-0 right-0 overflow-hidden w-20 h-20 pointer-events-none">
                  <div className="bg-[#00FF88] text-black text-[9px] font-bold py-0.5 text-center transform rotate-45 translate-x-6 translate-y-3 shadow-md">
                    SOLVED
                  </div>
                </div>
              )}

              <div>
                {/* Difficulty & Points Header */}
                <div className="flex items-center justify-between mb-4">
                  <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-lg border ${getDifficultyColor(ch.difficulty)}`}>
                    {ch.difficulty}
                  </span>
                  <span className="text-base font-extrabold text-[#00FF88]">
                    {ch.points} PTS
                  </span>
                </div>

                {/* Category Icon & Name */}
                <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                  <CategoryIcon category={ch.category} className="w-3.5 h-3.5" />
                  <span className="truncate">{ch.category}</span>
                </div>

                {/* Title */}
                <h3 className="text-base font-bold text-white group-hover:text-[#00F0FF] transition-colors line-clamp-1 mb-2">
                  {ch.title}
                </h3>

                {/* Description snippet */}
                <p className="text-xs text-slate-400 font-sans line-clamp-2 leading-relaxed">
                  {ch.description.replace(/###|```|#/g, '')}
                </p>
              </div>

              {/* Card Footer */}
              <div className="mt-6 pt-4 border-t border-[#1E293B] flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-3">
                  <span>{ch.solveCount} Solves</span>
                  {ch.hasAttachment && (
                    <span className="flex items-center gap-1 text-[#00F0FF]" title="Has downloadable artifact">
                      <Download className="w-3.5 h-3.5" /> File
                    </span>
                  )}
                  {ch.hintsCount && ch.hintsCount > 0 ? (
                    <span className="flex items-center gap-1 text-amber-400" title={`${ch.hintsCount} hints available`}>
                      <Lightbulb className="w-3.5 h-3.5" /> {ch.hintsCount}
                    </span>
                  ) : null}
                </div>

                <span className="text-[#00FF88] group-hover:translate-x-1 transition-transform font-bold text-[11px]">
                  Infiltrate &rarr;
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center text-slate-400 space-y-3 bg-[#0B1120] rounded-2xl border border-[#1E293B]">
          <Flag className="w-10 h-10 mx-auto text-slate-600" />
          <div className="text-sm font-bold text-white">No targets found</div>
          <p className="text-xs text-slate-500 font-sans">
            Try adjusting your search query or reset category and difficulty filters.
          </p>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Challenge Detail Modal */}
      {selectedChallengeSlug && (
        <ChallengeDetailModal
          challengeIdOrSlug={selectedChallengeSlug}
          onClose={() => setSelectedChallengeSlug(null)}
          onSolveSuccess={() => {
            fetchChallenges();
          }}
        />
      )}
    </div>
  );
};
