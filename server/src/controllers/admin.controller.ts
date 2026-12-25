import { Request, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import prisma from '../prisma';
import { hashFlag } from '../services/flag.service';
import {
  buildCompetitionLeaderboard,
  computeEffectiveStatus,
  formatIST,
  getOrCreatePlatformSettings,
  isCompetitionEnded,
  parseISTDate,
  syncCompetitionStatuses,
  syncSingleCompetitionStatus
} from '../services/competition.service';

// Multer Storage for Challenge Attachments
const uploadDir = path.join(__dirname, '..', '..', 'public', 'attachments');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const sanitized = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueName = `${Date.now()}-${sanitized}`;
    cb(null, uniqueName);
  }
});

export const uploadAttachmentMiddleware = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB max file size
}).single('file');

export async function uploadAttachment(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ success: false, message: 'No challenge file received.' });
    return;
  }

  const fileUrl = `/api/attachments/${req.file.filename}`;
  res.status(200).json({
    success: true,
    message: 'File deployed to secure attachment vault.',
    attachmentUrl: fileUrl,
    attachmentName: req.file.originalname,
    size: req.file.size
  });
}

// Schemas
const createChallengeSchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().min(10),
  category: z.string().min(2),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD', 'INSANE']),
  points: z.number().int().min(10).max(5000),
  flag: z.string().min(4),
  author: z.string().optional(),
  attachmentUrl: z.string().nullable().optional(),
  attachmentName: z.string().nullable().optional(),
  competitionId: z.string().nullable().optional(),
  hints: z.array(z.object({
    content: z.string(),
    penalty: z.number().int().min(0)
  })).optional()
});

const updateChallengeSchema = z.object({
  title: z.string().min(3).max(100).optional(),
  description: z.string().min(10).optional(),
  category: z.string().min(2).optional(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD', 'INSANE']).optional(),
  points: z.number().int().min(10).max(5000).optional(),
  flag: z.string().min(4).optional(),
  author: z.string().optional(),
  attachmentUrl: z.string().nullable().optional(),
  attachmentName: z.string().nullable().optional(),
  competitionId: z.string().nullable().optional(),
  isPublished: z.boolean().optional(),
  hints: z.array(z.object({
    content: z.string(),
    penalty: z.number().int().min(0)
  })).optional()
});

const competitionSchema = z.object({
  title: z.string().min(3),
  slug: z.string().min(3),
  description: z.string(),
  rules: z.string().nullable().optional(),
  startTime: z.string(),
  endTime: z.string(),
  isPractice: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  leaderboardVisible: z.boolean().optional(),
  showParticipantNames: z.boolean().optional(),
  liveLeaderboardEnabled: z.boolean().optional(),
  bannerUrl: z.string().optional()
});

// Admin Overview
export async function getAdminOverview(req: Request, res: Response): Promise<void> {
  try {
    await syncCompetitionStatuses();
    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalChallenges,
      totalSolves,
      totalSubmissions,
      recentSubmissions,
      allCompetitions
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({ where: { isActive: false } }),
      prisma.challenge.count(),
      prisma.solve.count(),
      prisma.submission.count(),
      prisma.submission.findMany({
        take: 8,
        orderBy: { submittedAt: 'desc' },
        include: {
          user: { select: { username: true, avatar: true } },
          challenge: { select: { title: true, category: true } }
        }
      }),
      prisma.competition.findMany({
        select: { id: true, status: true, isArchived: true, isPractice: true, startTime: true, endTime: true }
      })
    ]);

    const activeCompetitions = allCompetitions.filter(c => computeEffectiveStatus(c) === 'ACTIVE').length;
    const endedCompetitions = allCompetitions.filter(c => computeEffectiveStatus(c) === 'ENDED').length;

    const correctSubmissions = await prisma.submission.count({ where: { isCorrect: true } });
    const successRate = totalSubmissions > 0
      ? Math.round((correctSubmissions / totalSubmissions) * 100)
      : 0;

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        totalChallenges,
        totalSolves,
        totalSubmissions,
        successRate,
        activeCompetitions,
        endedCompetitions,
        recentSubmissions
      }
    });
  } catch (error: any) {
    console.error('getAdminOverview error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve overview statistics.' });
  }
}

