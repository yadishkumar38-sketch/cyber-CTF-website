import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../prisma';
import { verifyFlag, isValidFlagFormat, maskFlag } from '../services/flag.service';
import { calculateDynamicPoints, calculateNetPoints } from '../services/scoring.service';
import { isCompetitionEnded, syncSingleCompetitionStatus } from '../services/competition.service';

const flagSubmitSchema = z.object({
  challengeId: z.string().min(1),
  flag: z.string().min(1).max(200)
});

const unlockHintSchema = z.object({
  hintId: z.string().min(1)
});

export async function getChallenges(req: Request, res: Response): Promise<void> {
  try {
    const { category, difficulty, search, competitionId, status } = req.query;
    const currentUserId = req.user?.id;

    const where: any = {
      isPublished: true
    };

    if (category && category !== 'ALL') {
      where.category = category as string;
    }

    if (difficulty && difficulty !== 'ALL') {
      where.difficulty = difficulty as string;
    }

    if (competitionId) {
      where.competitionId = competitionId as string;
    }

    if (search) {
      where.OR = [
        { title: { contains: search as string } },
        { description: { contains: search as string } }
      ];
    }

    const challenges = await prisma.challenge.findMany({
      where,
      include: {
        solves: {
          select: {
            id: true,
            userId: true,
            pointsAwarded: true,
            isFirstBlood: true,
            solvedAt: true,
            user: {
              select: {
                username: true,
                avatar: true
              }
            }
          }
        },
        competition: {
          select: {
            id: true,
            status: true,
            isArchived: true,
            isPractice: true,
            startTime: true,
            endTime: true
          }
        },
        hints: {
          select: {
            id: true,
            penalty: true,
            order: true
          }
        }
      },
      orderBy: [
        { difficulty: 'asc' },
        { points: 'asc' }
      ]
    });

    // Get unlocked hints and solved IDs for current user
    let userSolvedIds: Set<string> = new Set();
    let userUnlockedHintIds: Set<string> = new Set();

    if (currentUserId) {
      const userSolves = await prisma.solve.findMany({
        where: { userId: currentUserId },
        select: { challengeId: true }
      });
      userSolvedIds = new Set(userSolves.map(s => s.challengeId));

      const unlocked = await prisma.unlockedHint.findMany({
        where: { userId: currentUserId },
        select: { hintId: true }
      });
      userUnlockedHintIds = new Set(unlocked.map(h => h.hintId));
    }

    const formatted = challenges.map(ch => {
      const solveCount = ch.solves.length;
      const isSolved = userSolvedIds.has(ch.id);

      const currentPoints = ch.isDynamicScoring
        ? calculateDynamicPoints({
            initialPoints: ch.initialPoints,
            minPoints: ch.minPoints,
            decay: ch.decay,
            solveCount
          })
        : ch.points;

      const compEnded = ch.competition ? isCompetitionEnded(ch.competition) : false;
      const firstBloodSolve = compEnded ? undefined : ch.solves.find(s => s.isFirstBlood);

      return {
        id: ch.id,
        slug: ch.slug,
        title: ch.title,
        description: ch.description,
        category: ch.category,
        difficulty: ch.difficulty,
        points: currentPoints,
        initialPoints: ch.initialPoints,
        solveCount,
        isSolved,
        author: ch.author,
        hasAttachment: !!ch.attachmentUrl,
        attachmentName: ch.attachmentName,
        hintsCount: ch.hints.length,
        firstBlood: firstBloodSolve
          ? {
              username: firstBloodSolve.user.username,
              avatar: firstBloodSolve.user.avatar,
              solvedAt: firstBloodSolve.solvedAt
            }
          : null,
        createdAt: ch.createdAt
      };
    });

    // Filter by solved/unsolved if requested
    let result = formatted;
    if (status === 'SOLVED') {
      result = formatted.filter(c => c.isSolved);
    } else if (status === 'UNSOLVED') {
      result = formatted.filter(c => !c.isSolved);
    }

    res.status(200).json({ success: true, count: result.length, challenges: result });
  } catch (error: any) {
    console.error('getChallenges error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve challenges.' });
  }
}

