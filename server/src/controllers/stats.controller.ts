import { Request, Response } from 'express';
import prisma from '../prisma';
import {
  formatIST,
  getOrCreatePlatformSettings,
  isCompetitionEnded,
  syncCompetitionStatuses
} from '../services/competition.service';

export async function getLandingStats(req: Request, res: Response): Promise<void> {
  try {
    await syncCompetitionStatuses();
    const settings = await getOrCreatePlatformSettings();

    const [
      totalUsers,
      totalChallenges,
      totalSolves,
      allPublishedComps,
      featuredChallenges,
      recentSolves,
      topPlayers
    ] = await Promise.all([
      prisma.user.count(),
      prisma.challenge.count({ where: { isPublished: true } }),
      prisma.solve.count(),
      prisma.competition.findMany({
        where: { isPublished: true, isArchived: false, status: { in: ['UPCOMING', 'ACTIVE'] } },
        orderBy: { startTime: 'asc' }
      }),
      prisma.challenge.findMany({
        where: { isPublished: true },
        take: 4,
        include: {
          _count: { select: { solves: true } }
        },
        orderBy: { points: 'desc' }
      }),
      prisma.solve.findMany({
        take: 5,
        orderBy: { solvedAt: 'desc' },
        include: {
          user: { select: { username: true, avatar: true } },
          challenge: { select: { title: true, category: true } }
        }
      }),
      prisma.user.findMany({
        select: {
          id: true,
          username: true,
          fullName: true,
          avatar: true,
          team: { select: { name: true } },
          solves: {
            select: { pointsAwarded: true, isFirstBlood: true, solvedAt: true, competitionId: true }
          }
        }
      })
    ]);

    const activeCompetitions = allPublishedComps.filter(c => !isCompetitionEnded(c));
    const activeCompIds = new Set(activeCompetitions.map(c => c.id));

    // Only expose top players when leaderboard visibility is enabled, excluding ended competition solves
    const rankedTopPlayers = settings.leaderboardVisible
      ? topPlayers
          .map(u => {
            const visibleSolves = u.solves.filter(
              s => s.competitionId === null || activeCompIds.has(s.competitionId)
            );
            return {
              id: u.id,
              username: u.username,
              fullName: u.fullName || u.username,
              avatar: u.avatar,
              teamName: u.team?.name || 'Independent',
              totalPoints: visibleSolves.reduce((s, c) => s + c.pointsAwarded, 0),
              solvesCount: visibleSolves.length,
              firstBloods: visibleSolves.filter(s => s.isFirstBlood).length,
              lastSolve: visibleSolves.length > 0 ? Math.max(...visibleSolves.map(s => s.solvedAt.getTime())) : 0
            };
          })
          .sort((a, b) => b.totalPoints - a.totalPoints || a.lastSolve - b.lastSolve)
          .slice(0, 5)
          .map((u, idx) => ({
            rank: idx + 1,
            ...u,
            fullName: settings.showParticipantNames ? u.fullName : `Participant #${idx + 1}`,
            username: settings.showParticipantNames ? u.username : `hidden_${idx + 1}`
          }))
      : [];

    const categories = [
      { name: 'Web Exploitation', icon: 'Globe', desc: 'SQLi, XSS, SSRF, JWT bypass, auth flaws' },
      { name: 'Cryptography', icon: 'KeyRound', desc: 'RSA, AES, discrete log, custom ciphers' },
      { name: 'Digital Forensics', icon: 'Search', desc: 'PCAP analysis, memory dumps, disk triage' },
      { name: 'Reverse Engineering', icon: 'Cpu', desc: 'x86/ARM disassembly, crackmes, bytecodes' },
      { name: 'Binary Exploitation', icon: 'Terminal', desc: 'Buffer overflows, ROP chains, heap exploitation' },
      { name: 'OSINT', icon: 'Crosshair', desc: 'Open-source recon, geolocations, digital footprints' },
      { name: 'Steganography', icon: 'EyeOff', desc: 'Hidden payloads, LSB extraction, audio spectrograms' },
      { name: 'Miscellaneous', icon: 'Boxes', desc: 'Jailbreaks, esoteric languages, novel puzzles' },
      { name: 'Secure Coding', icon: 'ShieldCheck', desc: 'Race conditions, patch validation, safe audits' }
    ];

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalChallenges,
        totalSolves,
        competitionsCount: activeCompetitions.length,
        firstBloodAwarded: recentSolves.filter(s => s.isFirstBlood).length
      },
      categories,
      featuredChallenges: featuredChallenges.map(c => ({
        id: c.id,
        slug: c.slug,
        title: c.title,
        category: c.category,
        difficulty: c.difficulty,
        points: c.points,
        solveCount: c._count.solves
      })),
      recentSolves: settings.leaderboardVisible && settings.showParticipantNames
        ? recentSolves
            .filter(s => s.competitionId === null || activeCompIds.has(s.competitionId))
            .map(s => ({
              username: s.user.username,
              avatar: s.user.avatar,
              challengeTitle: s.challenge.title,
              category: s.challenge.category,
              isFirstBlood: s.isFirstBlood,
              time: s.solvedAt
            }))
        : [],
      topPlayers: rankedTopPlayers,
      competitions: activeCompetitions.slice(0, 3).map(c => ({
        ...c,
        startTimeIST: formatIST(c.startTime),
        endTimeIST: formatIST(c.endTime)
      }))
    });
  } catch (error: any) {
    console.error('getLandingStats error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve landing stats.' });
  }
}

export async function getPublicSettings(req: Request, res: Response): Promise<void> {
  try {
    const settings = await getOrCreatePlatformSettings();
    res.status(200).json({
      success: true,
      settings: {
        platformName: settings.platformName,
        tagline: settings.tagline,
        flagPrefix: settings.flagPrefix,
        flagFormat: settings.flagFormat,
        registrationOpen: settings.registrationOpen,
        competitionMode: settings.competitionMode,
        leaderboardVisible: settings.leaderboardVisible,
        showParticipantNames: settings.showParticipantNames,
        liveLeaderboardEnabled: settings.liveLeaderboardEnabled,
        timezone: 'Asia/Kolkata'
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve platform settings.' });
  }
}