// Challenges Management
export async function getAdminChallenges(req: Request, res: Response): Promise<void> {
  try {
    const challenges = await prisma.challenge.findMany({
      include: {
        hints: true,
        competition: { select: { id: true, title: true } },
        _count: {
          select: { solves: true, submissions: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json({
      success: true,
      challenges: challenges.map(ch => ({
        id: ch.id,
        slug: ch.slug,
        title: ch.title,
        description: ch.description,
        category: ch.category,
        difficulty: ch.difficulty,
        points: ch.points,
        author: ch.author,
        isPublished: ch.isPublished,
        attachmentUrl: ch.attachmentUrl,
        attachmentName: ch.attachmentName,
        competition: ch.competition?.title || 'Global Practice',
        competitionId: ch.competitionId,
        solvesCount: ch._count.solves,
        submissionsCount: ch._count.submissions,
        hints: ch.hints,
        createdAt: ch.createdAt
      }))
    });
  } catch (error: any) {
    console.error('getAdminChallenges error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve challenges.' });
  }
}

export async function createChallenge(req: Request, res: Response): Promise<void> {
  try {
    const parse = createChallengeSchema.safeParse(req.body);
    if (!parse.success) {
      res.status(400).json({ success: false, message: parse.error.errors[0].message });
      return;
    }

    const {
      title,
      description,
      category,
      difficulty,
      points,
      flag,
      author,
      attachmentUrl,
      attachmentName,
      competitionId,
      hints
    } = parse.data;

    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') + '-' + Date.now().toString().slice(-4);
    const flagHash = hashFlag(flag.trim());

    const challenge = await prisma.challenge.create({
      data: {
        title,
        slug,
        description,
        category,
        difficulty,
        points,
        initialPoints: points,
        minPoints: Math.max(50, Math.floor(points * 0.3)),
        flagHash,
        author: author || 'CyberNove Team',
        attachmentUrl: attachmentUrl || null,
        attachmentName: attachmentName || null,
        competitionId: competitionId || null,
        hints: hints && hints.length > 0
          ? {
              create: hints.map((h, idx) => ({
                content: h.content,
                penalty: h.penalty,
                order: idx + 1
              }))
            }
          : undefined
      },
      include: { hints: true }
    });

    res.status(201).json({
      success: true,
      message: 'Challenge created and deployed successfully.',
      challenge
    });
  } catch (error: any) {
    console.error('createChallenge error:', error);
    res.status(500).json({ success: false, message: 'Failed to create challenge.' });
  }
}

export async function updateChallenge(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const parse = updateChallengeSchema.safeParse(req.body);
    if (!parse.success) {
      res.status(400).json({ success: false, message: parse.error.errors[0].message });
      return;
    }

    const { flag, hints, points, ...rest } = parse.data;
    const updateData: any = { ...rest };

    if (flag && flag.trim()) {
      updateData.flagHash = hashFlag(flag.trim());
    }

    if (points !== undefined) {
      updateData.points = points;
      updateData.initialPoints = points;
      updateData.minPoints = Math.max(50, Math.floor(points * 0.3));
    }

    // Update challenge properties
    const challenge = await prisma.challenge.update({
      where: { id },
      data: updateData
    });

    // If hints array is supplied, replace existing hints
    if (hints !== undefined) {
      await prisma.hint.deleteMany({ where: { challengeId: id } });
      if (hints.length > 0) {
        await prisma.hint.createMany({
          data: hints.map((h, idx) => ({
            challengeId: id,
            content: h.content,
            penalty: h.penalty,
            order: idx + 1
          }))
        });
      }
    }

    const updatedWithHints = await prisma.challenge.findUnique({
      where: { id },
      include: { hints: true }
    });

    res.status(200).json({
      success: true,
      message: 'Challenge updated successfully.',
      challenge: updatedWithHints
    });
  } catch (error: any) {
    console.error('updateChallenge error:', error);
    res.status(500).json({ success: false, message: 'Failed to update challenge.' });
  }
}

export async function togglePublishChallenge(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { isPublished } = req.body;

    const challenge = await prisma.challenge.update({
      where: { id },
      data: { isPublished: Boolean(isPublished) }
    });

    res.status(200).json({
      success: true,
      message: `Challenge ${challenge.isPublished ? 'published to arena' : 'hidden from operatives'}.`,
      isPublished: challenge.isPublished
    });
  } catch (error: any) {
    console.error('togglePublishChallenge error:', error);
    res.status(500).json({ success: false, message: 'Failed to toggle challenge state.' });
  }
}

export async function deleteChallenge(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await prisma.challenge.delete({ where: { id } });
    res.status(200).json({ success: true, message: 'Challenge eliminated from database.' });
  } catch (error: any) {
    console.error('deleteChallenge error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete challenge.' });
  }
}

