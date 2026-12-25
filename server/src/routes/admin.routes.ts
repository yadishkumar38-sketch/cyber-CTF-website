import { Router } from 'express';
import {
  getAdminOverview,
  getAdminChallenges,
  createChallenge,
  updateChallenge,
  togglePublishChallenge,
  deleteChallenge,
  uploadAttachmentMiddleware,
  uploadAttachment,
  getAdminSubmissions,
  getAdminUsers,
  updateUserRole,
  updateUserStatus,
  deleteUser,
  resetUserPassword,
  getAdminCompetitions,
  createCompetition,
  updateCompetition,
  startCompetition,
  endCompetition,
  archiveCompetition,
  restoreCompetition,
  updateCompetitionLeaderboardSettings,
  resetCompetitionLeaderboard,
  getCompetitionHistoricalRecords,
  deleteCompetition,
  getAdminAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  getAdminSettings,
  updateAdminSettings
} from '../controllers/admin.controller';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// Apply requireAdmin to all admin endpoints
router.use(requireAdmin);

// Overview
router.get('/overview', getAdminOverview);

// File Vault Upload
router.post('/upload', uploadAttachmentMiddleware, uploadAttachment);

// Challenge Management
router.get('/challenges', getAdminChallenges);
router.post('/challenges', createChallenge);
router.put('/challenges/:id', updateChallenge);
router.patch('/challenges/:id/publish', togglePublishChallenge);
router.delete('/challenges/:id', deleteChallenge);

// Submission Audit Feed
router.get('/submissions', getAdminSubmissions);

// Operatives Management
router.get('/users', getAdminUsers);
router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/status', updateUserStatus);
router.delete('/users/:id', deleteUser);
router.post('/users/:id/reset-password', resetUserPassword);

// Competitions Management
router.get('/competitions', getAdminCompetitions);
router.post('/competitions', createCompetition);
router.put('/competitions/:id', updateCompetition);
router.post('/competitions/:id/start', startCompetition);
router.post('/competitions/:id/end', endCompetition);
router.post('/competitions/:id/archive', archiveCompetition);
router.post('/competitions/:id/restore', restoreCompetition);
router.patch('/competitions/:id/leaderboard-settings', updateCompetitionLeaderboardSettings);
router.post('/competitions/:id/reset-leaderboard', resetCompetitionLeaderboard);
router.get('/competitions/:id/historical-records', getCompetitionHistoricalRecords);
router.delete('/competitions/:id', deleteCompetition);

// Broadcast Announcements
router.get('/announcements', getAdminAnnouncements);
router.post('/announcements', createAnnouncement);
router.delete('/announcements/:id', deleteAnnouncement);

// Platform Configuration
router.get('/settings', getAdminSettings);
router.put('/settings', updateAdminSettings);

export default router;
