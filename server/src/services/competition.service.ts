import prisma from '../prisma';

export const IST_TIMEZONE = 'Asia/Kolkata';

export type EffectiveCompetitionStatus = 'UPCOMING' | 'ACTIVE' | 'ENDED' | 'ARCHIVED';

/**
 * Parse a date/time string safely in Asia/Kolkata (IST) when no timezone offset is supplied.
 * Accepts ISO strings with Z/+offset, or "YYYY-MM-DDTHH:mm" / "YYYY-MM-DDTHH:mm:ss" as IST.
 */
export function parseISTDate(value: string | Date): Date {
  if (value instanceof Date) return value;
  const trimmed = String(value).trim();
  // Already has explicit timezone designator (Z or ±HH:MM / ±HHMM)
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  // Bare datetime-local string like "2026-12-25T18:30" or "2026-12-25T18:30:00"
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(trimmed)) {
    const withSeconds = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
    const parsed = new Date(`${withSeconds}+05:30`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const fallback = new Date(trimmed);
  return fallback;
}

/**
 * Format a Date as a readable Asia/Kolkata timestamp string.
 */
export function formatIST(date: Date | string | null | undefined): string | null {
  if (!date) return null;
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(d) + ' IST';
}

/**
 * Compute authoritative effective status of a competition.
 * Respects manual ENDED and ARCHIVED states persisted in the database as well as start/end timestamps.
 */
export function computeEffectiveStatus(
  comp: {
    status?: string | null;
    isArchived?: boolean;
    isPractice?: boolean;
    startTime: Date;
    endTime: Date;
  },
  now: Date = new Date()
): EffectiveCompetitionStatus {
  if (comp.isArchived || comp.status === 'ARCHIVED') {
    return 'ARCHIVED';
  }
  if (comp.status === 'ENDED') {
    return 'ENDED';
  }
  if (comp.isPractice) {
    return now < comp.startTime ? 'UPCOMING' : 'ACTIVE';
  }
  if (now >= comp.endTime) {
    return 'ENDED';
  }
  if (now < comp.startTime) {
    return 'UPCOMING';
  }
  return 'ACTIVE';
}

export function isCompetitionEnded(
  comp: {
    status?: string | null;
    isArchived?: boolean;
    isPractice?: boolean;
    startTime: Date;
    endTime: Date;
  },
  now: Date = new Date()
): boolean {
  const effective = computeEffectiveStatus(comp, now);
  return effective === 'ENDED' || effective === 'ARCHIVED';
}

/**
 * Synchronize persisted competition statuses in the database against the current time.
 * Never overrides manually ENDED or ARCHIVED competitions back to ACTIVE.
 */
export async function syncCompetitionStatuses(): Promise<void> {
  const now = new Date();

  try {
    // 1. Automatically transition non-practice competitions whose endTime has passed to ENDED
    await prisma.competition.updateMany({
      where: {
        isArchived: false,
        isPractice: false,
        status: { in: ['UPCOMING', 'ACTIVE'] },
        endTime: { lte: now }
      },
      data: {
        status: 'ENDED',
        endedAt: now
      }
    });

    // 2. Automatically transition UPCOMING competitions whose startTime has arrived to ACTIVE
    await prisma.competition.updateMany({
      where: {
        isArchived: false,
        status: 'UPCOMING',
        startTime: { lte: now },
        OR: [
          { isPractice: true },
          { endTime: { gt: now } }
        ]
      },
      data: {
        status: 'ACTIVE'
      }
    });
  } catch (err) {
    console.error('[syncCompetitionStatuses] Error syncing event statuses:', err);
  }
}

/**
 * Sync and return fresh status for a single competition record.
 */
export async function syncSingleCompetitionStatus<
  T extends {
    id: string;
    status: string;
    isArchived: boolean;
    isPractice: boolean;
    startTime: Date;
    endTime: Date;
    endedAt: Date | null;
  }
>(comp: T): Promise<T> {
  const now = new Date();
  const effective = computeEffectiveStatus(comp, now);

  if (effective === 'ENDED' && comp.status !== 'ENDED' && !comp.isArchived) {
    const updated = await prisma.competition.update({
      where: { id: comp.id },
      data: {
        status: 'ENDED',
        endedAt: comp.endedAt || now
      }
    });
    return { ...comp, status: updated.status, endedAt: updated.endedAt };
  }

  if (effective === 'ACTIVE' && comp.status === 'UPCOMING' && !comp.isArchived) {
    const updated = await prisma.competition.update({
      where: { id: comp.id },
      data: { status: 'ACTIVE' }
    });
    return { ...comp, status: updated.status };
  }

  return comp;
}

/**
 * Fetch or lazily initialize default PlatformSetting row.
 */
export async function getOrCreatePlatformSettings() {
  let settings = await prisma.platformSetting.findUnique({ where: { id: 'default' } });
  if (!settings) {
    settings = await prisma.platformSetting.create({
      data: {
        id: 'default',
        platformName: 'CyberNove CTF',
        tagline: 'Think. Exploit. Capture. Conquer.',
        flagPrefix: 'CNCTF',
        flagFormat: 'CNCTF{...}',
        registrationOpen: true,
        competitionMode: false,
        leaderboardVisible: true,
        showParticipantNames: true,
        liveLeaderboardEnabled: true
      }
    });
  }
  return settings;
}

export interface CompetitionLeaderboardRow {
  rank: number;
  id: string;
  userId: string;
  fullName: string;
  username: string;
  avatar: string;
  teamName: string | null;
  solvesCount: number;
  totalPoints: number;
  firstBloods: number;
  lastSolveTime: Date | null;
  lastSolveTimeIST: string | null;
  registeredAt: Date | null;
}

/**
 * Build the event leaderboard including ALL registered participants (even with 0 points / 0 solves),
 * deduplicated by userId, and NEVER including account status / DISABLED labels in public mode.
 */
export async function buildCompetitionLeaderboard(
  competitionId: string,
  options: {
    showParticipantNames?: boolean;
    includeAdminFields?: boolean;
    search?: string;
  } = {}
): Promise<Array<CompetitionLeaderboardRow & { email?: string; isActive?: boolean; solvedChallenges?: any[] }>> {
  const { showParticipantNames = true, includeAdminFields = false, search } = options;

  const [registrations, solves] = await Promise.all([
    prisma.competitionRegistration.findMany({
      where: { competitionId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
            avatar: true,
            email: includeAdminFields,
            isActive: includeAdminFields,
            team: { select: { name: true } }
          }
        }
      },
      orderBy: { registeredAt: 'asc' }
    }),
    prisma.solve.findMany({
      where: { competitionId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
            avatar: true,
            email: includeAdminFields,
            isActive: includeAdminFields,
            team: { select: { name: true } }
          }
        },
        challenge: includeAdminFields
          ? { select: { id: true, title: true, category: true, difficulty: true, points: true } }
          : undefined
      },
      orderBy: { solvedAt: 'asc' }
    })
  ]);

  const userMap = new Map<
    string,
    {
      userId: string;
      fullName: string;
      username: string;
      avatar: string;
      teamName: string | null;
      totalPoints: number;
      solvesCount: number;
      firstBloods: number;
      lastSolveTime: Date | null;
      registeredAt: Date | null;
      email?: string;
      isActive?: boolean;
      solvedChallenges?: any[];
    }
  >();

  // 1. Seed ALL registered participants first (score = 0, solves = 0)
  for (const reg of registrations) {
    if (!userMap.has(reg.userId)) {
      userMap.set(reg.userId, {
        userId: reg.userId,
        fullName: reg.user.fullName || reg.user.username,
        username: reg.user.username,
        avatar: reg.user.avatar,
        teamName: reg.user.team?.name || 'Independent',
        totalPoints: 0,
        solvesCount: 0,
        firstBloods: 0,
        lastSolveTime: null,
        registeredAt: reg.registeredAt,
        ...(includeAdminFields
          ? {
              email: reg.user.email,
              isActive: reg.user.isActive,
              solvedChallenges: []
            }
          : {})
      });
    }
  }

  // 2. Accumulate solves (deduplicated; also includes any solver missing registration row)
  for (const solve of solves) {
    if (!userMap.has(solve.userId)) {
      userMap.set(solve.userId, {
        userId: solve.userId,
        fullName: solve.user.fullName || solve.user.username,
        username: solve.user.username,
        avatar: solve.user.avatar,
        teamName: solve.user.team?.name || 'Independent',
        totalPoints: 0,
        solvesCount: 0,
        firstBloods: 0,
        lastSolveTime: null,
        registeredAt: null,
        ...(includeAdminFields
          ? {
              email: solve.user.email,
              isActive: solve.user.isActive,
              solvedChallenges: []
            }
          : {})
      });
    }

    const entry = userMap.get(solve.userId)!;
    entry.totalPoints += solve.pointsAwarded;
    entry.solvesCount += 1;
    if (solve.isFirstBlood) {
      entry.firstBloods += 1;
    }
    if (!entry.lastSolveTime || solve.solvedAt > entry.lastSolveTime) {
      entry.lastSolveTime = solve.solvedAt;
    }
    if (includeAdminFields && entry.solvedChallenges && (solve as any).challenge) {
      entry.solvedChallenges.push({
        challengeId: solve.challengeId,
        title: (solve as any).challenge.title,
        category: (solve as any).challenge.category,
        difficulty: (solve as any).challenge.difficulty,
        pointsAwarded: solve.pointsAwarded,
        isFirstBlood: solve.isFirstBlood,
        solvedAt: solve.solvedAt
      });
    }
  }

  // 3. Sort: highest score DESC, earliest last solve ASC, earliest registration ASC, username ASC
  const sorted = Array.from(userMap.values()).sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) {
      return b.totalPoints - a.totalPoints;
    }
    if (a.lastSolveTime && b.lastSolveTime) {
      const diff = a.lastSolveTime.getTime() - b.lastSolveTime.getTime();
      if (diff !== 0) return diff;
    } else if (a.lastSolveTime) {
      return -1;
    } else if (b.lastSolveTime) {
      return 1;
    }
    if (a.registeredAt && b.registeredAt) {
      const regDiff = a.registeredAt.getTime() - b.registeredAt.getTime();
      if (regDiff !== 0) return regDiff;
    }
    return a.username.localeCompare(b.username);
  });

  let ranked = sorted.map((entry, idx) => {
    const maskedName = showParticipantNames ? entry.fullName : `Participant #${idx + 1}`;
    const maskedUsername = showParticipantNames ? entry.username : `hidden_${idx + 1}`;

    return {
      rank: idx + 1,
      id: includeAdminFields || showParticipantNames ? entry.userId : `masked_${idx + 1}`,
      userId: includeAdminFields || showParticipantNames ? entry.userId : `masked_${idx + 1}`,
      fullName: includeAdminFields ? entry.fullName : maskedName,
      username: includeAdminFields ? entry.username : maskedUsername,
      avatar: includeAdminFields || showParticipantNames ? entry.avatar : '/avatars/cyber-1.svg',
      teamName: includeAdminFields || showParticipantNames ? entry.teamName : 'Hidden',
      solvesCount: entry.solvesCount,
      totalPoints: entry.totalPoints,
      firstBloods: entry.firstBloods,
      lastSolveTime: entry.lastSolveTime,
      lastSolveTimeIST: formatIST(entry.lastSolveTime),
      registeredAt: entry.registeredAt,
      ...(includeAdminFields
        ? {
            email: entry.email,
            isActive: entry.isActive,
            solvedChallenges: entry.solvedChallenges
          }
        : {})
    };
  });

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    ranked = ranked.filter(
      r =>
        r.username.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q)
    );
  }

  return ranked;
}