// Submissions Feed
export async function getAdminSubmissions(req: Request, res: Response): Promise<void> {
  try {
    const { limit = '100' } = req.query;
    const take = Math.min(200, parseInt(limit as string, 10) || 100);

    const submissions = await prisma.submission.findMany({
      take,
      orderBy: { submittedAt: 'desc' },
      include: {
        user: { select: { username: true, email: true, avatar: true } },
        challenge: { select: { title: true, category: true, difficulty: true } },
        competition: { select: { title: true } }
      }
    });

    res.status(200).json({ success: true, count: submissions.length, submissions });
  } catch (error: any) {
    console.error('getAdminSubmissions error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve submission log.' });
  }
}

// User Accounts Management
export async function getAdminUsers(req: Request, res: Response): Promise<void> {
  try {
    const users = await prisma.user.findMany({
      include: {
        team: true,
        solves: { select: { pointsAwarded: true } },
        _count: {
          select: { solves: true, submissions: true, registrations: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json({
      success: true,
      users: users.map(u => ({
        id: u.id,
        username: u.username,
        fullName: u.fullName || u.username,
        email: u.email,
        role: u.role,
        avatar: u.avatar,
        bio: u.bio,
        isVerified: u.isVerified,
        isActive: u.isActive,
        team: u.team?.name || null,
        totalPoints: u.solves.reduce((sum, s) => sum + s.pointsAwarded, 0),
        solvesCount: u._count.solves,
        submissionsCount: u._count.submissions,
        registrationsCount: u._count.registrations,
        createdAt: u.createdAt
      }))
    });
  } catch (error: any) {
    console.error('getAdminUsers error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve users.' });
  }
}

export async function updateUserStatus(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      res.status(400).json({ success: false, message: 'isActive boolean value is required.' });
      return;
    }

    if (req.user?.id === id && !isActive) {
      res.status(400).json({ success: false, message: 'Cannot suspend your own active admin account.' });
      return;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: { id: true, username: true, fullName: true, isActive: true }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user?.id,
        action: isActive ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
        details: `Admin set account ${updated.username} isActive=${isActive}`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: `Account "${updated.username}" has been ${isActive ? 'activated' : 'suspended'}.`,
      user: updated
    });
  } catch (error: any) {
    console.error('updateUserStatus error:', error);
    res.status(500).json({ success: false, message: 'Failed to update account status.' });
  }
}

export async function updateUserRole(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['PLAYER', 'ADMIN'].includes(role)) {
      res.status(400).json({ success: false, message: 'Invalid role specified.' });
      return;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, username: true, role: true }
    });

    res.status(200).json({ success: true, message: `User role changed to ${role}.`, user: updated });
  } catch (error: any) {
    console.error('updateUserRole error:', error);
    res.status(500).json({ success: false, message: 'Failed to update user role.' });
  }
}

export async function deleteUser(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (req.user?.id === id) {
      res.status(400).json({ success: false, message: 'Cannot terminate your currently active session account.' });
      return;
    }

    await prisma.user.delete({ where: { id } });
    res.status(200).json({ success: true, message: 'Operative profile permanently removed.' });
  } catch (error: any) {
    console.error('deleteUser error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete user.' });
  }
}

export async function resetUserPassword(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id },
      data: { passwordHash }
    });

    res.status(200).json({ success: true, message: 'User password reset successfully.' });
  } catch (error: any) {
    console.error('resetUserPassword error:', error);
    res.status(500).json({ success: false, message: 'Failed to reset user password.' });
  }
}

