import { Request, Response } from 'express';
import prisma from '../prisma';
import {
  buildCompetitionLeaderboard,
  formatIST,
  getOrCreatePlatformSettings,
  isCompetitionEnded,
  syncCompetitionStatuses,
  syncSingleCompetitionStatus
} from '../services/competition.service';

export async function getGlobalLeaderboard(req: Request, res: Response): Promise<void> {
  try {
    await syncCompetitionStatuses();
    const { search, limit = '50', page = '1', competitionId } = req.query;
    const take = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 50));
    const currentPage = Math.max(1, parseInt(page as string, 10) || 1);
    const skip = (currentPage - 1) * take;

    const settings = await getOrCreatePlatformSettings();

    // If a specific event is requested, enforce its exact lifecycle & visibility rules
    if (competitionId && typeof competitionId === 'string' && competitionId !== 'GLOBAL') {
      let comp = await prisma.competition.findFirst({
        where: {
          OR: [{ id: competitionId }, { slug: competitionId }],
          isPublished: true
        }
      });

      if (!comp) {
        res.status(404).json({ success: false, message: 'Competition not found.' });
        return;
      }

      comp = await syncSingleCompetitionStatus(comp);
      if (isCompetitionEnded(comp)) {
        res.status(200).json({
          success: true,
          status: 'ENDED',
          isEnded: true,
          leaderboardVisible: false,
          leaderboardHidden: true,
          liveLeaderboardEnabled: false,
          message: 'CTF COMPETITION HAS ENDED',
          subMessage: 'Thank you for participating!',
          total: 0,
          page: 1,
          totalPages: 1,
          leaderboard: []
        });
        return;
      }

      if (!settings.leaderboardVisible || !comp.leaderboardVisible) {
        res.status(200).json({
          success: true,
          status: comp.status,
          isEnded: false,
          leaderboardVisible: false,
          leaderboardHidden: true,
          liveLeaderboardEnabled: settings.liveLeaderboardEnabled && comp.liveLeaderboardEnabled,
          message: 'Leaderboard is currently hidden by the administrator.',
          total: 0,
          page: 1,
          totalPages: 1,
          leaderboard: []
        });
        return;
      }

      const showNames = settings.showParticipantNames && comp.showParticipantNames;
      const fullRows = await buildCompetitionLeaderboard(comp.id, {
        showParticipantNames: showNames,
        includeAdminFields: false,
        search: search ? String(search) : undefined
      });

      const total = fullRows.length;
      const paginated = fullRows.slice(skip, skip + take);

      res.status(200).json({
        success: true,
        competitionId: comp.id,
        competitionTitle: comp.title,
        status: comp.status,
        isEnded: false,
        leaderboardVisible: true,
        leaderboardHidden: false,
        showParticipantNames: showNames,
        liveLeaderboardEnabled: settings.liveLeaderboardEnabled && comp.liveLeaderboardEnabled,
        timezone: 'Asia/Kolkata',
        total,
        page: currentPage,
        totalPages: Math.ceil(total / take) || 1,
        leaderboard: paginated
      });
      return;
    }

    // Global leaderboard: check global visibility setting
    if (!settings.leaderboardVisible) {
      res.status(200).json({
        success: true,
        isEnded: false,
        leaderboardVisible: false,
        leaderboardHidden: true,
        liveLeaderboardEnabled: settings.liveLeaderboardEnabled,
        message: 'Leaderboard is currently hidden by the administrator.',
        total: 0,
        page: 1,
        totalPages: 1,
        leaderboard: []
      });
      return;
    }

    // Exclude solves belonging to ENDED or ARCHIVED competitions so ended event data never leaks publicly
    const activeComps = await prisma.competition.findMany({
      where: {
        isArchived: false,
        status: { in: ['UPCOMING', 'ACTIVE'] }
      },
      select: { id: true, isPractice: true, status: true, isArchived: true, startTime: true, endTime: true }
    });
    const activeCompIds = activeComps
      .filter(c => !isCompetitionEnded(c))
      .map(c => c.id);

    // If all competitions have ended (none active/upcoming), completely hide public leaderboard
    if (activeCompIds.length === 0) {
      const endedCount = await prisma.competition.count({
        where: {
          isPublished: true,
          isPractice: false,
          OR: [{ status: { in: ['ENDED', 'ARCHIVED'] } }, { isArchived: true }]
        }
      });
      if (endedCount > 0) {
        res.status(200).json({
          success: true,
          status: 'ENDED',
          isEnded: true,
          leaderboardVisible: false,
          leaderboardHidden: true,
          liveLeaderboardEnabled: false,
          message: 'CTF COMPETITION HAS ENDED',
          subMessage: 'Thank you for participating!',
          total: 0,
          page: 1,
          totalPages: 1,
          leaderboard: []
        });
        return;
      }
    }

    const users = await prisma.user.findMany({
      where: search
        ? {
            OR: [
              { username: { contains: search as string } },
              { fullName: { contains: search as string } }
            ]
          }
        : undefined,
      select: {
        id: true,
        username: true,
        fullName: true,
        avatar: true,
        bio: true,
        createdAt: true,
        team: {
          select: { name: true }
        },
        solves: {
          where: {
            OR: [
              { competitionId: null },
              ...(activeCompIds.length > 0 ? [{ competitionId: { in: activeCompIds } }] : [])
            ]
          },
          select: {
            pointsAwarded: true,
            isFirstBlood: true,
            solvedAt: true
          }
        }
      }
    });

    const showNames = settings.showParticipantNames;

    // Compute metrics (NEVER expose isActive / DISABLED badges on public leaderboard)
    const computed = users.map(u => {
      const totalPoints = u.solves.reduce((sum, s) => sum + s.pointsAwarded, 0);
      const solvesCount = u.solves.length;
      const firstBloods = u.solves.filter(s => s.isFirstBlood).length;
      const lastSolveTime = u.solves.length > 0
        ? new Date(Math.max(...u.solves.map(s => s.solvedAt.getTime())))
        : null;

      return {
        rawId: u.id,
        fullName: u.fullName || u.username,
        username: u.username,
        avatar: u.avatar,
        bio: u.bio,
        teamName: u.team?.name || 'Independent',
        totalPoints,
        solvesCount,
        firstBloods,
        lastSolveTime,
        lastSolveTimeIST: formatIST(lastSolveTime),
        joinedAt: u.createdAt
      };
    });

    // Sort: highest points first; tie-break: earliest last solve timestamp; then registration time
    computed.sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
      if (!a.lastSolveTime && !b.lastSolveTime) {
        return a.joinedAt.getTime() - b.joinedAt.getTime();
      }
      if (!a.lastSolveTime) return 1;
      if (!b.lastSolveTime) return -1;
      return a.lastSolveTime.getTime() - b.lastSolveTime.getTime();
    });

    const total = computed.length;
    const ranked = computed.map((entry, idx) => ({
      rank: idx + 1,
      id: showNames ? entry.rawId : `masked_${idx + 1}`,
      userId: showNames ? entry.rawId : `masked_${idx + 1}`,
      fullName: showNames ? entry.fullName : `Participant #${idx + 1}`,
      username: showNames ? entry.username : `hidden_${idx + 1}`,
      avatar: showNames ? entry.avatar : '/avatars/cyber-1.svg',
      bio: showNames ? entry.bio : null,
      teamName: showNames ? entry.teamName : 'Hidden',
      totalPoints: entry.totalPoints,
      solvesCount: entry.solvesCount,
      firstBloods: entry.firstBloods,
      lastSolveTime: entry.lastSolveTime,
      lastSolveTimeIST: entry.lastSolveTimeIST,
      joinedAt: entry.joinedAt
    }));

    const paginated = ranked.slice(skip, skip + take);

    res.status(200).json({
      success: true,
      isEnded: false,
      leaderboardVisible: true,
      leaderboardHidden: false,
      showParticipantNames: showNames,
      liveLeaderboardEnabled: settings.liveLeaderboardEnabled,
      timezone: 'Asia/Kolkata',
      total,
      page: currentPage,
      totalPages: Math.ceil(total / take) || 1,
      leaderboard: paginated
    });
  } catch (error: any) {
    console.error('getGlobalLeaderboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve leaderboard.' });
  }
}

