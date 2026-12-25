import { Request, Response } from 'express';
import prisma from '../prisma';
import {
  buildCompetitionLeaderboard,
  computeEffectiveStatus,
  formatIST,
  getOrCreatePlatformSettings,
  isCompetitionEnded,
  syncCompetitionStatuses,
  syncSingleCompetitionStatus
} from '../services/competition.service';

export async function getCompetitions(req: Request, res: Response): Promise<void> {
  try {
    await syncCompetitionStatuses();
    const now = new Date();
    const currentUserId = req.user?.id;

    const competitions = await prisma.competition.findMany({
      where: {
        isPublished: true,
        isArchived: false,
        status: { in: ['UPCOMING', 'ACTIVE'] }
      },
      include: {
        _count: {
          select: {
            challenges: true,
            solves: true,
            registrations: true
          }
        },
        registrations: currentUserId
          ? { where: { userId: currentUserId }, select: { id: true } }
          : false
      },
      orderBy: { startTime: 'asc' }
    });

    // Double-check end time strictly in code (belt & suspenders)
    const activeListings = competitions.filter(c => !isCompetitionEnded(c, now));

    const formatted = activeListings.map(c => {
      const status = computeEffectiveStatus(c, now);
      return {
        id: c.id,
        title: c.title,
        slug: c.slug,
        description: c.description,
        bannerUrl: c.bannerUrl,
        startTime: c.startTime,
        endTime: c.endTime,
        startTimeIST: formatIST(c.startTime),
        endTimeIST: formatIST(c.endTime),
        isPractice: c.isPractice,
        status,
        isEnded: false,
        leaderboardVisible: c.leaderboardVisible,
        showParticipantNames: c.showParticipantNames,
        liveLeaderboardEnabled: c.liveLeaderboardEnabled,
        challengeCount: c._count.challenges,
        totalSolves: c._count.solves,
        registeredCount: c._count.registrations,
        isRegistered: currentUserId ? Array.isArray(c.registrations) && c.registrations.length > 0 : false,
        createdAt: c.createdAt
      };
    });

    res.status(200).json({
      success: true,
      count: formatted.length,
      timezone: 'Asia/Kolkata',
      competitions: formatted
    });
  } catch (error: any) {
    console.error('getCompetitions error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve competitions.' });
  }
}

export async function getCompetitionDetails(req: Request, res: Response): Promise<void> {
  try {
    const { idOrSlug } = req.params;
    const currentUserId = req.user?.id;

    let competition = await prisma.competition.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        isPublished: true
      },
      include: {
        announcements: {
          orderBy: { createdAt: 'desc' }
        },
        challenges: {
          where: { isPublished: true },
          select: {
            id: true,
            slug: true,
            title: true,
            category: true,
            difficulty: true,
            points: true,
            solves: {
              select: { id: true }
            }
          }
        },
        _count: {
          select: { registrations: true }
        }
      }
    });

    if (!competition) {
      res.status(404).json({ success: false, message: 'Competition not found.' });
      return;
    }

    competition = await syncSingleCompetitionStatus(competition);
    const now = new Date();
    const status = computeEffectiveStatus(competition, now);
    const ended = isCompetitionEnded(competition, now);
    const settings = await getOrCreatePlatformSettings();

    let isRegistered = false;
    if (currentUserId) {
      const reg = await prisma.competitionRegistration.findUnique({
        where: {
          competitionId_userId: {
            competitionId: competition.id,
            userId: currentUserId
          }
        }
      });
      isRegistered = Boolean(reg);
    }

    res.status(200).json({
      success: true,
      competition: {
        id: competition.id,
        title: competition.title,
        slug: competition.slug,
        description: competition.description,
        rules: competition.rules,
        bannerUrl: competition.bannerUrl,
        startTime: competition.startTime,
        endTime: competition.endTime,
        startTimeIST: formatIST(competition.startTime),
        endTimeIST: formatIST(competition.endTime),
        endedAt: competition.endedAt,
        isPractice: competition.isPractice,
        status,
        isEnded: ended,
        isRegistered,
        registeredCount: competition._count.registrations,
        leaderboardVisible: !ended && settings.leaderboardVisible && competition.leaderboardVisible,
        showParticipantNames: !ended && settings.showParticipantNames && competition.showParticipantNames,
        liveLeaderboardEnabled: !ended && settings.liveLeaderboardEnabled && competition.liveLeaderboardEnabled,
        announcements: competition.announcements,
        challengeCount: competition.challenges.length,
        challenges: competition.challenges.map(c => ({
          id: c.id,
          slug: c.slug,
          title: c.title,
          category: c.category,
          difficulty: c.difficulty,
          points: c.points,
          solvesCount: c.solves.length
        }))
      }
    });
  } catch (error: any) {
    console.error('getCompetitionDetails error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve competition details.' });
  }
}