// Competitions Management
export async function getAdminCompetitions(req: Request, res: Response): Promise<void> {
  try {
    await syncCompetitionStatuses();
    const comps = await prisma.competition.findMany({
      include: {
        _count: {
          select: { challenges: true, solves: true, submissions: true, registrations: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const formatted = comps.map(c => {
      const effectiveStatus = computeEffectiveStatus(c);
      return {
        ...c,
        effectiveStatus,
        isEnded: isCompetitionEnded(c),
        registeredCount: c._count.registrations,
        startTimeIST: formatIST(c.startTime),
        endTimeIST: formatIST(c.endTime),
        endedAtIST: formatIST(c.endedAt)
      };
    });

    res.status(200).json({ success: true, timezone: 'Asia/Kolkata', competitions: formatted });
  } catch (error: any) {
    console.error('getAdminCompetitions error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve competitions.' });
  }
}

export async function createCompetition(req: Request, res: Response): Promise<void> {
  try {
    const parse = competitionSchema.safeParse(req.body);
    if (!parse.success) {
      res.status(400).json({ success: false, message: parse.error.errors[0].message });
      return;
    }

    const startDate = parseISTDate(parse.data.startTime);
    const endDate = parseISTDate(parse.data.endTime);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      res.status(400).json({ success: false, message: 'Invalid start or end date/time.' });
      return;
    }
    if (endDate <= startDate) {
      res.status(400).json({ success: false, message: 'End time must be after start time.' });
      return;
    }

    const now = new Date();
    const initialStatus = parse.data.isPractice
      ? (now < startDate ? 'UPCOMING' : 'ACTIVE')
      : now >= endDate
        ? 'ENDED'
        : now >= startDate
          ? 'ACTIVE'
          : 'UPCOMING';

    const comp = await prisma.competition.create({
      data: {
        title: parse.data.title,
        slug: parse.data.slug,
        description: parse.data.description,
        rules: parse.data.rules ?? null,
        bannerUrl: parse.data.bannerUrl,
        startTime: startDate,
        endTime: endDate,
        status: initialStatus,
        endedAt: initialStatus === 'ENDED' ? now : null,
        isPractice: parse.data.isPractice ?? false,
        isPublished: parse.data.isPublished ?? true,
        leaderboardVisible: parse.data.leaderboardVisible ?? true,
        showParticipantNames: parse.data.showParticipantNames ?? true,
        liveLeaderboardEnabled: parse.data.liveLeaderboardEnabled ?? true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Competition initialized.',
      competition: {
        ...comp,
        effectiveStatus: computeEffectiveStatus(comp),
        startTimeIST: formatIST(comp.startTime),
        endTimeIST: formatIST(comp.endTime)
      }
    });
  } catch (error: any) {
    console.error('createCompetition error:', error);
    if (error.code === 'P2002') {
      res.status(409).json({ success: false, message: 'A competition with this slug already exists.' });
      return;
    }
    res.status(500).json({ success: false, message: 'Failed to create competition.' });
  }
}

export async function updateCompetition(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const {
      title,
      slug,
      description,
      rules,
      bannerUrl,
      startTime,
      endTime,
      isPractice,
      isPublished,
      leaderboardVisible,
      showParticipantNames,
      liveLeaderboardEnabled
    } = req.body;

    const existing = await prisma.competition.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Competition not found.' });
      return;
    }

    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (slug !== undefined) updateData.slug = slug;
    if (description !== undefined) updateData.description = description;
    if (rules !== undefined) updateData.rules = rules;
    if (bannerUrl !== undefined) updateData.bannerUrl = bannerUrl;
    if (startTime !== undefined) updateData.startTime = parseISTDate(startTime);
    if (endTime !== undefined) updateData.endTime = parseISTDate(endTime);
    if (isPractice !== undefined) updateData.isPractice = Boolean(isPractice);
    if (isPublished !== undefined) updateData.isPublished = Boolean(isPublished);
    if (leaderboardVisible !== undefined) updateData.leaderboardVisible = Boolean(leaderboardVisible);
    if (showParticipantNames !== undefined) updateData.showParticipantNames = Boolean(showParticipantNames);
    if (liveLeaderboardEnabled !== undefined) updateData.liveLeaderboardEnabled = Boolean(liveLeaderboardEnabled);

    const nextStart = updateData.startTime || existing.startTime;
    const nextEnd = updateData.endTime || existing.endTime;
    if (nextEnd <= nextStart) {
      res.status(400).json({ success: false, message: 'End time must be after start time.' });
      return;
    }

    // Re-evaluate status if admin extended endTime on a previously auto-ended non-archived event
    if (!existing.isArchived && (endTime !== undefined || startTime !== undefined || isPractice !== undefined)) {
      const now = new Date();
      const nextPractice = updateData.isPractice ?? existing.isPractice;
      if (nextPractice) {
        updateData.status = now < nextStart ? 'UPCOMING' : 'ACTIVE';
        updateData.endedAt = null;
      } else if (now >= nextEnd) {
        updateData.status = 'ENDED';
        updateData.endedAt = existing.endedAt || now;
      } else if (now >= nextStart) {
        updateData.status = 'ACTIVE';
        updateData.endedAt = null;
      } else {
        updateData.status = 'UPCOMING';
        updateData.endedAt = null;
      }
    }

    const comp = await prisma.competition.update({
      where: { id },
      data: updateData
    });

    res.status(200).json({
      success: true,
      message: 'Competition updated successfully.',
      competition: {
        ...comp,
        effectiveStatus: computeEffectiveStatus(comp),
        startTimeIST: formatIST(comp.startTime),
        endTimeIST: formatIST(comp.endTime)
      }
    });
  } catch (error: any) {
    console.error('updateCompetition error:', error);
    res.status(500).json({ success: false, message: 'Failed to update competition.' });
  }
}

export async function startCompetition(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const existing = await prisma.competition.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Competition not found.' });
      return;
    }

    const now = new Date();
    const updateData: any = {
      status: 'ACTIVE',
      isArchived: false,
      endedAt: null
    };
    if (existing.startTime > now) {
      updateData.startTime = now;
    }
    if (existing.endTime <= now && !existing.isPractice) {
      updateData.endTime = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    }

    const updated = await prisma.competition.update({
      where: { id },
      data: updateData
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user?.id,
        action: 'EVENT_STARTED',
        details: `Admin manually started competition "${updated.title}"`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: `Event "${updated.title}" is now ACTIVE.`,
      competition: { ...updated, effectiveStatus: computeEffectiveStatus(updated) }
    });
  } catch (error: any) {
    console.error('startCompetition error:', error);
    res.status(500).json({ success: false, message: 'Failed to start competition.' });
  }
}