export async function getChallengeDetails(req: Request, res: Response): Promise<void> {
  try {
    const { idOrSlug } = req.params;
    const currentUserId = req.user?.id;

    const challenge = await prisma.challenge.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        isPublished: true
      },
      include: {
        hints: {
          orderBy: { order: 'asc' }
        },
        solves: {
          select: {
            id: true,
            userId: true,
            pointsAwarded: true,
            isFirstBlood: true,
            solvedAt: true,
            user: {
              select: {
                username: true,
                avatar: true
              }
            }
          },
          orderBy: { solvedAt: 'asc' }
        },
        competition: {
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            isArchived: true,
            isPractice: true,
            startTime: true,
            endTime: true
          }
        }
      }
    });

    if (!challenge) {
      res.status(404).json({ success: false, message: 'Challenge not found.' });
      return;
    }

    let userUnlockedHintIds: Set<string> = new Set();
    let isSolved = false;

    if (currentUserId) {
      const userSolve = await prisma.solve.findFirst({
        where: { userId: currentUserId, challengeId: challenge.id }
      });
      isSolved = !!userSolve;

      const unlocked = await prisma.unlockedHint.findMany({
        where: { userId: currentUserId, hint: { challengeId: challenge.id } },
        select: { hintId: true }
      });
      userUnlockedHintIds = new Set(unlocked.map(h => h.hintId));
    }

    const solveCount = challenge.solves.length;
    const currentPoints = challenge.isDynamicScoring
      ? calculateDynamicPoints({
          initialPoints: challenge.initialPoints,
          minPoints: challenge.minPoints,
          decay: challenge.decay,
          solveCount
        })
      : challenge.points;

    // Filter hints: reveal content only if unlocked by current user
    const processedHints = challenge.hints.map(h => {
      const isUnlocked = userUnlockedHintIds.has(h.id);
      return {
        id: h.id,
        order: h.order,
        penalty: h.penalty,
        isUnlocked,
        content: isUnlocked ? h.content : null
      };
    });

    const compEnded = challenge.competition ? isCompetitionEnded(challenge.competition) : false;
    const firstBlood = compEnded ? undefined : challenge.solves.find(s => s.isFirstBlood);

    res.status(200).json({
      success: true,
      challenge: {
        id: challenge.id,
        slug: challenge.slug,
        title: challenge.title,
        description: challenge.description,
        category: challenge.category,
        difficulty: challenge.difficulty,
        points: currentPoints,
        initialPoints: challenge.initialPoints,
        solveCount,
        isSolved,
        author: challenge.author,
        flagFormat: challenge.flagFormat,
        attachmentUrl: challenge.attachmentUrl,
        attachmentName: challenge.attachmentName,
        hints: processedHints,
        solvers: compEnded
          ? []
          : challenge.solves.map(s => ({
              username: s.user.username,
              avatar: s.user.avatar,
              pointsAwarded: s.pointsAwarded,
              isFirstBlood: s.isFirstBlood,
              solvedAt: s.solvedAt
            })),
        firstBlood: firstBlood
          ? {
              username: firstBlood.user.username,
              avatar: firstBlood.user.avatar,
              solvedAt: firstBlood.solvedAt
            }
          : null,
        competition: challenge.competition,
        createdAt: challenge.createdAt
      }
    });
  } catch (error: any) {
    console.error('getChallengeDetails error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve challenge details.' });
  }
}

export async function submitFlag(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required to submit flags.' });
      return;
    }

    const parseResult = flagSubmitSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ success: false, message: 'Challenge ID and flag are required.' });
      return;
    }

    const { challengeId, flag } = parseResult.data;
    const userId = req.user.id;
    const trimmedFlag = flag.trim();

    // Fetch challenge
    const challenge = await prisma.challenge.findUnique({
      where: { id: challengeId },
      include: {
        competition: true,
        solves: true
      }
    });

    if (!challenge || !challenge.isPublished) {
      res.status(404).json({ success: false, message: 'Challenge not found or not active.' });
      return;
    }

    // Verify competition timing & persisted ENDED/ARCHIVED status if linked
    if (challenge.competition) {
      const syncedComp = await syncSingleCompetitionStatus(challenge.competition);
      const now = new Date();
      if (isCompetitionEnded(syncedComp, now)) {
        res.status(403).json({
          success: false,
          message: 'CTF Competition Has Ended. Flag submissions are closed.'
        });
        return;
      }
      if (now < syncedComp.startTime && syncedComp.status !== 'ACTIVE') {
        res.status(403).json({
          success: false,
          message: `Competition "${syncedComp.title}" has not started yet. Starts at ${syncedComp.startTime.toISOString()}.`
        });
        return;
      }
    }

    // Check if already solved
    const existingSolve = await prisma.solve.findFirst({
      where: { userId, challengeId }
    });

    if (existingSolve) {
      res.status(400).json({
        success: false,
        message: 'You have already captured this flag! Duplicate points cannot be claimed.'
      });
      return;
    }

    // Verify flag using constant-time comparison
    const isCorrect = verifyFlag(trimmedFlag, challenge.flagHash, challenge.flagSalt || undefined);

    // Record submission attempt
    const masked = maskFlag(trimmedFlag);
    const isFirstBlood = isCorrect && challenge.solves.length === 0;

    if (!isCorrect) {
      await prisma.submission.create({
        data: {
          userId,
          challengeId,
          competitionId: challenge.competitionId,
          submittedFlag: masked,
          isCorrect: false,
          pointsAwarded: 0,
          ipAddress: req.ip
        }
      });

      res.status(400).json({
        success: false,
        message: 'INCORRECT FLAG. Flag verification failed. Inspect your payload and try again.'
      });
      return;
    }

    // Calculate dynamic points and hint penalties
    const solveCount = challenge.solves.length;
    const basePoints = challenge.isDynamicScoring
      ? calculateDynamicPoints({
          initialPoints: challenge.initialPoints,
          minPoints: challenge.minPoints,
          decay: challenge.decay,
          solveCount: solveCount + 1
        })
      : challenge.points;

    // Sum user's penalties on unlocked hints for this challenge
    const userUnlockedHints = await prisma.unlockedHint.findMany({
      where: {
        userId,
        hint: { challengeId }
      }
    });

    const totalPenalties = userUnlockedHints.reduce((sum, h) => sum + h.penaltyDeducted, 0);
    const pointsAwarded = calculateNetPoints(basePoints, totalPenalties, isFirstBlood);

    // Save solve in transaction (and ensure registration row exists for event scoreboard integrity)
    const txOps: any[] = [
      prisma.solve.create({
        data: {
          userId,
          challengeId,
          competitionId: challenge.competitionId,
          pointsAwarded,
          isFirstBlood,
          solvedAt: new Date()
        }
      }),
      prisma.submission.create({
        data: {
          userId,
          challengeId,
          competitionId: challenge.competitionId,
          submittedFlag: masked,
          isCorrect: true,
          pointsAwarded,
          isFirstBlood,
          ipAddress: req.ip
        }
      })
    ];

    if (challenge.competitionId) {
      txOps.push(
        prisma.competitionRegistration.upsert({
          where: {
            competitionId_userId: {
              competitionId: challenge.competitionId,
              userId
            }
          },
          update: {},
          create: {
            competitionId: challenge.competitionId,
            userId
          }
        })
      );
    }

    const [solveRecord] = await prisma.$transaction(txOps);

    // Check and trigger achievements
    await checkAndAwardAchievements(userId, isFirstBlood, challenge.category);

    res.status(200).json({
      success: true,
      message: isFirstBlood
        ? '🩸 FIRST BLOOD! Outstanding work operative! Bonus awarded!'
        : 'FLAG ACCEPTED! Target compromised successfully.',
      pointsAwarded,
      isFirstBlood,
      solveId: solveRecord.id
    });
  } catch (error: any) {
    console.error('submitFlag error:', error);
    res.status(500).json({ success: false, message: 'Internal error processing flag submission.' });
  }
}

