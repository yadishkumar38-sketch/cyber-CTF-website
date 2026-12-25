import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../prisma';
import { isCompetitionEnded, syncSingleCompetitionStatus } from '../services/competition.service';

const JWT_SECRET = process.env.JWT_SECRET || 'cybernove_super_secret_jwt_key_2026';
const IS_PROD = process.env.NODE_ENV === 'production';

// Validation schemas
const registerSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain alphanumeric characters, underscores, and dashes'),
  fullName: z.string().min(1).max(80).optional(),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  avatar: z.string().optional(),
  competitionId: z.string().optional()
});

const loginSchema = z.object({
  emailOrUsername: z.string().min(1),
  password: z.string().min(1)
});

const profileUpdateSchema = z.object({
  bio: z.string().max(300).optional(),
  avatar: z.string().optional(),
});

function generateToken(user: { id: string; username: string; email: string; role: string }): string {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function setAuthCookie(res: Response, token: string) {
  res.cookie('token', token, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = registerSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ success: false, message: parseResult.error.errors[0].message });
      return;
    }

    const { username, fullName, email, password, avatar, competitionId } = parseResult.data;

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email.toLowerCase() },
          { username: username.toLowerCase() }
        ]
      }
    });

    if (existingUser) {
      const field = existingUser.email.toLowerCase() === email.toLowerCase() ? 'Email' : 'Username';
      res.status(409).json({ success: false, message: `${field} is already registered.` });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const userCount = await prisma.user.count();
    const settings = await prisma.platformSetting.findUnique({ where: { id: 'default' } });
    if (settings && !settings.registrationOpen && userCount > 0) {
      res.status(403).json({ success: false, message: 'Platform registration is currently closed by administration.' });
      return;
    }
    const role = userCount === 0 ? 'ADMIN' : 'PLAYER';

    const user = await prisma.user.create({
      data: {
        username,
        fullName: fullName?.trim() || username,
        email: email.toLowerCase(),
        passwordHash,
        role,
        avatar: avatar || '/avatars/cyber-1.svg',
        isVerified: true, // Set to true by default for frictionless dev/play
        isActive: true
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        role: true,
        avatar: true,
        bio: true,
        isVerified: true,
        isActive: true,
        createdAt: true
      }
    });

    // If registering directly for an event, immediately add them to that event's scoreboard (score = 0, solves = 0)
    if (competitionId) {
      const comp = await prisma.competition.findFirst({
        where: { OR: [{ id: competitionId }, { slug: competitionId }], isPublished: true }
      });
      if (comp && !isCompetitionEnded(await syncSingleCompetitionStatus(comp))) {
        await prisma.competitionRegistration.upsert({
          where: { competitionId_userId: { competitionId: comp.id, userId: user.id } },
          update: {},
          create: { competitionId: comp.id, userId: user.id }
        });
      }
    }

    const token = generateToken(user);
    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Account created successfully. Welcome to CyberNove CTF!',
      user,
      token
    });
  } catch (error: any) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Internal server error during registration.' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ success: false, message: 'Invalid input. Please provide credentials.' });
      return;
    }

    const { emailOrUsername, password } = parseResult.data;

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: emailOrUsername.toLowerCase() },
          { username: emailOrUsername }
        ]
      }
    });

    if (!user) {
      res.status(401).json({ success: false, message: 'Invalid username/email or password.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ success: false, message: 'Your account has been suspended by an administrator.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ success: false, message: 'Invalid username/email or password.' });
      return;
    }

    const token = generateToken(user);
    setAuthCookie(res, token);

    // Record login audit
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'USER_LOGIN',
        details: `Successful login from ${req.ip || 'unknown IP'}`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: 'Authentication successful.',
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName || user.username,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        bio: user.bio,
        isVerified: user.isVerified,
        isActive: user.isActive,
        createdAt: user.createdAt
      },
      token
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Internal server error during login.' });
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  res.clearCookie('token', {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'lax'
  });
  res.status(200).json({ success: true, message: 'Logged out successfully.' });
}

export async function getMe(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated.' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        team: true,
        solves: {
          select: {
            id: true,
            challengeId: true,
            pointsAwarded: true,
            isFirstBlood: true,
            solvedAt: true
          }
        },
        unlockedHints: {
          select: {
            hintId: true,
            penaltyDeducted: true
          }
        },
        userAchievements: {
          include: {
            achievement: true
          }
        }
      }
    });

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    const totalPoints = user.solves.reduce((sum, s) => sum + s.pointsAwarded, 0);
    const solvedChallengeIds = user.solves.map(s => s.challengeId);

    // Compute rank
    const allUsers = await prisma.user.findMany({
      include: {
        solves: true
      }
    });

    const userRankings = allUsers.map(u => ({
      id: u.id,
      points: u.solves.reduce((s, c) => s + c.pointsAwarded, 0),
      lastSolve: u.solves.length > 0 ? Math.max(...u.solves.map(s => s.solvedAt.getTime())) : 0
    })).sort((a, b) => b.points - a.points || a.lastSolve - b.lastSolve);

    const rank = userRankings.findIndex(r => r.id === user.id) + 1;

    res.status(200).json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName || user.username,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        bio: user.bio,
        isVerified: user.isVerified,
        isActive: user.isActive,
        createdAt: user.createdAt,
        team: user.team,
        totalPoints,
        rank: rank || 1,
        solvesCount: user.solves.length,
        solvedChallengeIds,
        unlockedHintIds: user.unlockedHints.map(h => h.hintId),
        achievements: user.userAchievements.map(ua => ua.achievement)
      }
    });
  } catch (error: any) {
    console.error('getMe error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve profile.' });
  }
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized.' });
      return;
    }

    const parseResult = profileUpdateSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ success: false, message: parseResult.error.errors[0].message });
      return;
    }

    const { bio, avatar } = parseResult.data;

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(bio !== undefined ? { bio } : {}),
        ...(avatar !== undefined ? { avatar } : {})
      },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        avatar: true,
        bio: true,
        updatedAt: true
      }
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: updated
    });
  } catch (error: any) {
    console.error('UpdateProfile error:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
}

export async function devVerifyEmail(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    await prisma.user.update({
      where: { id: req.user.id },
      data: { isVerified: true }
    });

    res.status(200).json({ success: true, message: 'Email verified successfully (Development Mode).' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to verify email.' });
  }
}

export async function requestPasswordReset(req: Request, res: Response): Promise<void> {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ success: false, message: 'Email is required.' });
    return;
  }

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) {
    // Return generic message to prevent email enumeration
    res.status(200).json({
      success: true,
      message: 'If the email exists, a password reset link has been dispatched.'
    });
    return;
  }

  const resetToken = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '1h' });
  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetPasswordToken: resetToken,
      resetPasswordExpires: new Date(Date.now() + 3600000)
    }
  });

  // For development convenience, we return the mock reset token in response
  res.status(200).json({
    success: true,
    message: 'Reset instructions dispatched.',
    devToken: resetToken
  });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const { token, newPassword } = req.body;
  if (!token || !newPassword || newPassword.length < 6) {
    res.status(400).json({ success: false, message: 'Valid token and new password (min 6 chars) required.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    const user = await prisma.user.findFirst({
      where: {
        id: decoded.userId,
        resetPasswordToken: token,
        resetPasswordExpires: { gt: new Date() }
      }
    });

    if (!user) {
      res.status(400).json({ success: false, message: 'Invalid or expired password reset token.' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetPasswordToken: null,
        resetPasswordExpires: null
      }
    });

    res.status(200).json({ success: true, message: 'Password has been reset successfully. You can now login.' });
  } catch {
    res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
  }
}