export async function registerForCompetition(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required to register for an event.' });
      return;
    }

    const { idOrSlug } = req.params;
    let competition = await prisma.competition.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        isPublished: true
      }
    });

    if (!competition) {
      res.status(404).json({ success: false, message: 'Competition not found.' });
      return;
    }

    competition = await syncSingleCompetitionStatus(competition);
    if (isCompetitionEnded(competition)) {
      res.status(403).json({ success: false, message: 'CTF Competition Has Ended. Registration is closed.' });
      return;
    }

    const registration = await prisma.competitionRegistration.upsert({
      where: {
        competitionId_userId: {
          competitionId: competition.id,
          userId: req.user.id
        }
      },
      update: {},
      create: {
        competitionId: competition.id,
        userId: req.user.id
      }
    });

    const registeredCount = await prisma.competitionRegistration.count({
      where: { competitionId: competition.id }
    });

    res.status(200).json({
      success: true,
      message: `Successfully registered for ${competition.title}! You now appear on the scoreboard.`,
      registration,
      registeredCount
    });
  } catch (error: any) {
    console.error('registerForCompetition error:', error);
    res.status(500).json({ success: false, message: 'Failed to register for competition.' });
  }
}

export async function getCompetitionScoreboard(req: Request, res: Response): Promise<void> {
  try {
    const { idOrSlug } = req.params;
    const { search } = req.query;

    let competition = await prisma.competition.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        isPublished: true
      }
    });

    if (!competition) {
      res.status(404).json({ success: false, message: 'Competition not found.' });
      return;
    }

    competition = await syncSingleCompetitionStatus(competition);
    const now = new Date();
    const status = computeEffectiveStatus(competition, now);
    const ended = isCompetitionEnded(competition, now);

    // STRICT BACKEND RULE: Never expose ANY participant info after event ends or is archived
    if (ended) {
      res.status(200).json({
        success: true,
        competitionId: competition.id,
        competitionTitle: competition.title,
        competitionSlug: competition.slug,
        status: 'ENDED',
        isEnded: true,
        leaderboardVisible: false,
        leaderboardHidden: true,
        liveLeaderboardEnabled: false,
        message: 'CTF Competition Has Ended',
        timezone: 'Asia/Kolkata',
        total: 0,
        leaderboard: []
      });
      return;
    }

    const settings = await getOrCreatePlatformSettings();
    const isVisible = settings.leaderboardVisible && competition.leaderboardVisible;
    const showNames = settings.showParticipantNames && competition.showParticipantNames;
    const liveEnabled = settings.liveLeaderboardEnabled && competition.liveLeaderboardEnabled;

    if (!isVisible) {
      res.status(200).json({
        success: true,
        competitionId: competition.id,
        competitionTitle: competition.title,
        competitionSlug: competition.slug,
        status,
        isEnded: false,
        leaderboardVisible: false,
        leaderboardHidden: true,
        liveLeaderboardEnabled: liveEnabled,
        message: 'The leaderboard for this event is currently hidden by the administrator.',
        timezone: 'Asia/Kolkata',
        total: 0,
        leaderboard: []
      });
      return;
    }

    const leaderboard = await buildCompetitionLeaderboard(competition.id, {
      showParticipantNames: showNames,
      includeAdminFields: false,
      search: search ? String(search) : undefined
    });

    res.status(200).json({
      success: true,
      competitionId: competition.id,
      competitionTitle: competition.title,
      competitionSlug: competition.slug,
      status,
      isEnded: false,
      leaderboardVisible: true,
      leaderboardHidden: false,
      showParticipantNames: showNames,
      liveLeaderboardEnabled: liveEnabled,
      timezone: 'Asia/Kolkata',
      total: leaderboard.length,
      leaderboard
    });
  } catch (error: any) {
    console.error('getCompetitionScoreboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve competition scoreboard.' });
  }
}