export async function endCompetition(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const existing = await prisma.competition.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Competition not found.' });
      return;
    }

    const now = new Date();
    // Preserve ALL users, registrations, solves, and submissions — only mark status ENDED
    const updated = await prisma.competition.update({
      where: { id },
      data: {
        status: 'ENDED',
        endedAt: now
      }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user?.id,
        action: 'EVENT_ENDED',
        details: `Admin manually ended competition "${updated.title}". All historical records preserved.`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: `Event "${updated.title}" marked as ENDED. Participant names removed from public leaderboard; historical records preserved for admins.`,
      competition: { ...updated, effectiveStatus: 'ENDED', isEnded: true }
    });
  } catch (error: any) {
    console.error('endCompetition error:', error);
    res.status(500).json({ success: false, message: 'Failed to end competition.' });
  }
}

export async function archiveCompetition(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const updated = await prisma.competition.update({
      where: { id },
      data: {
        isArchived: true,
        status: 'ARCHIVED',
        endedAt: new Date()
      }
    });

    res.status(200).json({
      success: true,
      message: `Event "${updated.title}" archived. Historical data remains preserved for admins.`,
      competition: { ...updated, effectiveStatus: 'ARCHIVED' }
    });
  } catch (error: any) {
    console.error('archiveCompetition error:', error);
    res.status(500).json({ success: false, message: 'Failed to archive competition.' });
  }
}

export async function restoreCompetition(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const existing = await prisma.competition.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Competition not found.' });
      return;
    }

    const now = new Date();
    const restoredStatus = existing.isPractice
      ? (now < existing.startTime ? 'UPCOMING' : 'ACTIVE')
      : now >= existing.endTime
        ? 'ENDED'
        : now >= existing.startTime
          ? 'ACTIVE'
          : 'UPCOMING';

    const updated = await prisma.competition.update({
      where: { id },
      data: {
        isArchived: false,
        status: restoredStatus
      }
    });

    res.status(200).json({
      success: true,
      message: `Event "${updated.title}" restored with status ${restoredStatus}.`,
      competition: { ...updated, effectiveStatus: computeEffectiveStatus(updated) }
    });
  } catch (error: any) {
    console.error('restoreCompetition error:', error);
    res.status(500).json({ success: false, message: 'Failed to restore competition.' });
  }
}

