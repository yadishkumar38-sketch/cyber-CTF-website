/**
 * Dynamic scoring and hint deduction calculations for CyberNove CTF
 */

export interface DynamicScoringParams {
  initialPoints: number;
  minPoints: number;
  decay: number;
  solveCount: number;
}

/**
 * Calculates current challenge value based on solve count
 * Formula inspired by CTFd dynamic decay
 */
export function calculateDynamicPoints({
  initialPoints,
  minPoints,
  decay,
  solveCount
}: DynamicScoringParams): number {
  if (solveCount <= 1) {
    return initialPoints;
  }

  // Polynomial decay curve
  const decayRate = Math.max(1, decay);
  const diff = initialPoints - minPoints;
  const decayFactor = Math.min(1, Math.log10(solveCount + 1) / Math.log10(decayRate + 1));
  const calculated = Math.round(initialPoints - diff * decayFactor);

  return Math.max(minPoints, calculated);
}

/**
 * Calculates net points for a player solve considering unlocked hint penalties
 */
export function calculateNetPoints(
  basePoints: number,
  hintPenalties: number,
  isFirstBlood: boolean = false
): number {
  const bonus = isFirstBlood ? 25 : 0; // First blood bonus
  const net = basePoints + bonus - hintPenalties;
  return Math.max(10, net); // Minimum guaranteed 10 pts for solving
}
