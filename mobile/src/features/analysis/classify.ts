import type { Color } from '@/domain/chess/types';

export type MoveQuality = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

/** Evaluations are clamped so that "mate in 3 vs mate in 5" is not counted as a huge loss. */
const CLAMP = 1000;

const clamp = (cp: number) => Math.max(-CLAMP, Math.min(CLAMP, cp));

/**
 * Classifies a move by centipawn loss for the mover.
 * @param before evaluation (White's point of view, centipawns) before the move
 * @param after  evaluation (White's point of view, centipawns) after the move
 * @param playedBest whether the move equals the engine's best move in the prior position
 */
export function classifyMove(before: number, after: number, mover: Color, playedBest: boolean): MoveQuality {
  if (playedBest) return 'best';
  const sign = mover === 'w' ? 1 : -1;
  const loss = clamp(before) * sign - clamp(after) * sign;
  if (loss >= 300) return 'blunder';
  if (loss >= 150) return 'mistake';
  if (loss >= 70) return 'inaccuracy';
  return 'good';
}

/** Maps a White-POV evaluation to the white share of an evaluation bar, in [0.03, 0.97]. */
export function evalBarShare(cp: number): number {
  const share = 1 / (1 + Math.exp(-cp / 250));
  return Math.min(0.97, Math.max(0.03, share));
}
