export type Role = 'PLAYER' | 'ADMIN';

export interface User {
  id: string;
  username: string;
  fullName?: string;
  email: string;
  role: Role;
  avatar: string;
  bio?: string;
  isVerified: boolean;
  isActive?: boolean;
  teamId?: string | null;
  team?: {
    id: string;
    name: string;
  } | null;
  totalPoints?: number;
  rank?: number;
  solvesCount?: number;
  solvedChallengeIds?: string[];
  unlockedHintIds?: string[];
  achievements?: Achievement[];
  createdAt: string;
}

export type ChallengeCategory =
  | 'Web Exploitation'
  | 'Cryptography'
  | 'Digital Forensics'
  | 'Reverse Engineering'
  | 'Binary Exploitation'
  | 'OSINT'
  | 'Steganography'
  | 'Miscellaneous'
  | 'Secure Coding';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'INSANE';

export interface Hint {
  id: string;
  order: number;
  penalty: number;
  isUnlocked?: boolean;
  content?: string | null;
}

export interface SolverInfo {
  username: string;
  avatar: string;
  pointsAwarded: number;
  isFirstBlood: boolean;
  solvedAt: string;
}

export interface Challenge {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: ChallengeCategory | string;
  difficulty: Difficulty;
  points: number;
  initialPoints?: number;
  solveCount: number;
  isSolved: boolean;
  author: string;
  flagFormat?: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  hasAttachment?: boolean;
  hintsCount?: number;
  hints?: Hint[];
  solvers?: SolverInfo[];
  firstBlood?: {
    username: string;
    avatar: string;
    solvedAt: string;
  } | null;
  competition?: {
    id: string;
    title: string;
    slug: string;
    startTime: string;
    endTime: string;
  } | null;
  createdAt: string;
}

export interface Competition {
  id: string;
  title: string;
  slug: string;
  description: string;
  rules?: string | null;
  bannerUrl?: string | null;
  startTime: string;
  endTime: string;
  startTimeIST?: string | null;
  endTimeIST?: string | null;
  endedAt?: string | null;
  isPractice: boolean;
  isArchived?: boolean;
  isEnded?: boolean;
  isRegistered?: boolean;
  registeredCount?: number;
  leaderboardVisible?: boolean;
  showParticipantNames?: boolean;
  liveLeaderboardEnabled?: boolean;
  status: 'UPCOMING' | 'ACTIVE' | 'ENDED' | 'COMPLETED' | 'ARCHIVED';
  effectiveStatus?: 'UPCOMING' | 'ACTIVE' | 'ENDED' | 'ARCHIVED';
  challengeCount: number;
  totalSolves: number;
  challenges?: Array<{
    id: string;
    slug: string;
    title: string;
    category: string;
    difficulty: Difficulty;
    points: number;
    solvesCount: number;
  }>;
  announcements?: Announcement[];
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: 'INFO' | 'WARNING' | 'URGENT';
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  id?: string;
  userId?: string;
  fullName?: string;
  username: string;
  avatar: string;
  bio?: string | null;
  teamName: string | null;
  totalPoints: number;
  solvesCount: number;
  firstBloods: number;
  lastSolveTime: string | null;
  lastSolveTimeIST?: string | null;
  joinedAt?: string;
  registeredAt?: string | null;
}

export interface Achievement {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: string;
}

export interface Submission {
  id: string;
  challengeTitle?: string;
  category?: string;
  difficulty?: string;
  isCorrect: boolean;
  pointsAwarded: number;
  isFirstBlood: boolean;
  submittedFlag: string;
  submittedAt: string;
}

export interface LandingStats {
  stats: {
    totalUsers: number;
    totalChallenges: number;
    totalSolves: number;
    competitionsCount: number;
    firstBloodAwarded: number;
  };
  categories: Array<{
    name: string;
    icon: string;
    desc: string;
  }>;
  featuredChallenges: Array<{
    id: string;
    slug: string;
    title: string;
    category: string;
    difficulty: Difficulty;
    points: number;
    solveCount: number;
  }>;
  recentSolves: Array<{
    username: string;
    avatar: string;
    challengeTitle: string;
    category: string;
    isFirstBlood: boolean;
    time: string;
  }>;
  topPlayers: LeaderboardEntry[];
  competitions: Competition[];
}
