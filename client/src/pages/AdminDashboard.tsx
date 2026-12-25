import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, 
  Flag, 
  Users, 
  Activity, 
  CheckCircle2, 
  AlertCircle, 
  Plus, 
  Trash2, 
  Edit, 
  Clock, 
  Volume2, 
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Upload,
  Settings,
  RefreshCw,
  Key,
  Calendar,
  Flame,
  Search,
  FileCode,
  Check,
  Archive,
  RotateCcw,
  Play,
  Square,
  History,
  UserCheck,
  UserX
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { getDifficultyColor } from '../components/challenges/CategoryIcon';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'CHALLENGES' | 'COMPETITIONS' | 'SUBMISSIONS' | 'USERS' | 'ANNOUNCEMENTS' | 'SETTINGS'>('OVERVIEW');
  const [overview, setOverview] = useState<any>(null);
  const [challenges, setChallenges] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [competitionsList, setCompetitionsList] = useState<any[]>([]);
  const [announcementsList, setAnnouncementsList] = useState<any[]>([]);
  const [platformSettings, setPlatformSettings] = useState<any>({
    platformName: 'CyberNove CTF',
    tagline: 'Think. Exploit. Capture. Conquer.',
    flagPrefix: 'CNCTF',
    flagFormat: 'CNCTF{...}',
    registrationOpen: true,
    competitionMode: false,
    leaderboardVisible: true,
    showParticipantNames: true,
    liveLeaderboardEnabled: true
  });

  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Search & filter states
  const [challengeFilterCategory, setChallengeFilterCategory] = useState('ALL');
  const [challengeSearch, setChallengeSearch] = useState('');
  const [submissionFilter, setSubmissionFilter] = useState<'ALL' | 'CORRECT' | 'INCORRECT'>('ALL');
  const [userSearch, setUserSearch] = useState('');

  // Create Challenge Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('Web Exploitation');
  const [newDifficulty, setNewDifficulty] = useState('EASY');
  const [newPoints, setNewPoints] = useState(100);
  const [newFlag, setNewFlag] = useState('');
  const [newAuthor, setNewAuthor] = useState('CyberNove Team');
  const [newCompId, setNewCompId] = useState('');
  const [newAttachmentUrl, setNewAttachmentUrl] = useState('');
  const [newAttachmentName, setNewAttachmentName] = useState('');
  const [newHints, setNewHints] = useState<{ content: string; penalty: number }[]>([
    { content: '', penalty: 15 }
  ]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [savingChallenge, setSavingChallenge] = useState(false);

  // Edit Challenge Modal
  const [editingChallenge, setEditingChallenge] = useState<any | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDifficulty, setEditDifficulty] = useState('EASY');
  const [editPoints, setEditPoints] = useState(100);
  const [editNewFlag, setEditNewFlag] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [editCompId, setEditCompId] = useState('');
  const [editAttachmentUrl, setEditAttachmentUrl] = useState('');
  const [editAttachmentName, setEditAttachmentName] = useState('');
  const [editHints, setEditHints] = useState<{ content: string; penalty: number }[]>([]);
  const [editIsPublished, setEditIsPublished] = useState(true);
  const [updatingChallenge, setUpdatingChallenge] = useState(false);

  // Competition Modal
  const [showCompModal, setShowCompModal] = useState(false);
  const [editingCompId, setEditingCompId] = useState<string | null>(null);
  const [compTitle, setCompTitle] = useState('');
  const [compSlug, setCompSlug] = useState('');
  const [compDesc, setCompDesc] = useState('');
  const [compRules, setCompRules] = useState('');
  const [compStartTime, setCompStartTime] = useState('');
  const [compEndTime, setCompEndTime] = useState('');
  const [compIsPractice, setCompIsPractice] = useState(false);
  const [compIsPublished, setCompIsPublished] = useState(true);
  const [compLeaderboardVisible, setCompLeaderboardVisible] = useState(true);
  const [compShowParticipantNames, setCompShowParticipantNames] = useState(true);
  const [compLiveLeaderboardEnabled, setCompLiveLeaderboardEnabled] = useState(true);
  const [savingComp, setSavingComp] = useState(false);

  // Historical records modal
  const [historyData, setHistoryData] = useState<any | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyTab, setHistoryTab] = useState<'PARTICIPANTS' | 'SUBMISSIONS'>('PARTICIPANTS');

  // Announcement state
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annPriority, setAnnPriority] = useState('INFO');
  const [annCompId, setAnnCompId] = useState('');
  const [postingAnn, setPostingAnn] = useState(false);

  // Password reset modal
  const [resetUser, setResetUser] = useState<any | null>(null);
  const [newOperativePassword, setNewOperativePassword] = useState('');
  const [resettingPassword, setResettingPassword] = useState(false);

  // Platform settings save state
  const [savingSettings, setSavingSettings] = useState(false);

  const categories = [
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

  useEffect(() => {
    if (user && user.role !== 'ADMIN') {
      navigate('/dashboard');
      return;
    }
    loadData();
  }, [user]);

  const showBanner = (text: string, type: 'success' | 'error' = 'success') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 5000);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [ovRes, chRes, subRes, usrRes, compRes, annRes, setRes] = await Promise.all([
        api.admin.getOverview().catch(() => ({ success: false })),
        api.admin.getChallenges().catch(() => ({ success: false })),
        api.admin.getSubmissions(100).catch(() => ({ success: false })),
        api.admin.getUsers().catch(() => ({ success: false })),
        api.admin.getCompetitions().catch(() => ({ success: false })),
        api.admin.getAnnouncements().catch(() => ({ success: false })),
        api.admin.getSettings().catch(() => ({ success: false }))
      ]);

      if (ovRes.success) setOverview(ovRes.stats);
      if (chRes.success) setChallenges(chRes.challenges);
      if (subRes.success) setSubmissions(subRes.submissions);
      if (usrRes.success) setUsersList(usrRes.users);
      if (compRes.success) setCompetitionsList(compRes.competitions);
      if (annRes.success) setAnnouncementsList(annRes.announcements);
      if (setRes.success && setRes.settings) setPlatformSettings(setRes.settings);
    } catch (err: any) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Upload file handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isEdit: boolean = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingFile(true);
      const res = await api.admin.uploadAttachment(file);
      if (res.success) {
        if (isEdit) {
          setEditAttachmentUrl(res.attachmentUrl);
          setEditAttachmentName(res.attachmentName);
        } else {
          setNewAttachmentUrl(res.attachmentUrl);
          setNewAttachmentName(res.attachmentName);
        }
        showBanner(`Attached file "${res.attachmentName}" uploaded successfully.`);
      }
    } catch (err: any) {
      alert(err.message || 'Attachment upload failed.');
    } finally {
      setUploadingFile(false);
    }
  };

  // Create Challenge
  const handleCreateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim() || !newFlag.trim()) {
      alert('Title, description, and flag are required.');
      return;
    }

    try {
      setSavingChallenge(true);
      const filteredHints = newHints
        .filter(h => h.content.trim())
        .map(h => ({ content: h.content.trim(), penalty: Number(h.penalty) || 0 }));

      const payload: any = {
        title: newTitle.trim(),
        description: newDesc.trim(),
        category: newCategory,
        difficulty: newDifficulty,
        points: Number(newPoints),
        flag: newFlag.trim(),
        author: newAuthor.trim() || 'CyberNove Team',
        attachmentUrl: newAttachmentUrl || null,
        attachmentName: newAttachmentName || null,
        competitionId: newCompId || null,
        hints: filteredHints
      };

      await api.admin.createChallenge(payload);
      setShowCreateModal(false);
      resetNewChallengeForm();
      showBanner(`Challenge "${payload.title}" provisioned and active.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to create challenge.');
    } finally {
      setSavingChallenge(false);
    }
  };

  const resetNewChallengeForm = () => {
    setNewTitle('');
    setNewDesc('');
    setNewFlag('');
    setNewCategory('Web Exploitation');
    setNewDifficulty('EASY');
    setNewPoints(100);
    setNewAuthor('CyberNove Team');
    setNewCompId('');
    setNewAttachmentUrl('');
    setNewAttachmentName('');
    setNewHints([{ content: '', penalty: 15 }]);
  };

  // Open Edit Challenge Modal
  const openEditChallenge = (ch: any) => {
    setEditingChallenge(ch);
    setEditTitle(ch.title);
    setEditDesc(ch.description);
    setEditCategory(ch.category);
    setEditDifficulty(ch.difficulty);
    setEditPoints(ch.points);
    setEditNewFlag(''); // Leave blank if not changing flag
    setEditAuthor(ch.author || 'CyberNove Team');
    setEditCompId(ch.competitionId || '');
    setEditAttachmentUrl(ch.attachmentUrl || '');
    setEditAttachmentName(ch.attachmentName || '');
    setEditIsPublished(ch.isPublished);
    setEditHints(
      ch.hints && ch.hints.length > 0
        ? ch.hints.map((h: any) => ({ content: h.content, penalty: h.penalty }))
        : [{ content: '', penalty: 15 }]
    );
  };

  // Update Challenge
  const handleUpdateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChallenge) return;

    try {
      setUpdatingChallenge(true);
      const filteredHints = editHints
        .filter(h => h.content.trim())
        .map(h => ({ content: h.content.trim(), penalty: Number(h.penalty) || 0 }));

      const payload: any = {
        title: editTitle.trim(),
        description: editDesc.trim(),
        category: editCategory,
        difficulty: editDifficulty,
        points: Number(editPoints),
        author: editAuthor.trim(),
        competitionId: editCompId || null,
        attachmentUrl: editAttachmentUrl || null,
        attachmentName: editAttachmentName || null,
        isPublished: editIsPublished,
        hints: filteredHints
      };

      if (editNewFlag.trim()) {
        payload.flag = editNewFlag.trim();
      }

      await api.admin.updateChallenge(editingChallenge.id, payload);
      setEditingChallenge(null);
      showBanner(`Challenge "${payload.title}" updated successfully.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update challenge.');
    } finally {
      setUpdatingChallenge(false);
    }
  };

  // Fast Toggle Publish
  const handleTogglePublish = async (id: string, current: boolean, title: string) => {
    try {
      await api.admin.togglePublishChallenge(id, !current);
      showBanner(`"${title}" is now ${!current ? 'PUBLISHED' : 'UNPUBLISHED'}.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to toggle challenge state.');
    }
  };

  // Delete Challenge
  const handleDeleteChallenge = async (id: string, title: string) => {
    if (!window.confirm(`PERMANENT ACTION: Delete challenge "${title}" and all player solves/submissions?`)) {
      return;
    }
    try {
      await api.admin.deleteChallenge(id);
      showBanner(`Challenge "${title}" eliminated from database.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete challenge.');
    }
  };

  // Helper to convert Date / ISO string to YYYY-MM-DDTHH:mm in Asia/Kolkata
  const toISTInputValue = (dateVal: string | Date) => {
    const d = typeof dateVal === 'string' ? new Date(dateVal) : dateVal;
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(d);
    const get = (t: string) => parts.find(p => p.type === t)?.value || '00';
    const hour = get('hour') === '24' ? '00' : get('hour');
    return `${get('year')}-${get('month')}-${get('day')}T${hour}:${get('minute')}`;
  };

  // Competition Handlers
  const openCreateComp = () => {
    setEditingCompId(null);
    setCompTitle('');
    setCompSlug('');
    setCompDesc('');
    setCompRules('');
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    setCompStartTime(toISTInputValue(tomorrow));
    setCompEndTime(toISTInputValue(end));
    setCompIsPractice(false);
    setCompIsPublished(true);
    setCompLeaderboardVisible(true);
    setCompShowParticipantNames(true);
    setCompLiveLeaderboardEnabled(true);
    setShowCompModal(true);
  };

  const openEditComp = (c: any) => {
    setEditingCompId(c.id);
    setCompTitle(c.title);
    setCompSlug(c.slug);
    setCompDesc(c.description);
    setCompRules(c.rules || '');
    setCompStartTime(toISTInputValue(c.startTime));
    setCompEndTime(toISTInputValue(c.endTime));
    setCompIsPractice(c.isPractice);
    setCompIsPublished(c.isPublished);
    setCompLeaderboardVisible(c.leaderboardVisible !== false);
    setCompShowParticipantNames(c.showParticipantNames !== false);
    setCompLiveLeaderboardEnabled(c.liveLeaderboardEnabled !== false);
    setShowCompModal(true);
  };

  const handleSaveCompetition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compTitle.trim() || !compSlug.trim() || !compStartTime || !compEndTime) {
      alert('Title, slug, start and end times are required.');
      return;
    }

    try {
      setSavingComp(true);
      // Send bare datetime-local with explicit Asia/Kolkata (+05:30) offset
      const startISO = new Date(`${compStartTime}:00+05:30`).toISOString();
      const endISO = new Date(`${compEndTime}:00+05:30`).toISOString();

      const payload: any = {
        title: compTitle.trim(),
        slug: compSlug.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
        description: compDesc.trim(),
        rules: compRules.trim() || null,
        startTime: startISO,
        endTime: endISO,
        isPractice: compIsPractice,
        isPublished: compIsPublished,
        leaderboardVisible: compLeaderboardVisible,
        showParticipantNames: compShowParticipantNames,
        liveLeaderboardEnabled: compLiveLeaderboardEnabled
      };

      if (editingCompId) {
        await api.admin.updateCompetition(editingCompId, payload);
        showBanner(`Competition "${payload.title}" updated.`);
      } else {
        await api.admin.createCompetition(payload);
        showBanner(`Competition "${payload.title}" scheduled.`);
      }
      setShowCompModal(false);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to save competition.');
    } finally {
      setSavingComp(false);
    }
  };

  const handleStartCompetition = async (id: string, title: string) => {
    try {
      const res = await api.admin.startCompetition(id);
      showBanner(res.message || `Event "${title}" started.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to start event.');
    }
  };

  const handleEndCompetition = async (id: string, title: string) => {
    if (!window.confirm(`End "${title}" now?\n\nParticipant names will immediately be removed from the public leaderboard and the event hidden from active participant listings. All historical data will be preserved for admins.`)) return;
    try {
      const res = await api.admin.endCompetition(id);
      showBanner(res.message || `Event "${title}" ended.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to end event.');
    }
  };

  const handleArchiveCompetition = async (id: string, title: string) => {
    if (!window.confirm(`Archive "${title}"? Historical records remain safely stored for admins.`)) return;
    try {
      const res = await api.admin.archiveCompetition(id);
      showBanner(res.message || `Event "${title}" archived.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to archive event.');
    }
  };

  const handleRestoreCompetition = async (id: string, title: string) => {
    try {
      const res = await api.admin.restoreCompetition(id);
      showBanner(res.message || `Event "${title}" restored.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to restore event.');
    }
  };

  const handleToggleEventLeaderboardSetting = async (c: any, field: 'leaderboardVisible' | 'showParticipantNames' | 'liveLeaderboardEnabled') => {
    try {
      const nextVal = !(c[field] !== false);
      const res = await api.admin.updateCompetitionLeaderboardSettings(c.id, { [field]: nextVal });
      showBanner(res.message || 'Event leaderboard setting updated.');
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update event leaderboard setting.');
    }
  };

  const handleResetEventLeaderboard = async (id: string, title: string) => {
    if (!window.confirm(`RESET LEADERBOARD for "${title}"?\n\nThis clears all solves/scores for this event while keeping registered participants at 0 points.`)) return;
    try {
      const res = await api.admin.resetCompetitionLeaderboard(id);
      showBanner(res.message || `Leaderboard reset for "${title}".`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to reset leaderboard.');
    }
  };

  const handleOpenHistory = async (id: string) => {
    try {
      setLoadingHistory(true);
      setHistoryTab('PARTICIPANTS');
      const res = await api.admin.getCompetitionHistoricalRecords(id);
      if (res.success) {
        setHistoryData(res);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to load historical records.');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentActive: boolean, username: string) => {
    const nextActive = !currentActive;
    if (!window.confirm(`${nextActive ? 'Activate' : 'Suspend'} account "${username}"?`)) return;
    try {
      const res = await api.admin.updateUserStatus(userId, nextActive);
      showBanner(res.message || `Account status updated for "${username}".`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update account status.');
    }
  };

  const handleDeleteCompetition = async (id: string, title: string) => {
    if (!window.confirm(`Delete competition "${title}"?`)) return;
    try {
      await api.admin.deleteCompetition(id);
      showBanner(`Competition "${title}" deleted.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete competition.');
    }
  };

  // User Handlers
  const handleToggleRole = async (userId: string, currentRole: string, username: string) => {
    const nextRole = currentRole === 'ADMIN' ? 'PLAYER' : 'ADMIN';
    if (!window.confirm(`Change role of operative "${username}" to ${nextRole}?`)) return;

    try {
      await api.admin.updateUserRole(userId, nextRole);
      showBanner(`Operative "${username}" updated to ${nextRole}.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update role.');
    }
  };

  const handleDeleteUser = async (userId: string, username: string) => {
    if (!window.confirm(`Are you sure you want to delete operative "${username}"? This cannot be undone.`)) return;

    try {
      await api.admin.deleteUser(userId);
      showBanner(`Operative "${username}" deleted.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete user.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUser || !newOperativePassword || newOperativePassword.length < 6) {
      alert('Password must be at least 6 characters.');
      return;
    }

    try {
      setResettingPassword(true);
      await api.admin.resetUserPassword(resetUser.id, newOperativePassword);
      showBanner(`Password for "${resetUser.username}" reset successfully.`);
      setResetUser(null);
      setNewOperativePassword('');
    } catch (err: any) {
      alert(err.message || 'Failed to reset password.');
    } finally {
      setResettingPassword(false);
    }
  };

  // Announcements Handlers
  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;

    try {
      setPostingAnn(true);
      await api.admin.createAnnouncement({
        title: annTitle.trim(),
        content: annContent.trim(),
        priority: annPriority,
        competitionId: annCompId || null
      });
      setAnnTitle('');
      setAnnContent('');
      setAnnCompId('');
      showBanner('Announcement broadcasted across CyberNove platform.');
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to post announcement.');
    } finally {
      setPostingAnn(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await api.admin.deleteAnnouncement(id);
      showBanner('Announcement deleted.');
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete announcement.');
    }
  };

  // Platform Settings Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSettings(true);
      await api.admin.updateSettings(platformSettings);
      showBanner('Platform configurations securely saved to database.');
    } catch (err: any) {
      alert(err.message || 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Filtered Lists
  const filteredChallenges = challenges.filter(ch => {
    const matchesCat = challengeFilterCategory === 'ALL' || ch.category === challengeFilterCategory;
    const matchesSearch = !challengeSearch || ch.title.toLowerCase().includes(challengeSearch.toLowerCase()) || ch.description.toLowerCase().includes(challengeSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const filteredSubmissions = submissions.filter(s => {
    if (submissionFilter === 'CORRECT') return s.isCorrect;
    if (submissionFilter === 'INCORRECT') return !s.isCorrect;
    return true;
  });

  const filteredUsers = usersList.filter(u => {
    if (!userSearch) return true;
    const q = userSearch.toLowerCase();
    return u.username.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  if (loading) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center font-mono text-[#00FF88] text-xs space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin text-[#00FF88]" />
        <div>[+] INITIALIZING SECURE CYBERNOVE ADMIN CONSOLE...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 font-mono">
      {/* Toast Notification */}
      {statusMessage && (
        <div className={`p-4 rounded-xl border flex items-center justify-between text-xs transition-all ${
          statusMessage.type === 'success'
            ? 'bg-[#00FF88]/10 border-[#00FF88]/40 text-[#00FF88]'
            : 'bg-red-950/70 border-red-700 text-red-300'
        }`}>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{statusMessage.text}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Admin Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-red-950/50 via-[#0B1120] to-[#0A1628] border border-red-900/50 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-red-950/80 border border-red-800 text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.3)]">
            <Shield className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white tracking-wide">
                CyberNove CTF Command Center
              </h1>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-900/80 text-red-300 border border-red-700">
                ROOT PRIVILEGES
              </span>
            </div>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Target provisioning, competition scheduling, player management, and arena broadcast controls.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          <button
            onClick={() => {
              resetNewChallengeForm();
              setShowCreateModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 text-xs shadow-[0_0_15px_rgba(0,255,136,0.3)] transition-all"
          >
            <Plus className="w-4 h-4" /> Provision Challenge
          </button>
          <button
            onClick={openCreateComp}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00F0FF] text-black font-extrabold hover:bg-[#00F0FF]/90 text-xs shadow-[0_0_15px_rgba(0,240,255,0.3)] transition-all"
          >
            <Calendar className="w-4 h-4" /> New Competition
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-[#1E293B] flex gap-2 sm:gap-6 text-xs overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setActiveTab('OVERVIEW')}
          className={`py-3 px-1 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === 'OVERVIEW' ? 'border-[#00FF88] text-[#00FF88]' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Activity className="w-4 h-4" /> Arena Health
        </button>
        <button
          onClick={() => setActiveTab('CHALLENGES')}
          className={`py-3 px-1 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === 'CHALLENGES' ? 'border-[#00F0FF] text-[#00F0FF]' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Flag className="w-4 h-4" /> Targets ({challenges.length})
        </button>
        <button
          onClick={() => setActiveTab('COMPETITIONS')}
          className={`py-3 px-1 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === 'COMPETITIONS' ? 'border-[#F59E0B] text-[#F59E0B]' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Calendar className="w-4 h-4" /> Competitions ({competitionsList.length})
        </button>
        <button
          onClick={() => setActiveTab('SUBMISSIONS')}
          className={`py-3 px-1 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === 'SUBMISSIONS' ? 'border-[#38BDF8] text-[#38BDF8]' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Clock className="w-4 h-4" /> Submissions ({submissions.length})
        </button>
        <button
          onClick={() => setActiveTab('USERS')}
          className={`py-3 px-1 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === 'USERS' ? 'border-[#8B5CF6] text-[#8B5CF6]' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" /> Operatives ({usersList.length})
        </button>
        <button
          onClick={() => setActiveTab('ANNOUNCEMENTS')}
          className={`py-3 px-1 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === 'ANNOUNCEMENTS' ? 'border-amber-400 text-amber-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Volume2 className="w-4 h-4" /> Announcements ({announcementsList.length})
        </button>
        <button
          onClick={() => setActiveTab('SETTINGS')}
          className={`py-3 px-1 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === 'SETTINGS' ? 'border-pink-500 text-pink-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Settings className="w-4 h-4" /> Platform Settings
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
              <div className="text-slate-400 text-xs mb-1">REGISTERED OPERATIVES</div>
              <div className="text-3xl font-bold text-white">{overview?.totalUsers ?? usersList.length}</div>
            </div>
            <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
              <div className="text-slate-400 text-xs mb-1">TARGETS IN DATABASE</div>
              <div className="text-3xl font-bold text-[#00FF88]">{overview?.totalChallenges ?? challenges.length}</div>
            </div>
            <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
              <div className="text-slate-400 text-xs mb-1">FLAGS CAPTURED</div>
              <div className="text-3xl font-bold text-[#00F0FF]">{overview?.totalSolves ?? 0}</div>
            </div>
            <div className="p-5 rounded-2xl bg-[#0B1120] border border-[#1E293B]">
              <div className="text-slate-400 text-xs mb-1">SUBMISSION ACCURACY</div>
              <div className="text-3xl font-bold text-amber-400">{overview?.successRate ?? 0}%</div>
            </div>
          </div>

          {/* Quick Broadcast Widget */}
          <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <Volume2 className="w-4 h-4 text-[#F59E0B]" />
              <h3>Rapid Broadcast to All Operatives</h3>
            </div>
            <form onSubmit={handlePostAnnouncement} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-slate-400 font-semibold">Title</label>
                  <input
                    type="text"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="e.g. Server Maintenance or Hint Released"
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white outline-none focus:border-[#00FF88]"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-semibold">Priority</label>
                  <select
                    value={annPriority}
                    onChange={(e) => setAnnPriority(e.target.value)}
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white outline-none"
                  >
                    <option value="INFO">INFO (Blue)</option>
                    <option value="WARNING">WARNING (Amber)</option>
                    <option value="URGENT">URGENT (Red)</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-slate-400 font-semibold">Message</label>
                <textarea
                  rows={2}
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  placeholder="Type message to broadcast to arena..."
                  className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl p-3 text-white outline-none focus:border-[#00FF88]"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={postingAnn}
                className="px-5 py-2.5 rounded-xl bg-[#F59E0B] text-black font-extrabold hover:bg-[#F59E0B]/90 text-xs disabled:opacity-50"
              >
                {postingAnn ? 'Broadcasting...' : 'Broadcast Announcement'}
              </button>
            </form>
          </div>

          {/* Quick Submissions Preview */}
          <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-white font-bold text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#00FF88]" /> Recent Arena Flag Submissions
              </h3>
              <button
                onClick={() => setActiveTab('SUBMISSIONS')}
                className="text-xs text-[#00FF88] hover:underline"
              >
                View Full Feed →
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                  <tr>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Operative</th>
                    <th className="py-2.5 px-3">Target</th>
                    <th className="py-2.5 px-3">Submitted Value</th>
                    <th className="py-2.5 px-3 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B]">
                  {submissions.slice(0, 5).map((s) => (
                    <tr key={s.id} className="hover:bg-[#0D1527]">
                      <td className="py-2.5 px-3">
                        {s.isCorrect ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#00FF88]/15 text-[#00FF88] border border-[#00FF88]/30">
                            ACCEPTED {s.isFirstBlood && '🩸'}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950/80 text-red-400 border border-red-800">
                            REJECTED
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-white">{s.user?.username}</td>
                      <td className="py-2.5 px-3 text-slate-300">{s.challenge?.title}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-400">{s.submittedFlag}</td>
                      <td className="py-2.5 px-3 text-right text-slate-500">
                        {new Date(s.submittedAt).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CHALLENGES */}
      {activeTab === 'CHALLENGES' && (
        <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-white text-base">Target Inventory ({filteredChallenges.length})</h3>
              <p className="text-xs text-slate-400">Manage, edit, publish and deploy cyber challenges in the arena.</p>
            </div>
            <button
              onClick={() => {
                resetNewChallengeForm();
                setShowCreateModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 text-xs self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" /> Provision New Target
            </button>
          </div>

          {/* Search & Category Filter */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <input
                type="text"
                value={challengeSearch}
                onChange={(e) => setChallengeSearch(e.target.value)}
                placeholder="Search targets by name or description..."
                className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl pl-9 pr-4 py-2.5 text-white outline-none focus:border-[#00FF88]"
              />
            </div>
            <div>
              <select
                value={challengeFilterCategory}
                onChange={(e) => setChallengeFilterCategory(e.target.value)}
                className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3 py-2.5 text-white outline-none"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Title</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Difficulty</th>
                  <th className="py-3 px-4 font-semibold text-center">Points</th>
                  <th className="py-3 px-4 font-semibold text-center">Solves</th>
                  <th className="py-3 px-4 font-semibold text-center">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {filteredChallenges.map((ch) => (
                  <tr key={ch.id} className="hover:bg-[#0D1527] transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-white">{ch.title}</div>
                      <div className="text-[11px] text-slate-500 font-sans line-clamp-1">{ch.description}</div>
                      {ch.attachmentName && (
                        <div className="text-[10px] text-[#00F0FF] flex items-center gap-1 mt-0.5">
                          <FileCode className="w-3 h-3" /> {ch.attachmentName}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-300">{ch.category}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getDifficultyColor(ch.difficulty)}`}>
                        {ch.difficulty}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-[#00FF88]">{ch.points}</td>
                    <td className="py-3 px-4 text-center text-slate-300">{ch.solvesCount}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleTogglePublish(ch.id, ch.isPublished, ch.title)}
                        className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-colors ${
                          ch.isPublished
                            ? 'bg-[#00FF88]/15 text-[#00FF88] border-[#00FF88]/40 hover:bg-[#00FF88]/25'
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                        }`}
                        title="Click to toggle published / hidden"
                      >
                        {ch.isPublished ? 'PUBLISHED' : 'DRAFT'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditChallenge(ch)}
                          className="p-1.5 rounded-lg text-[#00F0FF] hover:bg-[#00F0FF]/15 transition-colors"
                          title="Edit target"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteChallenge(ch.id, ch.title)}
                          className="p-1.5 rounded-lg text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors"
                          title="Delete target"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: COMPETITIONS */}
      {activeTab === 'COMPETITIONS' && (
        <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-white text-base">Competitions & Tournaments ({competitionsList.length})</h3>
              <p className="text-xs text-slate-400">Schedule CTF events, enforce start/end windows, and manage practice arenas.</p>
            </div>
            <button
              onClick={openCreateComp}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00F0FF] text-black font-extrabold hover:bg-[#00F0FF]/90 text-xs self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" /> New Competition
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[920px]">
              <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Event</th>
                  <th className="py-3 px-4 font-semibold">Window (IST)</th>
                  <th className="py-3 px-4 font-semibold text-center">Registered</th>
                  <th className="py-3 px-4 font-semibold text-center">Targets</th>
                  <th className="py-3 px-4 font-semibold text-center">Leaderboard Controls</th>
                  <th className="py-3 px-4 font-semibold text-center">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {competitionsList.map((c) => {
                  const status = c.effectiveStatus || c.status || 'UPCOMING';
                  const isActive = status === 'ACTIVE';
                  const isUpcoming = status === 'UPCOMING';
                  const isEnded = status === 'ENDED';
                  const isArchived = status === 'ARCHIVED' || c.isArchived;

                  return (
                    <tr key={c.id} className="hover:bg-[#0D1527] transition-colors">
                      <td className="py-3 px-4 font-bold text-white">
                        <div>{c.title}</div>
                        <div className="text-[10px] text-slate-500 font-mono">/{c.slug}</div>
                        {c.isPractice && (
                          <span className="text-[10px] text-[#00FF88] font-mono">PRACTICE MODE</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-300 text-[11px] whitespace-nowrap">
                        <div>S: {c.startTimeIST || new Date(c.startTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</div>
                        <div className="text-slate-400">E: {c.endTimeIST || new Date(c.endTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</div>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-[#00FF88]">
                        {c.registeredCount ?? c._count?.registrations ?? 0}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-[#00F0FF]">
                        {c._count?.challenges ?? 0}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          <button
                            onClick={() => handleToggleEventLeaderboardSetting(c, 'leaderboardVisible')}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              c.leaderboardVisible !== false
                                ? 'bg-[#00FF88]/15 text-[#00FF88] border-[#00FF88]/40'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                            title="Toggle leaderboard visibility"
                          >
                            {c.leaderboardVisible !== false ? 'LB ON' : 'LB OFF'}
                          </button>
                          <button
                            onClick={() => handleToggleEventLeaderboardSetting(c, 'showParticipantNames')}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              c.showParticipantNames !== false
                                ? 'bg-[#00F0FF]/15 text-[#00F0FF] border-[#00F0FF]/40'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                            title="Show/Hide participant names"
                          >
                            {c.showParticipantNames !== false ? 'NAMES' : 'ANON'}
                          </button>
                          <button
                            onClick={() => handleToggleEventLeaderboardSetting(c, 'liveLeaderboardEnabled')}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              c.liveLeaderboardEnabled !== false
                                ? 'bg-amber-500/15 text-amber-400 border-amber-500/40'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                            title="Toggle live updates"
                          >
                            {c.liveLeaderboardEnabled !== false ? 'LIVE' : 'PAUSED'}
                          </button>
                          <button
                            onClick={() => handleResetEventLeaderboard(c.id, c.title)}
                            className="p-1 rounded text-amber-400 hover:bg-amber-950/40"
                            title="Reset event leaderboard"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {isActive && (
                          <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-[#00FF88]/15 text-[#00FF88] border border-[#00FF88]/40">
                            ACTIVE
                          </span>
                        )}
                        {isUpcoming && (
                          <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/40">
                            UPCOMING
                          </span>
                        )}
                        {isEnded && (
                          <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-950/60 text-red-300 border border-red-800">
                            ENDED
                          </span>
                        )}
                        {isArchived && (
                          <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                            ARCHIVED
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenHistory(c.id)}
                            className="p-1.5 rounded-lg text-[#00FF88] hover:bg-[#00FF88]/15 transition-colors"
                            title="View historical participants & submissions"
                          >
                            <History className="w-4 h-4" />
                          </button>
                          {!isActive && !isArchived && (
                            <button
                              onClick={() => handleStartCompetition(c.id, c.title)}
                              className="p-1.5 rounded-lg text-[#00FF88] hover:bg-[#00FF88]/15 transition-colors"
                              title="Start event manually"
                            >
                              <Play className="w-4 h-4" />
                            </button>
                          )}
                          {(isActive || isUpcoming) && !isArchived && (
                            <button
                              onClick={() => handleEndCompetition(c.id, c.title)}
                              className="p-1.5 rounded-lg text-amber-400 hover:bg-amber-950/40 transition-colors"
                              title="End event manually"
                            >
                              <Square className="w-4 h-4" />
                            </button>
                          )}
                          {isArchived ? (
                            <button
                              onClick={() => handleRestoreCompetition(c.id, c.title)}
                              className="p-1.5 rounded-lg text-[#00F0FF] hover:bg-[#00F0FF]/15 transition-colors"
                              title="Restore archived event"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleArchiveCompetition(c.id, c.title)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                              title="Archive event"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => openEditComp(c)}
                            className="p-1.5 rounded-lg text-[#00F0FF] hover:bg-[#00F0FF]/15 transition-colors"
                            title="Edit competition"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteCompetition(c.id, c.title)}
                            className="p-1.5 rounded-lg text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors"
                            title="Delete competition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: SUBMISSIONS AUDIT STREAM */}
      {activeTab === 'SUBMISSIONS' && (
        <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-white text-base">Real-Time Submission Audit Stream</h3>
              <p className="text-xs text-slate-400">Detailed cryptographic verification logs with client IP and masked payloads.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSubmissionFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  submissionFilter === 'ALL' ? 'bg-[#00FF88] text-black' : 'bg-[#080D1A] text-slate-400'
                }`}
              >
                All ({submissions.length})
              </button>
              <button
                onClick={() => setSubmissionFilter('CORRECT')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  submissionFilter === 'CORRECT' ? 'bg-[#00FF88] text-black' : 'bg-[#080D1A] text-slate-400'
                }`}
              >
                Accepted
              </button>
              <button
                onClick={() => setSubmissionFilter('INCORRECT')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  submissionFilter === 'INCORRECT' ? 'bg-red-600 text-white' : 'bg-[#080D1A] text-slate-400'
                }`}
              >
                Rejected
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Operative</th>
                  <th className="py-3 px-4 font-semibold">Target</th>
                  <th className="py-3 px-4 font-semibold">Submitted Flag</th>
                  <th className="py-3 px-4 font-semibold">IP Address</th>
                  <th className="py-3 px-4 font-semibold text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {filteredSubmissions.map((s) => (
                  <tr key={s.id} className="hover:bg-[#0D1527] transition-colors">
                    <td className="py-3 px-4">
                      {s.isCorrect ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#00FF88]/15 text-[#00FF88] border border-[#00FF88]/40">
                          ACCEPTED {s.isFirstBlood && '🩸'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950/80 text-red-400 border border-red-800">
                          REJECTED
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-white">{s.user?.username}</td>
                    <td className="py-3 px-4 text-slate-300">{s.challenge?.title}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{s.submittedFlag}</td>
                    <td className="py-3 px-4 text-slate-500 text-[11px]">{s.ipAddress || '127.0.0.1'}</td>
                    <td className="py-3 px-4 text-slate-500 text-right text-[11px]">
                      {new Date(s.submittedAt).toLocaleTimeString()} ({new Date(s.submittedAt).toLocaleDateString()})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: OPERATIVES */}
      {activeTab === 'USERS' && (
        <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-white text-base">Operatives Registry ({filteredUsers.length})</h3>
              <p className="text-xs text-slate-400">View user stats, modify roles, reset credentials, or remove accounts.</p>
            </div>
            <div className="relative w-full sm:w-64 text-xs">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search username or email..."
                className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl pl-9 pr-4 py-2.5 text-white outline-none focus:border-[#00FF88]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Participant Name</th>
                  <th className="py-3 px-4 font-semibold">Username</th>
                  <th className="py-3 px-4 font-semibold">Email</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Account Status</th>
                  <th className="py-3 px-4 font-semibold text-center">Solves</th>
                  <th className="py-3 px-4 font-semibold text-center">Submissions</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {filteredUsers.map((u) => {
                  const isActive = u.isActive !== false;
                  return (
                    <tr key={u.id} className="hover:bg-[#0D1527] transition-colors">
                      <td className="py-3 px-4 font-bold text-white">
                        <div className="flex items-center gap-2">
                          <img src={u.avatar} alt="avatar" className="w-6 h-6 rounded-full border border-slate-700" />
                          <span>{u.fullName || u.username}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#00F0FF]">{u.username}</td>
                      <td className="py-3 px-4 text-slate-400">{u.email}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          u.role === 'ADMIN' ? 'bg-red-950/80 text-red-400 border border-red-700' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          isActive
                            ? 'bg-[#00FF88]/15 text-[#00FF88] border-[#00FF88]/40'
                            : 'bg-red-950/70 text-red-300 border-red-800'
                        }`}>
                          {isActive ? 'ACTIVE' : 'SUSPENDED'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center text-slate-300">{u.solvesCount}</td>
                      <td className="py-3 px-4 text-center text-slate-400">{u.submissionsCount}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleToggleUserStatus(u.id, isActive, u.username)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] border ${
                              isActive
                                ? 'bg-red-950/40 hover:bg-red-950/70 text-red-300 border-red-800'
                                : 'bg-[#00FF88]/10 hover:bg-[#00FF88]/20 text-[#00FF88] border-[#00FF88]/40'
                            }`}
                            title={isActive ? 'Suspend account' : 'Activate account'}
                          >
                            {isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                            <span>{isActive ? 'Suspend' : 'Activate'}</span>
                          </button>
                          <button
                            onClick={() => handleToggleRole(u.id, u.role, u.username)}
                            className="px-2.5 py-1 rounded bg-[#0F172A] hover:bg-[#1E293B] text-slate-300 text-[11px] border border-slate-700"
                          >
                            {u.role === 'ADMIN' ? 'Demote' : 'Make Admin'}
                          </button>
                          <button
                            onClick={() => {
                              setResetUser(u);
                              setNewOperativePassword('');
                            }}
                            className="p-1.5 rounded-lg text-amber-400 hover:bg-amber-950/40 transition-colors"
                            title="Reset password"
                          >
                            <Key className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u.id, u.username)}
                            className="p-1.5 rounded-lg text-red-400 hover:bg-red-950/40 transition-colors"
                            title="Delete user"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: ANNOUNCEMENTS */}
      {activeTab === 'ANNOUNCEMENTS' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
            <h3 className="text-white font-bold text-base flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-[#F59E0B]" /> Broadcast New Announcement
            </h3>
            <form onSubmit={handlePostAnnouncement} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-slate-400 font-semibold">Title</label>
                  <input
                    type="text"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="e.g. Binary Exploitation Hint Deployed"
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white outline-none focus:border-[#00FF88]"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-semibold">Priority</label>
                  <select
                    value={annPriority}
                    onChange={(e) => setAnnPriority(e.target.value)}
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white outline-none"
                  >
                    <option value="INFO">INFO (Blue)</option>
                    <option value="WARNING">WARNING (Amber)</option>
                    <option value="URGENT">URGENT (Red)</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-slate-400 font-semibold">Announcement Text</label>
                <textarea
                  rows={3}
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  placeholder="Enter broadcast message details..."
                  className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl p-3 text-white outline-none focus:border-[#00FF88]"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={postingAnn}
                className="px-6 py-2.5 rounded-xl bg-[#F59E0B] text-black font-extrabold hover:bg-[#F59E0B]/90 text-xs disabled:opacity-50"
              >
                {postingAnn ? 'Broadcasting...' : 'Broadcast Announcement'}
              </button>
            </form>
          </div>

          <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-4">
            <h3 className="font-bold text-white text-base">Active Broadcast History ({announcementsList.length})</h3>
            <div className="space-y-3">
              {announcementsList.map((ann) => (
                <div key={ann.id} className="p-4 rounded-xl bg-[#080D1A] border border-[#1E293B] flex items-start justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        ann.priority === 'URGENT'
                          ? 'bg-red-950/80 text-red-400 border border-red-700'
                          : ann.priority === 'WARNING'
                          ? 'bg-amber-950/80 text-amber-400 border border-amber-700'
                          : 'bg-blue-950/80 text-blue-400 border border-blue-700'
                      }`}>
                        {ann.priority}
                      </span>
                      <h4 className="font-bold text-white">{ann.title}</h4>
                      <span className="text-[10px] text-slate-500">
                        {new Date(ann.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-300 font-sans">{ann.content}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteAnnouncement(ann.id)}
                    className="p-1.5 rounded-lg text-red-400 hover:bg-red-950/40 transition-colors"
                    title="Delete announcement"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: PLATFORM SETTINGS */}
      {activeTab === 'SETTINGS' && (
        <div className="p-6 rounded-2xl bg-[#0B1120] border border-[#1E293B] space-y-6">
          <div>
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <Settings className="w-4 h-4 text-pink-500" /> Platform Global Settings
            </h3>
            <p className="text-xs text-slate-400">Configure site branding, default flag format, operative registrations, and tournament mode.</p>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4 text-xs max-w-2xl">
            <div className="space-y-1">
              <label className="text-slate-300 font-bold">Platform Name</label>
              <input
                type="text"
                value={platformSettings.platformName}
                onChange={(e) => setPlatformSettings({ ...platformSettings, platformName: e.target.value })}
                className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white outline-none focus:border-[#00FF88]"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-bold">Platform Tagline</label>
              <input
                type="text"
                value={platformSettings.tagline}
                onChange={(e) => setPlatformSettings({ ...platformSettings, tagline: e.target.value })}
                className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white outline-none focus:border-[#00FF88]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-slate-300 font-bold">Flag Prefix</label>
                <input
                  type="text"
                  value={platformSettings.flagPrefix}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, flagPrefix: e.target.value })}
                  placeholder="CNCTF"
                  className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white outline-none focus:border-[#00FF88]"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 font-bold">Default Flag Format Pattern</label>
                <input
                  type="text"
                  value={platformSettings.flagFormat}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, flagFormat: e.target.value })}
                  placeholder="CNCTF{...}"
                  className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white outline-none focus:border-[#00FF88]"
                  required
                />
              </div>
            </div>

            <div className="pt-2 space-y-3">
              <label className="flex items-center gap-3 p-3 rounded-xl bg-[#080D1A] border border-[#1E293B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={platformSettings.registrationOpen}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, registrationOpen: e.target.checked })}
                  className="w-4 h-4 accent-[#00FF88]"
                />
                <div>
                  <div className="text-white font-bold">Open Public Registrations</div>
                  <div className="text-[11px] text-slate-400">When enabled, any operative can register a new account.</div>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-[#080D1A] border border-[#1E293B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={platformSettings.competitionMode}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, competitionMode: e.target.checked })}
                  className="w-4 h-4 accent-[#00F0FF]"
                />
                <div>
                  <div className="text-white font-bold">Active Competition Mode</div>
                  <div className="text-[11px] text-slate-400">Strictly prioritize scheduled competitions over global practice targets.</div>
                </div>
              </label>

              <div className="pt-2 border-t border-[#1E293B] space-y-3">
                <div className="text-[#00FF88] text-[11px] font-bold uppercase tracking-widest">
                  Global Leaderboard Controls
                </div>

                <label className="flex items-center gap-3 p-3 rounded-xl bg-[#080D1A] border border-[#1E293B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={platformSettings.leaderboardVisible !== false}
                    onChange={(e) => setPlatformSettings({ ...platformSettings, leaderboardVisible: e.target.checked })}
                    className="w-4 h-4 accent-[#00FF88]"
                  />
                  <div>
                    <div className="text-white font-bold">Enable Participant Leaderboard Visibility</div>
                    <div className="text-[11px] text-slate-400">When disabled, participants cannot view public leaderboards.</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl bg-[#080D1A] border border-[#1E293B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={platformSettings.showParticipantNames !== false}
                    onChange={(e) => setPlatformSettings({ ...platformSettings, showParticipantNames: e.target.checked })}
                    className="w-4 h-4 accent-[#00F0FF]"
                  />
                  <div>
                    <div className="text-white font-bold">Show Participant Names</div>
                    <div className="text-[11px] text-slate-400">Disable to anonymize participant names and usernames on active leaderboards.</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl bg-[#080D1A] border border-[#1E293B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={platformSettings.liveLeaderboardEnabled !== false}
                    onChange={(e) => setPlatformSettings({ ...platformSettings, liveLeaderboardEnabled: e.target.checked })}
                    className="w-4 h-4 accent-amber-400"
                  />
                  <div>
                    <div className="text-white font-bold">Enable Live Leaderboard Updates</div>
                    <div className="text-[11px] text-slate-400">Auto-refresh standings on participant dashboards and scoreboard pages.</div>
                  </div>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 text-xs shadow-[0_0_15px_rgba(0,255,136,0.25)] disabled:opacity-50"
            >
              {savingSettings ? 'Saving Settings...' : 'Save Platform Configuration'}
            </button>
          </form>
        </div>
      )}

      {/* MODAL 1: PROVISION NEW CHALLENGE */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-2xl bg-[#0A0F1D] border border-[#1E293B] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Flag className="w-4 h-4 text-[#00FF88]" /> Provision New CTF Target
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateChallenge} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">Target Title</label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. SQL Injection Recon"
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-[#00FF88]"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">Difficulty</label>
                  <select
                    value={newDifficulty}
                    onChange={(e) => setNewDifficulty(e.target.value)}
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none"
                  >
                    <option value="EASY">EASY</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HARD">HARD</option>
                    <option value="INSANE">INSANE</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">Points</label>
                  <input
                    type="number"
                    value={newPoints}
                    onChange={(e) => setNewPoints(Number(e.target.value))}
                    min={10}
                    max={5000}
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-[#00FF88]"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 font-bold">Correct Flag (Salted HMAC-SHA256)</label>
                <input
                  type="text"
                  value={newFlag}
                  onChange={(e) => setNewFlag(e.target.value)}
                  placeholder="CNCTF{secret_flag_value}"
                  className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-[#00FF88]"
                  required
                />
                <span className="text-[10px] text-slate-500">
                  Secure hash is calculated on server. Plaintext flag is never stored in public frontend.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 font-bold">Description & Recon Instructions (Markdown)</label>
                <textarea
                  rows={4}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Describe target system, port, scenario, and objectives..."
                  className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl p-3 text-white outline-none focus:border-[#00FF88]"
                  required
                />
              </div>

              {/* Attachment File Upload */}
              <div className="space-y-1 p-3.5 rounded-xl bg-[#080D1A] border border-[#1E293B]">
                <label className="text-slate-300 font-bold flex items-center justify-between">
                  <span>Challenge Attachment (Optional)</span>
                  {uploadingFile && <span className="text-xs text-[#00F0FF]">Uploading to Vault...</span>}
                </label>
                <div className="flex items-center gap-3">
                  <label className="px-3 py-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-slate-200 cursor-pointer flex items-center gap-2">
                    <Upload className="w-3.5 h-3.5 text-[#00F0FF]" /> Upload File
                    <input
                      type="file"
                      onChange={(e) => handleFileUpload(e, false)}
                      className="hidden"
                    />
                  </label>
                  {newAttachmentName ? (
                    <span className="text-[#00FF88] flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> {newAttachmentName}
                    </span>
                  ) : (
                    <span className="text-slate-500">No file selected (ZIP, PCAP, binary, source code)</span>
                  )}
                </div>
              </div>

              {/* Tactical Hints */}
              <div className="space-y-2 pt-2 border-t border-[#1E293B]">
                <div className="flex items-center justify-between">
                  <label className="text-slate-300 font-bold">Tactical Hints</label>
                  <button
                    type="button"
                    onClick={() => setNewHints([...newHints, { content: '', penalty: 15 }])}
                    className="text-[#00FF88] hover:underline text-[11px]"
                  >
                    + Add Hint
                  </button>
                </div>
                {newHints.map((h, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2">
                    <input
                      type="text"
                      placeholder={`Hint #${idx + 1} text`}
                      value={h.content}
                      onChange={(e) => {
                        const copy = [...newHints];
                        copy[idx].content = e.target.value;
                        setNewHints(copy);
                      }}
                      className="col-span-3 bg-[#080D1A] border border-[#1E293B] rounded-lg px-3 py-2 text-white outline-none"
                    />
                    <input
                      type="number"
                      placeholder="Penalty"
                      value={h.penalty}
                      onChange={(e) => {
                        const copy = [...newHints];
                        copy[idx].penalty = Number(e.target.value);
                        setNewHints(copy);
                      }}
                      className="bg-[#080D1A] border border-[#1E293B] rounded-lg px-3 py-2 text-white outline-none text-center"
                    />
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingChallenge}
                  className="w-full py-3 rounded-xl bg-[#00FF88] text-black font-extrabold hover:bg-[#00FF88]/90 text-xs shadow-[0_0_15px_rgba(0,255,136,0.3)] disabled:opacity-50"
                >
                  {savingChallenge ? 'Deploying Target...' : 'Deploy Challenge to Cyber Arena'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT CHALLENGE */}
      {editingChallenge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-2xl bg-[#0A0F1D] border border-[#1E293B] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Edit className="w-4 h-4 text-[#00F0FF]" /> Edit Target: {editingChallenge.title}
              </h3>
              <button onClick={() => setEditingChallenge(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleUpdateChallenge} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">Target Title</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-[#00F0FF]"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">Difficulty</label>
                  <select
                    value={editDifficulty}
                    onChange={(e) => setEditDifficulty(e.target.value)}
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none"
                  >
                    <option value="EASY">EASY</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HARD">HARD</option>
                    <option value="INSANE">INSANE</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">Points</label>
                  <input
                    type="number"
                    value={editPoints}
                    onChange={(e) => setEditPoints(Number(e.target.value))}
                    min={10}
                    max={5000}
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-[#00F0FF]"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 font-bold">Update Flag (Leave empty to keep existing flag)</label>
                <input
                  type="text"
                  value={editNewFlag}
                  onChange={(e) => setEditNewFlag(e.target.value)}
                  placeholder="Leave empty or enter new CNCTF{...}"
                  className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-[#00F0FF]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 font-bold">Description (Markdown)</label>
                <textarea
                  rows={4}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl p-3 text-white outline-none focus:border-[#00F0FF]"
                  required
                />
              </div>

              {/* Attachment File Upload */}
              <div className="space-y-1 p-3.5 rounded-xl bg-[#080D1A] border border-[#1E293B]">
                <label className="text-slate-300 font-bold flex items-center justify-between">
                  <span>Attachment</span>
                  {uploadingFile && <span className="text-xs text-[#00F0FF]">Uploading...</span>}
                </label>
                <div className="flex items-center gap-3">
                  <label className="px-3 py-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-slate-200 cursor-pointer flex items-center gap-2">
                    <Upload className="w-3.5 h-3.5 text-[#00F0FF]" /> Replace File
                    <input
                      type="file"
                      onChange={(e) => handleFileUpload(e, true)}
                      className="hidden"
                    />
                  </label>
                  {editAttachmentName ? (
                    <span className="text-[#00FF88] flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> {editAttachmentName}
                    </span>
                  ) : (
                    <span className="text-slate-500">No file attached</span>
                  )}
                  {editAttachmentUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditAttachmentUrl('');
                        setEditAttachmentName('');
                      }}
                      className="text-red-400 hover:underline text-[10px]"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Publish Toggle */}
              <label className="flex items-center gap-3 p-3 rounded-xl bg-[#080D1A] border border-[#1E293B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editIsPublished}
                  onChange={(e) => setEditIsPublished(e.target.checked)}
                  className="w-4 h-4 accent-[#00FF88]"
                />
                <div>
                  <div className="text-white font-bold">Published to Arena</div>
                  <div className="text-[11px] text-slate-400">If unchecked, this target is hidden in draft mode.</div>
                </div>
              </label>

              {/* Tactical Hints */}
              <div className="space-y-2 pt-2 border-t border-[#1E293B]">
                <div className="flex items-center justify-between">
                  <label className="text-slate-300 font-bold">Tactical Hints</label>
                  <button
                    type="button"
                    onClick={() => setEditHints([...editHints, { content: '', penalty: 15 }])}
                    className="text-[#00FF88] hover:underline text-[11px]"
                  >
                    + Add Hint
                  </button>
                </div>
                {editHints.map((h, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2">
                    <input
                      type="text"
                      placeholder={`Hint #${idx + 1}`}
                      value={h.content}
                      onChange={(e) => {
                        const copy = [...editHints];
                        copy[idx].content = e.target.value;
                        setEditHints(copy);
                      }}
                      className="col-span-3 bg-[#080D1A] border border-[#1E293B] rounded-lg px-3 py-2 text-white outline-none"
                    />
                    <input
                      type="number"
                      placeholder="Penalty"
                      value={h.penalty}
                      onChange={(e) => {
                        const copy = [...editHints];
                        copy[idx].penalty = Number(e.target.value);
                        setEditHints(copy);
                      }}
                      className="bg-[#080D1A] border border-[#1E293B] rounded-lg px-3 py-2 text-white outline-none text-center"
                    />
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={updatingChallenge}
                  className="w-full py-3 rounded-xl bg-[#00F0FF] text-black font-extrabold hover:bg-[#00F0FF]/90 text-xs shadow-[0_0_15px_rgba(0,240,255,0.3)] disabled:opacity-50"
                >
                  {updatingChallenge ? 'Saving Updates...' : 'Apply Target Updates'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: COMPETITION CREATE / EDIT */}
      {showCompModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-xl bg-[#0A0F1D] border border-[#1E293B] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#00F0FF]" />
                {editingCompId ? 'Edit Competition' : 'Schedule New Competition'}
              </h3>
              <button onClick={() => setShowCompModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveCompetition} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">Competition Title</label>
                  <input
                    type="text"
                    value={compTitle}
                    onChange={(e) => {
                      setCompTitle(e.target.value);
                      if (!editingCompId) {
                        setCompSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''));
                      }
                    }}
                    placeholder="e.g. CyberNove Qualifier 2026"
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-[#00F0FF]"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">URL Slug</label>
                  <input
                    type="text"
                    value={compSlug}
                    onChange={(e) => setCompSlug(e.target.value)}
                    placeholder="e.g. cybernove-qualifier-2026"
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">Start Time (Asia/Kolkata IST)</label>
                  <input
                    type="datetime-local"
                    value={compStartTime}
                    onChange={(e) => setCompStartTime(e.target.value)}
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3 py-2 text-white outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold">End Time (Asia/Kolkata IST)</label>
                  <input
                    type="datetime-local"
                    value={compEndTime}
                    onChange={(e) => setCompEndTime(e.target.value)}
                    className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3 py-2 text-white outline-none"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 font-bold">Description</label>
                <textarea
                  rows={3}
                  value={compDesc}
                  onChange={(e) => setCompDesc(e.target.value)}
                  placeholder="Brief description of the event..."
                  className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl p-3 text-white outline-none focus:border-[#00F0FF]"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 font-bold">Competition Rules (Optional)</label>
                <textarea
                  rows={2}
                  value={compRules}
                  onChange={(e) => setCompRules(e.target.value)}
                  placeholder="Rules regarding flag sharing, denial of service, team limits..."
                  className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl p-3 text-white outline-none"
                />
              </div>

              <div className="space-y-2 pt-2">
                <label className="flex items-center gap-3 p-3 rounded-xl bg-[#080D1A] border border-[#1E293B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={compIsPractice}
                    onChange={(e) => setCompIsPractice(e.target.checked)}
                    className="w-4 h-4 accent-[#00FF88]"
                  />
                  <div>
                    <div className="text-white font-bold">Continuous Practice Arena</div>
                    <div className="text-[11px] text-slate-400">Keep challenge submissions open for training even after end time.</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl bg-[#080D1A] border border-[#1E293B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={compIsPublished}
                    onChange={(e) => setCompIsPublished(e.target.checked)}
                    className="w-4 h-4 accent-[#00F0FF]"
                  />
                  <div>
                    <div className="text-white font-bold">Published &amp; Visible</div>
                    <div className="text-[11px] text-slate-400">Visible on player competitions page while active.</div>
                  </div>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#080D1A] border border-[#1E293B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={compLeaderboardVisible}
                      onChange={(e) => setCompLeaderboardVisible(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#00FF88]"
                    />
                    <span className="text-white font-bold text-[11px]">Show LB</span>
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#080D1A] border border-[#1E293B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={compShowParticipantNames}
                      onChange={(e) => setCompShowParticipantNames(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#00F0FF]"
                    />
                    <span className="text-white font-bold text-[11px]">Show Names</span>
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#080D1A] border border-[#1E293B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={compLiveLeaderboardEnabled}
                      onChange={(e) => setCompLiveLeaderboardEnabled(e.target.checked)}
                      className="w-3.5 h-3.5 accent-amber-400"
                    />
                    <span className="text-white font-bold text-[11px]">Live Updates</span>
                  </label>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingComp}
                  className="w-full py-3 rounded-xl bg-[#00F0FF] text-black font-extrabold hover:bg-[#00F0FF]/90 text-xs shadow-[0_0_15px_rgba(0,240,255,0.3)] disabled:opacity-50"
                >
                  {savingComp ? 'Saving Competition...' : editingCompId ? 'Update Competition' : 'Create & Schedule Competition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: OPERATIVE PASSWORD RESET */}
      {resetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#0A0F1D] border border-[#1E293B] rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Key className="w-4 h-4 text-amber-400" /> Reset Operative Password
              </h3>
              <button onClick={() => setResetUser(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <p className="text-xs text-slate-400">
              Set a new cryptographic password for operative <strong className="text-white">{resetUser.username}</strong> ({resetUser.email}).
            </p>

            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-slate-300 font-bold">New Password</label>
                <input
                  type="password"
                  value={newOperativePassword}
                  onChange={(e) => setNewOperativePassword(e.target.value)}
                  placeholder="Min 6 characters..."
                  className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-amber-400"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetUser(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resettingPassword}
                  className="flex-1 py-2.5 rounded-xl bg-amber-400 text-black font-extrabold hover:bg-amber-300 text-xs disabled:opacity-50"
                >
                  {resettingPassword ? 'Updating...' : 'Set Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL 5: HISTORICAL EVENT RECORDS (ADMIN ONLY) */}
      {(loadingHistory || historyData) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-5xl bg-[#0A0F1D] border border-[#1E293B] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-[#00FF88]" />
                  {historyData ? `Historical Records — ${historyData.competition.title}` : 'Loading Records...'}
                </h3>
                {historyData && (
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Status: <strong className="text-white">{historyData.competition.effectiveStatus}</strong> • Registered: <strong className="text-[#00FF88]">{historyData.participants.length}</strong> • Submissions: <strong className="text-[#00F0FF]">{historyData.submissions.length}</strong> • Preserved strictly for admins.
                  </p>
                )}
              </div>
              <button onClick={() => setHistoryData(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            {loadingHistory ? (
              <div className="py-12 text-center text-slate-400 text-xs animate-pulse">
                Loading historical event records...
              </div>
            ) : historyData && (
              <>
                <div className="flex gap-3 border-b border-[#1E293B] text-xs">
                  <button
                    onClick={() => setHistoryTab('PARTICIPANTS')}
                    className={`pb-2.5 font-bold border-b-2 ${historyTab === 'PARTICIPANTS' ? 'border-[#00FF88] text-[#00FF88]' : 'border-transparent text-slate-400'}`}
                  >
                    Participants &amp; Results ({historyData.participants.length})
                  </button>
                  <button
                    onClick={() => setHistoryTab('SUBMISSIONS')}
                    className={`pb-2.5 font-bold border-b-2 ${historyTab === 'SUBMISSIONS' ? 'border-[#00F0FF] text-[#00F0FF]' : 'border-transparent text-slate-400'}`}
                  >
                    All Submissions ({historyData.submissions.length})
                  </button>
                </div>

                {historyTab === 'PARTICIPANTS' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[700px]">
                      <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                        <tr>
                          <th className="py-2.5 px-3">Rank</th>
                          <th className="py-2.5 px-3">Participant Name</th>
                          <th className="py-2.5 px-3">Username</th>
                          <th className="py-2.5 px-3">Email</th>
                          <th className="py-2.5 px-3 text-center">Account</th>
                          <th className="py-2.5 px-3 text-center">Solves</th>
                          <th className="py-2.5 px-3 text-right">Score</th>
                          <th className="py-2.5 px-3 text-right">Last Solve (IST)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E293B]">
                        {historyData.participants.map((p: any) => (
                          <tr key={p.userId} className="hover:bg-[#0D1527]">
                            <td className="py-2.5 px-3 font-bold text-slate-300">#{p.rank}</td>
                            <td className="py-2.5 px-3 font-bold text-white">{p.fullName}</td>
                            <td className="py-2.5 px-3 text-[#00F0FF]">{p.username}</td>
                            <td className="py-2.5 px-3 text-slate-400">{p.email || '—'}</td>
                            <td className="py-2.5 px-3 text-center">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                p.isActive !== false
                                  ? 'bg-[#00FF88]/15 text-[#00FF88] border-[#00FF88]/40'
                                  : 'bg-red-950/70 text-red-300 border-red-800'
                              }`}>
                                {p.isActive !== false ? 'ACTIVE' : 'SUSPENDED'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center text-slate-200 font-bold">{p.solvesCount}</td>
                            <td className="py-2.5 px-3 text-right text-[#00FF88] font-extrabold">{p.totalPoints} PTS</td>
                            <td className="py-2.5 px-3 text-right text-slate-400 text-[11px]">{p.lastSolveTimeIST || '—'}</td>
                          </tr>
                        ))}
                        {historyData.participants.length === 0 && (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-slate-500">No participants registered for this event.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[700px]">
                      <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                        <tr>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3">Participant</th>
                          <th className="py-2.5 px-3">Challenge</th>
                          <th className="py-2.5 px-3">Flag Mask</th>
                          <th className="py-2.5 px-3 text-right">Points</th>
                          <th className="py-2.5 px-3 text-right">Submitted (IST)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E293B]">
                        {historyData.submissions.map((s: any) => (
                          <tr key={s.id} className="hover:bg-[#0D1527]">
                            <td className="py-2.5 px-3">
                              {s.isCorrect ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#00FF88]/15 text-[#00FF88] border border-[#00FF88]/40">
                                  ACCEPTED
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950/70 text-red-300 border border-red-800">
                                  REJECTED
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-white font-bold">{s.fullName} <span className="text-[#00F0FF] font-normal">({s.username})</span></td>
                            <td className="py-2.5 px-3 text-slate-300">{s.challengeTitle}</td>
                            <td className="py-2.5 px-3 font-mono text-slate-400 text-[11px]">{s.submittedFlag}</td>
                            <td className="py-2.5 px-3 text-right text-[#00FF88] font-bold">{s.pointsAwarded}</td>
                            <td className="py-2.5 px-3 text-right text-slate-400 text-[11px]">{s.submittedAtIST}</td>
                          </tr>
                        ))}
                        {historyData.submissions.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-500">No submissions recorded for this event.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
