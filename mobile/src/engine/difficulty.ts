import type { GameConfig } from '@/domain/game/gameState';

/**
 * Engine difficulty levels.
 *
 * Strength is controlled with Stockfish's "Skill Level" option plus search
 * limits. The two lowest levels additionally play a share of uniformly random
 * legal moves so that complete beginners can win games.
 *
 * These levels have NOT been calibrated against human ratings; no Elo value is
 * claimed. Calibration is tracked in docs/ROADMAP.md.
 */
export interface DifficultyLevel {
  id: number;
  name: string;
  description: string;
  skill: number;
  /** Maximum search depth, if limited. */
  depth?: number;
  /** Base thinking time in ms before the thinking-time multiplier. */
  movetimeMs: number;
  /** Probability [0, 1] of playing a random legal move instead of searching. */
  randomMoveRate: number;
}

export const DIFFICULTY_LEVELS: DifficultyLevel[] = [
  { id: 1, name: 'Novice', description: 'Makes frequent mistakes. Ideal for first games.', skill: 0, depth: 1, movetimeMs: 100, randomMoveRate: 0.35 },
  { id: 2, name: 'Beginner', description: 'Knows the basics, still blunders.', skill: 0, depth: 2, movetimeMs: 150, randomMoveRate: 0.15 },
  { id: 3, name: 'Casual', description: 'Plays sensible moves, misses tactics.', skill: 3, depth: 4, movetimeMs: 250, randomMoveRate: 0 },
  { id: 4, name: 'Intermediate', description: 'Punishes obvious mistakes.', skill: 6, depth: 6, movetimeMs: 350, randomMoveRate: 0 },
  { id: 5, name: 'Club', description: 'Solid tactics and steady play.', skill: 10, depth: 9, movetimeMs: 500, randomMoveRate: 0 },
  { id: 6, name: 'Advanced', description: 'Strong positional understanding.', skill: 14, depth: 12, movetimeMs: 800, randomMoveRate: 0 },
  { id: 7, name: 'Expert', description: 'Very hard to beat.', skill: 18, movetimeMs: 1200, randomMoveRate: 0 },
  { id: 8, name: 'Maximum', description: 'Full engine strength within the time budget.', skill: 20, movetimeMs: 2000, randomMoveRate: 0 },
];

export type ThinkingTime = GameConfig['thinking'];

export const THINKING_TIME_FACTOR: Record<ThinkingTime, number> = { fast: 0.5, normal: 1, deep: 2.5 };

export function getLevel(id: number): DifficultyLevel {
  return DIFFICULTY_LEVELS.find((l) => l.id === id) ?? DIFFICULTY_LEVELS[2]!;
}

/**
 * Computes the time budget for one engine move. In timed games the engine
 * never spends more than ~1/25 of its remaining time plus most of its increment.
 */
export function moveTimeBudget(
  level: DifficultyLevel,
  thinking: ThinkingTime,
  clock?: { remainingMs: number; incrementMs: number },
): number {
  const wanted = level.movetimeMs * THINKING_TIME_FACTOR[thinking];
  if (!clock) return Math.round(wanted);
  const cap = clock.remainingMs / 25 + clock.incrementMs * 0.8;
  return Math.max(50, Math.round(Math.min(wanted, cap)));
}