export async function getScoreProgression(req: Request, res: Response): Promise<void> {
  try {
    await syncCompetitionStatuses();
    const { competitionId } = req.query;
    const settings = await getOrCreatePlatformSettings();

    if (!settings.leaderboardVisible || !settings.showParticipantNames) {
      res.status(200).json({ success: true, topPlayers: [], progression: [] });
      return;
    }

    let solveCompetitionFilter: any = undefined;
    if (competitionId && typeof competitionId === 'string' && competitionId !== 'GLOBAL') {
      let comp = await prisma.competition.findFirst({
        where: { OR: [{ id: competitionId }, { slug: competitionId }], isPublished: true }
      });
      if (!comp || isCompetitionEnded(await syncSingleCompetitionStatus(comp)) || !comp.leaderboardVisible || !comp.showParticipantNames) {
        res.status(200).json({ success: true, isEnded: comp ? isCompetitionEnded(comp) : false, topPlayers: [], progression: [] });
        return;
      }
      solveCompetitionFilter = { competitionId: comp.id };
    } else {
      const activeComps = await prisma.competition.findMany({
        where: { isArchived: false, status: { in: ['UPCOMING', 'ACTIVE'] } },
        select: { id: true, isPractice: true, status: true, isArchived: true, startTime: true, endTime: true }
      });
      const activeCompIds = activeComps.filter(c => !isCompetitionEnded(c)).map(c => c.id);
      solveCompetitionFilter = {
        OR: [
          { competitionId: null },
          ...(activeCompIds.length > 0 ? [{ competitionId: { in: activeCompIds } }] : [])
        ]
      };
    }

    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        solves: {
          where: solveCompetitionFilter,
          select: {
            pointsAwarded: true,
            solvedAt: true
          },
          orderBy: { solvedAt: 'asc' }
        }
      }
    });

    const rankedUsers = allUsers
      .map(u => ({
        id: u.id,
        username: u.username,
        totalPoints: u.solves.reduce((s, c) => s + c.pointsAwarded, 0),
        solves: u.solves
      }))
      .filter(u => u.totalPoints > 0)
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .slice(0, 8);

    const allTimestamps: number[] = [];
    rankedUsers.forEach(u => {
      u.solves.forEach(s => allTimestamps.push(s.solvedAt.getTime()));
    });

    const sortedTimestamps = Array.from(new Set(allTimestamps)).sort((a, b) => a - b);

    if (sortedTimestamps.length === 0) {
      res.status(200).json({ success: true, topPlayers: [], progression: [] });
      return;
    }

    const progression = sortedTimestamps.map(ts => {
      const dateStr = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(ts));
      const point: Record<string, any> = { timestamp: ts, timeLabel: dateStr };

      rankedUsers.forEach(u => {
        const cumulative = u.solves
          .filter(s => s.solvedAt.getTime() <= ts)
          .reduce((sum, s) => sum + s.pointsAwarded, 0);
        point[u.username] = cumulative;
      });

      return point;
    });

    res.status(200).json({
      success: true,
      topPlayers: rankedUsers.map(u => u.username),
      progression
    });
  } catch (error: any) {
    console.error('getScoreProgression error:', error);
    res.status(500).json({ success: false, message: 'Failed to calculate score progression.' });
  }
}
