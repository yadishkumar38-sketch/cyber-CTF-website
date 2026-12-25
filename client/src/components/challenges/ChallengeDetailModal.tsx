import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  X, 
  Flag, 
  Download, 
  Lightbulb, 
  Users, 
  CheckCircle2, 
  AlertCircle, 
  ShieldAlert, 
  Lock, 
  Unlock, 
  Zap,
  Clock,
  Send,
  Sparkles
} from 'lucide-react';
import { Challenge } from '../../types';
import { CategoryIcon, getDifficultyColor } from './CategoryIcon';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface ChallengeDetailModalProps {
  challengeIdOrSlug: string;
  onClose: () => void;
  onSolveSuccess: (points: number, isFirstBlood: boolean) => void;
}

export const ChallengeDetailModal: React.FC<ChallengeDetailModalProps> = ({
  challengeIdOrSlug,
  onClose,
  onSolveSuccess
}) => {
  const { user, refreshUser } = useAuth();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [flagInput, setFlagInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<'DETAILS' | 'SOLVERS'>('DETAILS');
  const [unlockingHintId, setUnlockingHintId] = useState<string | null>(null);

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const data = await api.getChallengeDetails(challengeIdOrSlug);
      if (data.success && data.challenge) {
        setChallenge(data.challenge);
      } else {
        setError('Failed to load challenge details.');
      }
    } catch (err: any) {
      setError(err.message || 'Error connecting to target node.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [challengeIdOrSlug]);

  const handleFlagSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    if (!user) {
      setSubmitFeedback({
        type: 'error',
        message: 'Authentication required. Please log in to submit flags.'
      });
      return;
    }

    const trimmed = flagInput.trim();
    if (!trimmed) return;

    try {
      setSubmitting(true);
      setSubmitFeedback(null);

      const res = await api.submitFlag(challenge.id, trimmed);

      if (res.success) {
        // Confetti explosion
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#00FF88', '#00F0FF', '#3B82F6', '#F59E0B']
        });

        setSubmitFeedback({
          type: 'success',
          message: res.message || 'FLAG CAPTURED! Target compromised.'
        });

        onSolveSuccess(res.pointsAwarded, res.isFirstBlood);
        await refreshUser();
        await fetchDetails();
        setFlagInput('');
      }
    } catch (err: any) {
      setSubmitFeedback({
        type: 'error',
        message: err.message || 'Incorrect flag. Verification failed.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlockHint = async (hintId: string, penalty: number) => {
    if (!window.confirm(`Unlocking this hint will apply a penalty of ${penalty} points if you solve the challenge. Proceed?`)) {
      return;
    }

    try {
      setUnlockingHintId(hintId);
      const res = await api.unlockHint(hintId);
      if (res.success && challenge) {
        // Update local hint list
        setChallenge({
          ...challenge,
          hints: challenge.hints?.map(h => 
            h.id === hintId ? { ...h, isUnlocked: true, content: res.hint.content } : h
          )
        });
        await refreshUser();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to unlock hint.');
    } finally {
      setUnlockingHintId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-[#0A0F1D] border border-[#1E293B] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Top Header */}
        <div className="bg-[#0F172A] px-6 py-4 border-b border-[#1E293B] flex items-center justify-between">
          <div className="flex items-center gap-3">
            {challenge && <CategoryIcon category={challenge.category} className="w-6 h-6" />}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white font-mono">
                  {challenge ? challenge.title : 'Loading challenge...'}
                </h3>
                {challenge?.isSolved && (
                  <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-[#00FF88]/20 text-[#00FF88] border border-[#00FF88]/40 font-mono">
                    <CheckCircle2 className="w-3 h-3" /> CAPTURED
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400 font-mono mt-0.5">
                <span>{challenge?.category}</span>
                <span>•</span>
                <span>Author: {challenge?.author}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {challenge && (
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-1 text-xs font-mono font-bold rounded-lg border ${getDifficultyColor(challenge.difficulty)}`}>
                  {challenge.difficulty}
                </span>
                <span className="px-3 py-1 text-xs font-mono font-extrabold rounded-lg bg-[#00FF88]/10 text-[#00FF88] border border-[#00FF88]/30">
                  {challenge.points} PTS
                </span>
              </div>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-[#090E1B] px-6 border-b border-[#1E293B] flex gap-6 text-xs font-mono">
          <button
            onClick={() => setActiveTab('DETAILS')}
            className={`py-3 font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'DETAILS'
                ? 'border-[#00FF88] text-[#00FF88]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Flag className="w-4 h-4" /> Challenge Recon
          </button>
          <button
            onClick={() => setActiveTab('SOLVERS')}
            className={`py-3 font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'SOLVERS'
                ? 'border-[#00F0FF] text-[#00F0FF]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" /> Solvers ({challenge?.solvers?.length || 0})
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="py-20 text-center font-mono text-slate-400 animate-pulse">
              [+] PROBING ARTIFACT DATA STREAM...
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-950/40 border border-red-800 text-red-300 font-mono text-xs">
              {error}
            </div>
          ) : challenge && activeTab === 'DETAILS' ? (
            <>
              {/* First Blood Alert Banner if available */}
              {challenge.firstBlood && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#0F172A] border border-[#1E293B] text-xs font-mono">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">🩸</span>
                    <div>
                      <span className="text-[#EF4444] font-bold">First Blood Claimed:</span>{' '}
                      <span className="text-white font-semibold">{challenge.firstBlood.username}</span>
                    </div>
                  </div>
                  <div className="text-slate-500 text-[11px] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(challenge.firstBlood.solvedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              )}

              {/* Challenge Description */}
              <div className="prose prose-invert max-w-none text-slate-300 font-sans text-sm leading-relaxed whitespace-pre-wrap bg-[#080C17] p-5 rounded-xl border border-[#1E293B]/80 font-mono">
                {challenge.description}
              </div>

              {/* Downloadable Attachment Section */}
              {challenge.attachmentUrl && (
                <div className="p-4 rounded-xl bg-[#0D1527] border border-[#1E293B] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-[#00F0FF]/10 text-[#00F0FF]">
                      <Download className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white font-mono">
                        {challenge.attachmentName || 'challenge_attachment.bin'}
                      </div>
                      <div className="text-xs text-slate-400 font-mono">
                        Download verified challenge artifacts for analysis
                      </div>
                    </div>
                  </div>
                  <a
                    href={`http://localhost:5000${challenge.attachmentUrl}`}
                    download
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#00F0FF]/15 hover:bg-[#00F0FF]/25 text-[#00F0FF] border border-[#00F0FF]/40 text-xs font-mono font-bold transition-all"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </a>
                </div>
              )}

              {/* Hints Section */}
              {challenge.hints && challenge.hints.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4 text-[#F59E0B]" />
                    Tactical Intelligence & Hints ({challenge.hints.length})
                  </h4>

                  <div className="space-y-2">
                    {challenge.hints.map((hint, idx) => (
                      <div
                        key={hint.id}
                        className="p-3.5 rounded-xl bg-[#090E1B] border border-[#1E293B] text-xs font-mono"
                      >
                        {hint.isUnlocked ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-slate-400 text-[11px]">
                              <span className="text-[#00FF88] flex items-center gap-1">
                                <Unlock className="w-3.5 h-3.5" /> Hint #{idx + 1} (Unlocked)
                              </span>
                              {hint.penalty > 0 && (
                                <span className="text-slate-500">Penalty: -{hint.penalty} pts</span>
                              )}
                            </div>
                            <div className="text-slate-200 bg-[#0F172A] p-3 rounded-lg border border-slate-800">
                              {hint.content}
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-slate-400">
                              <Lock className="w-4 h-4 text-slate-500" />
                              <span>Hint #{idx + 1}</span>
                              <span className="text-[11px] text-amber-400">
                                (Cost: -{hint.penalty} PTS)
                              </span>
                            </div>
                            <button
                              disabled={unlockingHintId === hint.id}
                              onClick={() => handleUnlockHint(hint.id, hint.penalty)}
                              className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/40 text-xs font-bold transition-all disabled:opacity-50"
                            >
                              {unlockingHintId === hint.id ? 'Decrypting...' : 'Unlock Hint'}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : challenge && activeTab === 'SOLVERS' ? (
            <div className="space-y-3 font-mono">
              {challenge.solvers && challenge.solvers.length > 0 ? (
                <div className="space-y-2">
                  {challenge.solvers.map((s, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                        s.isFirstBlood
                          ? 'bg-red-950/20 border-red-900/60'
                          : 'bg-[#090E1B] border-[#1E293B]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={s.avatar || '/avatars/cyber-1.svg'}
                          alt={s.username}
                          className="w-7 h-7 rounded-lg bg-slate-800"
                        />
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{s.username}</span>
                          {s.isFirstBlood && (
                            <span className="px-2 py-0.5 rounded bg-red-900/60 text-red-300 text-[10px] border border-red-700">
                              🩸 FIRST BLOOD
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-slate-400 text-[11px]">
                        <span className="text-[#00FF88] font-bold">+{s.pointsAwarded} PTS</span>
                        <span>{new Date(s.solvedAt).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-slate-500 text-xs">
                  No solvers yet! Be the first to claim First Blood! 🩸
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Modal Footer: Flag Submission Form */}
        <div className="bg-[#090E1B] p-6 border-t border-[#1E293B]">
          {challenge?.isSolved ? (
            <div className="p-3.5 rounded-xl bg-[#00FF88]/10 border border-[#00FF88]/30 flex items-center justify-between font-mono text-xs text-[#00FF88]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>You have successfully captured and claimed this flag!</span>
              </div>
              <span className="font-bold">SOLVED</span>
            </div>
          ) : (
            <form onSubmit={handleFlagSubmit} className="space-y-3 font-mono">
              {submitFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    submitFeedback.type === 'success'
                      ? 'bg-[#00FF88]/15 border border-[#00FF88]/40 text-[#00FF88]'
                      : 'bg-red-950/40 border border-red-800 text-red-300 animate-shake'
                  }`}
                >
                  {submitFeedback.type === 'success' ? (
                    <Sparkles className="w-4 h-4 text-[#00FF88]" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-400" />
                  )}
                  <span>{submitFeedback.message}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={flagInput}
                    onChange={(e) => setFlagInput(e.target.value)}
                    placeholder="CNCTF{your_captured_flag_here}"
                    className="w-full bg-[#0E1626] border border-[#1E293B] focus:border-[#00FF88] rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 outline-none transition-colors"
                  />
                  <span className="absolute right-3 top-2.5 text-[10px] text-slate-500">
                    FORMAT: CNCTF&#123;...&#125;
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !flagInput.trim()}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 transition-all text-xs disabled:opacity-50 shadow-[0_0_15px_rgba(0,255,136,0.3)]"
                >
                  {submitting ? (
                    'Verifying...'
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" /> Submit Flag
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
