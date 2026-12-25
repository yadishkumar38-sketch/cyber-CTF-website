import { Request, Response } from 'express';
import prisma from '../prisma';
import {
  formatIST,
  getOrCreatePlatformSettings,
  isCompetitionEnded,
  syncCompetitionStatuses
} from '../services/competition.service';

export async function getUserProfile(req: Request, res: Response): Promise<void> {
  try {
    const { username } = req.params;

    const user = await prisma.user.findFirst({
      where: {
        username: {
          equals: username
        }
      },
      include: {
        team: true,
        solves: {
          include: {
            challenge: {
              select: {
                id: true,
                title: true,
                slug: true,
                category: true,
                difficulty: true,
                points: true
              }
            }
          },
          orderBy: { solvedAt: 'desc' }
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
    const solvesCount = user.solves.length;
    const firstBloods = user.solves.filter(s => s.isFirstBlood).length;

    // Category breakdown
    const categoryMap: Record<string, { solved: number; points: number }> = {};
    for (const solve of user.solves) {
      const cat = solve.challenge.category;
      if (!categoryMap[cat]) {
        categoryMap[cat] = { solved: 0, points: 0 };
      }
      categoryMap[cat].solved += 1;
      categoryMap[cat].points += solve.pointsAwarded;
    }

    const categoryStats = Object.keys(categoryMap).map(cat => ({
      category: cat,
      solved: categoryMap[cat].solved,
      points: categoryMap[cat].points
    }));

    // Rank calculation
    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        solves: { select: { pointsAwarded: true, solvedAt: true } }
      }
    });

    const ranked = allUsers
      .map(u => ({
        id: u.id,
        points: u.solves.reduce((s, c) => s + c.pointsAwarded, 0),
        lastSolve: u.solves.length > 0 ? Math.max(...u.solves.map(s => s.solvedAt.getTime())) : 0
      }))
      .sort((a, b) => b.points - a.points || a.lastSolve - b.lastSolve);

    const rank = ranked.findIndex(r => r.id === user.id) + 1;

    res.status(200).json({
      success: true,
      profile: {
        id: user.id,
        username: user.username,
        avatar: user.avatar,
        bio: user.bio,
        role: user.role,
        joinedAt: user.createdAt,
        team: user.team?.name || null,
        rank: rank || 1,
        totalPoints,
        solvesCount,
        firstBloods,
        categoryStats,
        achievements: user.userAchievements.map(ua => ua.achievement),
        recentSolves: user.solves.slice(0, 15).map(s => ({
          challengeId: s.challenge.id,
          challengeTitle: s.challenge.title,
          slug: s.challenge.slug,
          category: s.challenge.category,
          difficulty: s.challenge.difficulty,
          pointsAwarded: s.pointsAwarded,
          isFirstBlood: s.isFirstBlood,
          solvedAt: s.solvedAt
        }))
      }
    });
  } catch (error: any) {
    console.error('getUserProfile error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve user profile.' });
  }
}