export async function unlockHint(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const parseResult = unlockHintSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ success: false, message: 'Hint ID is required.' });
      return;
    }

    const { hintId } = parseResult.data;
    const userId = req.user.id;

    const hint = await prisma.hint.findUnique({
      where: { id: hintId },
      include: { challenge: true }
    });

    if (!hint) {
      res.status(404).json({ success: false, message: 'Hint not found.' });
      return;
    }

    // Check if already unlocked
    const existing = await prisma.unlockedHint.findUnique({
      where: {
        userId_hintId: {
          userId,
          hintId
        }
      }
    });

    if (existing) {
      res.status(200).json({
        success: true,
        message: 'Hint already unlocked.',
        hint: {
          id: hint.id,
          content: hint.content,
          penalty: hint.penalty,
          order: hint.order
        }
      });
      return;
    }

    // Create unlock record with penalty deducted
    await prisma.unlockedHint.create({
      data: {
        userId,
        hintId,
        penaltyDeducted: hint.penalty
      }
    });

    res.status(200).json({
      success: true,
      message: `Hint unlocked! ${hint.penalty > 0 ? `-${hint.penalty} points penalty applied upon solve.` : 'No penalty.'}`,
      hint: {
        id: hint.id,
        content: hint.content,
        penalty: hint.penalty,
        order: hint.order
      }
    });
  } catch (error: any) {
    console.error('unlockHint error:', error);
    res.status(500).json({ success: false, message: 'Failed to unlock hint.' });
  }
}

// Helper to award achievements
async function checkAndAwardAchievements(userId: string, isFirstBlood: boolean, category: string): Promise<void> {
  try {
    const userSolvesCount = await prisma.solve.count({ where: { userId } });

    const achievementsToGrant: string[] = [];

    if (userSolvesCount === 1) {
      achievementsToGrant.push('FIRST_SOLVE');
    }
    if (userSolvesCount >= 5) {
      achievementsToGrant.push('CYBER_OPERATIVE');
    }
    if (userSolvesCount >= 10) {
      achievementsToGrant.push('ELITE_HACKER');
    }
    if (isFirstBlood) {
      achievementsToGrant.push('FIRST_BLOOD');
    }

    for (const code of achievementsToGrant) {
      const ach = await prisma.achievement.findUnique({ where: { code } });
      if (ach) {
        const existing = await prisma.userAchievement.findUnique({
          where: {
            userId_achievementId: {
              userId,
              achievementId: ach.id
            }
          }
        });
        if (!existing) {
          await prisma.userAchievement.create({
            data: {
              userId,
              achievementId: ach.id
            }
          });
        }
      }
    }
  } catch (err) {
    console.error('Achievement award check error:', err);
  }
}
