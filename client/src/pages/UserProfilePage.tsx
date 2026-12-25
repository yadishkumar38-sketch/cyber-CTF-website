import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  Trophy, 
  Flag, 
  Award, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  Edit3, 
  Layers,
  X,
  Check,
  Shield
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CategoryIcon, getDifficultyColor } from '../components/challenges/CategoryIcon';

export const UserProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser, refreshUser } = useAuth();

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Edit state
  const [bioInput, setBioInput] = useState('');
  const [avatarInput, setAvatarInput] = useState('/avatars/cyber-1.svg');
  const [saving, setSaving] = useState(false);

  const isOwnProfile = currentUser && currentUser.username === username;

  const fetchProfile = async () => {
    if (!username) return;
    try {
      setLoading(true);
      const res = await api.getUserProfile(username);
      if (res.success) {
        setProfile(res.profile);
        setBioInput(res.profile.bio || '');
        setAvatarInput(res.profile.avatar || '/avatars/cyber-1.svg');
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [username]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.updateProfile({ bio: bioInput, avatar: avatarInput });
      await refreshUser();
      await fetchProfile();
      setEditModalOpen(false);
    } catch (err) {
      alert('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center font-mono text-slate-400 text-xs animate-pulse">
        [+] RETRIEVING OPERATIVE PROFILE DOSSIER...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="py-24 text-center font-mono text-slate-400 text-xs">
        Operative record not found.
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-mono">
      {/* Profile Card Header */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-[#0B1120] via-[#0E1626] to-[#0B1120] border border-[#1E293B] shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <img
            src={profile.avatar || '/avatars/cyber-1.svg'}
            alt={profile.username}
            className="w-20 h-20 rounded-2xl bg-slate-900 border-2 border-[#00FF88]/50 shadow-[0_0_20px_rgba(0,255,136,0.25)]"
          />
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-white tracking-wide">
                {profile.username}
              </h1>
              {profile.role === 'ADMIN' && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950/80 text-red-400 border border-red-700">
                  ADMIN
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 font-sans max-w-lg leading-relaxed">
              {profile.bio || 'Operative has not provided a biography.'}
            </p>
            <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1">
              <span>Affiliation: <span className="text-[#00F0FF]">{profile.team || 'Independent'}</span></span>
              <span>•</span>
              <span>Enlisted: {new Date(profile.joinedAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {isOwnProfile && (
          <button
            onClick={() => setEditModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white border border-[#1E293B] text-xs font-bold transition-all self-start md:self-auto"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#00FF88]" /> Edit Dossier
          </button>
        )}
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>TOTAL SCORE</span>
            <Trophy className="w-4 h-4 text-[#00FF88]" />
          </div>
          <div className="text-3xl font-extrabold text-[#00FF88]">
            {profile.totalPoints}
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Verified CTF Points</div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>GLOBAL RANK</span>
            <Award className="w-4 h-4 text-[#00F0FF]" />
          </div>
          <div className="text-3xl font-extrabold text-white">
            #{profile.rank}
          </div>
          <div className="text-[10px] text-[#00F0FF] mt-1">Platform Standing</div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>SOLVES</span>
            <Flag className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <div className="text-3xl font-extrabold text-white">
            {profile.solvesCount}
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Captured Flags</div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>FIRST BLOODS</span>
            <span className="text-lg">🩸</span>
          </div>
          <div className="text-3xl font-extrabold text-red-400">
            {profile.firstBloods}
          </div>
          <div className="text-[10px] text-red-500/80 mt-1">First to Capture</div>
        </div>
      </div>

      {/* Category Performance & Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Solved Targets Table (8 cols) */}
        <div className="lg:col-span-8 p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-slate-400 text-[11px] font-bold uppercase tracking-widest">
                // COMPROMISED TARGETS
              </div>
              <h3 className="text-base font-bold text-white">Solved Challenges</h3>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Challenge</th>
                  <th className="py-2.5 px-3 font-semibold">Category</th>
                  <th className="py-2.5 px-3 font-semibold">Difficulty</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Points</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Captured At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {profile.recentSolves && profile.recentSolves.length > 0 ? (
                  profile.recentSolves.map((s: any) => (
                    <tr key={s.challengeId} className="hover:bg-[#0D1527] transition-colors">
                      <td className="py-2.5 px-3 font-bold text-white flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#00FF88]" />
                        <span>{s.challengeTitle}</span>
                        {s.isFirstBlood && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-950/80 text-red-400 border border-red-800">
                            🩸 FIRST BLOOD
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">
                        {s.category}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${getDifficultyColor(s.difficulty)}`}>
                          {s.difficulty}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold text-[#00FF88]">
                        +{s.pointsAwarded} PTS
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-500 text-[11px]">
                        {new Date(s.solvedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No targets compromised yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Badges and Category Mastery (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Achievements Shelf */}
          <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[#F59E0B] text-[11px] font-bold uppercase tracking-widest">
                  // HONORS
                </div>
                <h3 className="text-base font-bold text-white">Badges Earned</h3>
              </div>
              <Award className="w-4 h-4 text-[#F59E0B]" />
            </div>

            <div className="space-y-3">
              {profile.achievements && profile.achievements.length > 0 ? (
                profile.achievements.map((ach: any) => (
                  <div
                    key={ach.id}
                    className="p-3 rounded-xl bg-[#080D1A] border border-[#1E293B] flex items-center gap-3"
                  >
                    <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/30 text-base">
                      🏆
                    </div>
                    <div>
                      <div className="font-bold text-white text-xs">{ach.title}</div>
                      <div className="text-[11px] text-slate-400 font-sans">
                        {ach.description}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-6 text-center text-slate-500 text-xs">
                  No badges awarded yet.
                </div>
              )}
            </div>
          </div>

          {/* Category Stats */}
          <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[#00F0FF] text-[11px] font-bold uppercase tracking-widest">
                  // CATEGORY MASTERY
                </div>
                <h3 className="text-base font-bold text-white">Points by Domain</h3>
              </div>
              <Layers className="w-4 h-4 text-[#00F0FF]" />
            </div>

            <div className="space-y-2.5">
              {profile.categoryStats && profile.categoryStats.length > 0 ? (
                profile.categoryStats.map((cs: any) => (
                  <div key={cs.category} className="p-2.5 rounded-xl bg-[#080D1A] border border-[#1E293B] flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-300">
                      <CategoryIcon category={cs.category} className="w-3.5 h-3.5" />
                      {cs.category}
                    </span>
                    <span className="text-[#00FF88] font-bold">
                      {cs.points} PTS ({cs.solved})
                    </span>
                  </div>
                ))
              ) : (
                <div className="py-6 text-center text-slate-500 text-xs">
                  No domain points recorded.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#0A0F1D] border border-[#1E293B] rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 className="text-base font-bold text-white">Update Operative Dossier</h3>
              <button onClick={() => setEditModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div className="space-y-2">
                <label className="text-slate-300 font-bold block">Select Tactical Avatar</label>
                <div className="flex gap-2">
                  {['/avatars/cyber-1.svg', '/avatars/cyber-2.svg', '/avatars/cyber-3.svg', '/avatars/cyber-4.svg'].map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => setAvatarInput(av)}
                      className={`p-1 rounded-xl border ${avatarInput === av ? 'border-[#00FF88] bg-[#00FF88]/20' : 'border-[#1E293B]'}`}
                    >
                      <img src={av} alt="avatar" className="w-10 h-10 rounded-lg" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold block">Biography / Operational Motto</label>
                <textarea
                  rows={3}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="Tell the arena about your skills..."
                  className="w-full bg-[#080D1A] border border-[#1E293B] focus:border-[#00FF88] rounded-xl p-3 text-white outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 text-xs disabled:opacity-50"
              >
                {saving ? 'Encrypting Changes...' : 'Save Dossier'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