export async function getPlayerDashboard(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    await syncCompetitionStatuses();
    const userId = req.user.id;
    const settings = await getOrCreatePlatformSettings();

    // Fetch user solves, submissions, achievements, and active competitions
    const [user, totalPublishedChallenges, recentSubmissions, recommendedChallenges, publishedCompetitions] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: {
          team: true,
          registrations: {
            select: { competitionId: true }
          },
          solves: {
            include: {
              challenge: {
                select: {
                  title: true,
                  category: true,
                  difficulty: true,
                  points: true
                }
              }
            },
            orderBy: { solvedAt: 'asc' }
          },
          userAchievements: {
            include: { achievement: true }
          }
        }
      }),
      prisma.challenge.count({ where: { isPublished: true } }),
      prisma.submission.findMany({
        where: { userId },
        include: {
          challenge: {
            select: { title: true, category: true, difficulty: true }
          }
        },
        orderBy: { submittedAt: 'desc' },
        take: 10
      }),
      // Unsolved challenges recommendation
      prisma.challenge.findMany({
        where: {
          isPublished: true,
          solves: {
            none: { userId }
          }
        },
        select: {
          id: true,
          slug: true,
          title: true,
          category: true,
          difficulty: true,
          points: true
        },
        orderBy: [
          { difficulty: 'asc' },
          { points: 'asc' }
        ],
        take: 5
      }),
      prisma.competition.findMany({
        where: { isPublished: true, isArchived: false },
        include: {
          _count: { select: { registrations: true } }
        },
        orderBy: { startTime: 'asc' }
      })
    ]);

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    const activeCompetitions = publishedCompetitions
      .filter(c => !isCompetitionEnded(c))
      .map(c => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        status: c.status,
        isEnded: false,
        registeredCount: c._count.registrations,
        isRegistered: user.registrations.some(r => r.competitionId === c.id),
        leaderboardVisible: settings.leaderboardVisible && c.leaderboardVisible,
        showParticipantNames: settings.showParticipantNames && c.showParticipantNames,
        liveLeaderboardEnabled: settings.liveLeaderboardEnabled && c.liveLeaderboardEnabled,
        startTimeIST: formatIST(c.startTime),
        endTimeIST: formatIST(c.endTime)
      }));

    const registeredActiveCompetitions = activeCompetitions.filter(c => c.isRegistered);

    const totalPoints = user.solves.reduce((sum, s) => sum + s.pointsAwarded, 0);
    const solvesCount = user.solves.length;
    const firstBloods = user.solves.filter(s => s.isFirstBlood).length;
    const solveRate = totalPublishedChallenges > 0
      ? Math.round((solvesCount / totalPublishedChallenges) * 100)
      : 0;

    // Rank calculation
    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        solves: { select: { pointsAwarded: true, solvedAt: true } }
      }
    });

    const ranked = allUsers
      .map(u => ({
        id: u.id,
        points: u.solves.reduce((s, c) => s + c.pointsAwarded, 0),
        lastSolve: u.solves.length > 0 ? Math.max(...u.solves.map(s => s.solvedAt.getTime())) : 0
      }))
      .sort((a, b) => b.points - a.points || a.lastSolve - b.lastSolve);

    const rank = ranked.findIndex(r => r.id === user.id) + 1;

    // Activity timeline for personal chart
    let runningTotal = 0;
    const activityChart = user.solves.map(s => {
      runningTotal += s.pointsAwarded;
      return {
        date: s.solvedAt.toISOString().split('T')[0],
        time: s.solvedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        points: runningTotal,
        challenge: s.challenge.title
      };
    });

    // Category breakdown
    const categoryBreakdown: Record<string, number> = {};
    user.solves.forEach(s => {
      categoryBreakdown[s.challenge.category] = (categoryBreakdown[s.challenge.category] || 0) + 1;
    });

    res.status(200).json({
      success: true,
      dashboard: {
        fullName: user.fullName || user.username,
        totalPoints,
        rank: rank || 1,
        solvesCount,
        totalAvailable: totalPublishedChallenges,
        solveRate,
        firstBloods,
        teamName: user.team?.name || 'Independent',
        activityChart,
        categoryBreakdown,
        activeCompetitions,
        registeredActiveCompetitions,
        leaderboardSettings: {
          leaderboardVisible: settings.leaderboardVisible,
          showParticipantNames: settings.showParticipantNames,
          liveLeaderboardEnabled: settings.liveLeaderboardEnabled
        },
        recentSubmissions: recentSubmissions.map(s => ({
          id: s.id,
          challengeTitle: s.challenge.title,
          category: s.challenge.category,
          difficulty: s.challenge.difficulty,
          isCorrect: s.isCorrect,
          pointsAwarded: s.pointsAwarded,
          isFirstBlood: s.isFirstBlood,
          submittedFlag: s.submittedFlag,
          submittedAt: s.submittedAt
        })),
        achievements: user.userAchievements.map(ua => ua.achievement),
        recommendedChallenges
      }
    });
  } catch (error: any) {
    console.error('getPlayerDashboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve player dashboard.' });
  }
}