export async function updateCompetitionLeaderboardSettings(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { leaderboardVisible, showParticipantNames, liveLeaderboardEnabled } = req.body;

    const updateData: any = {};
    if (leaderboardVisible !== undefined) updateData.leaderboardVisible = Boolean(leaderboardVisible);
    if (showParticipantNames !== undefined) updateData.showParticipantNames = Boolean(showParticipantNames);
    if (liveLeaderboardEnabled !== undefined) updateData.liveLeaderboardEnabled = Boolean(liveLeaderboardEnabled);

    const updated = await prisma.competition.update({
      where: { id },
      data: updateData
    });

    res.status(200).json({
      success: true,
      message: `Leaderboard settings updated for "${updated.title}".`,
      competition: updated
    });
  } catch (error: any) {
    console.error('updateCompetitionLeaderboardSettings error:', error);
    res.status(500).json({ success: false, message: 'Failed to update event leaderboard settings.' });
  }
}

export async function resetCompetitionLeaderboard(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const comp = await prisma.competition.findUnique({ where: { id } });
    if (!comp) {
      res.status(404).json({ success: false, message: 'Competition not found.' });
      return;
    }

    const deletedSolves = await prisma.solve.deleteMany({ where: { competitionId: id } });

    await prisma.auditLog.create({
      data: {
        userId: req.user?.id,
        action: 'LEADERBOARD_RESET',
        details: `Admin reset leaderboard for "${comp.title}" (${deletedSolves.count} solve records cleared; registrations preserved at 0 pts).`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: `Leaderboard reset for "${comp.title}". Registered participants remain with 0 points.`,
      clearedSolves: deletedSolves.count
    });
  } catch (error: any) {
    console.error('resetCompetitionLeaderboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to reset competition leaderboard.' });
  }
}

export async function getCompetitionHistoricalRecords(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    let comp = await prisma.competition.findUnique({
      where: { id },
      include: {
        _count: {
          select: { challenges: true, solves: true, submissions: true, registrations: true }
        }
      }
    });

    if (!comp) {
      res.status(404).json({ success: false, message: 'Competition not found.' });
      return;
    }

    comp = await syncSingleCompetitionStatus(comp);

    // Admin always retains FULL access to every participant, rank, score, solve, and submission
    const [participants, submissions] = await Promise.all([
      buildCompetitionLeaderboard(comp.id, {
        showParticipantNames: true,
        includeAdminFields: true
      }),
      prisma.submission.findMany({
        where: { competitionId: comp.id },
        orderBy: { submittedAt: 'desc' },
        include: {
          user: { select: { id: true, username: true, fullName: true, email: true, isActive: true } },
          challenge: { select: { id: true, title: true, category: true, difficulty: true } }
        }
      })
    ]);

    res.status(200).json({
      success: true,
      competition: {
        id: comp.id,
        title: comp.title,
        slug: comp.slug,
        status: comp.status,
        effectiveStatus: computeEffectiveStatus(comp),
        isEnded: isCompetitionEnded(comp),
        isArchived: comp.isArchived,
        startTime: comp.startTime,
        endTime: comp.endTime,
        startTimeIST: formatIST(comp.startTime),
        endTimeIST: formatIST(comp.endTime),
        endedAt: comp.endedAt,
        endedAtIST: formatIST(comp.endedAt),
        registeredCount: comp._count.registrations,
        challengesCount: comp._count.challenges,
        solvesCount: comp._count.solves,
        submissionsCount: comp._count.submissions
      },
      participants,
      submissions: submissions.map(s => ({
        id: s.id,
        userId: s.userId,
        username: s.user.username,
        fullName: s.user.fullName || s.user.username,
        email: s.user.email,
        userIsActive: s.user.isActive,
        challengeTitle: s.challenge.title,
        category: s.challenge.category,
        difficulty: s.challenge.difficulty,
        submittedFlag: s.submittedFlag,
        isCorrect: s.isCorrect,
        pointsAwarded: s.pointsAwarded,
        isFirstBlood: s.isFirstBlood,
        ipAddress: s.ipAddress,
        submittedAt: s.submittedAt,
        submittedAtIST: formatIST(s.submittedAt)
      }))
    });
  } catch (error: any) {
    console.error('getCompetitionHistoricalRecords error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve historical competition records.' });
  }
}

export async function deleteCompetition(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await prisma.competition.delete({ where: { id } });
    res.status(200).json({ success: true, message: 'Competition removed.' });
  } catch (error: any) {
    console.error('deleteCompetition error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete competition.' });
  }
}

// Announcements Management
export async function getAdminAnnouncements(req: Request, res: Response): Promise<void> {
  try {
    const announcements = await prisma.announcement.findMany({
      include: {
        competition: { select: { title: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json({ success: true, announcements });
  } catch (error: any) {
    console.error('getAdminAnnouncements error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve announcements.' });
  }
}

export async function createAnnouncement(req: Request, res: Response): Promise<void> {
  try {
    const { title, content, priority, competitionId } = req.body;
    if (!title || !content) {
      res.status(400).json({ success: false, message: 'Title and content are required.' });
      return;
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        priority: priority || 'INFO',
        competitionId: competitionId || null
      }
    });

    res.status(201).json({ success: true, message: 'Announcement broadcasted.', announcement });
  } catch (error: any) {
    console.error('createAnnouncement error:', error);
    res.status(500).json({ success: false, message: 'Failed to post announcement.' });
  }
}

export async function deleteAnnouncement(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await prisma.announcement.delete({ where: { id } });
    res.status(200).json({ success: true, message: 'Announcement deleted.' });
  } catch (error: any) {
    console.error('deleteAnnouncement error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete announcement.' });
  }
}

// Platform Settings
export async function getAdminSettings(req: Request, res: Response): Promise<void> {
  try {
    const settings = await getOrCreatePlatformSettings();
    res.status(200).json({ success: true, settings });
  } catch (error: any) {
    console.error('getAdminSettings error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve settings.' });
  }
}

export async function updateAdminSettings(req: Request, res: Response): Promise<void> {
  try {
    const {
      platformName,
      tagline,
      flagPrefix,
      flagFormat,
      registrationOpen,
      competitionMode,
      leaderboardVisible,
      showParticipantNames,
      liveLeaderboardEnabled
    } = req.body;

    const updated = await prisma.platformSetting.upsert({
      where: { id: 'default' },
      update: {
        ...(platformName !== undefined && { platformName }),
        ...(tagline !== undefined && { tagline }),
        ...(flagPrefix !== undefined && { flagPrefix }),
        ...(flagFormat !== undefined && { flagFormat }),
        ...(registrationOpen !== undefined && { registrationOpen: Boolean(registrationOpen) }),
        ...(competitionMode !== undefined && { competitionMode: Boolean(competitionMode) }),
        ...(leaderboardVisible !== undefined && { leaderboardVisible: Boolean(leaderboardVisible) }),
        ...(showParticipantNames !== undefined && { showParticipantNames: Boolean(showParticipantNames) }),
        ...(liveLeaderboardEnabled !== undefined && { liveLeaderboardEnabled: Boolean(liveLeaderboardEnabled) })
      },
      create: {
        id: 'default',
        platformName: platformName || 'CyberNove CTF',
        tagline: tagline || 'Think. Exploit. Capture. Conquer.',
        flagPrefix: flagPrefix || 'CNCTF',
        flagFormat: flagFormat || 'CNCTF{...}',
        registrationOpen: registrationOpen !== undefined ? Boolean(registrationOpen) : true,
        competitionMode: competitionMode !== undefined ? Boolean(competitionMode) : false,
        leaderboardVisible: leaderboardVisible !== undefined ? Boolean(leaderboardVisible) : true,
        showParticipantNames: showParticipantNames !== undefined ? Boolean(showParticipantNames) : true,
        liveLeaderboardEnabled: liveLeaderboardEnabled !== undefined ? Boolean(liveLeaderboardEnabled) : true
      }
    });

    res.status(200).json({ success: true, message: 'Platform settings updated successfully.', settings: updated });
  } catch (error: any) {
    console.error('updateAdminSettings error:', error);
    res.status(500).json({ success: false, message: 'Failed to update settings.' });
  }
}
