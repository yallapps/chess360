import type { Color, PieceSymbol, PlayedMove } from './types';

export const PIECE_VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

const ORDER: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];

export interface MaterialSummary {
  /** Pieces captured BY each side (i.e. lost by the opponent), most valuable first. */
  capturedBy: Record<Color, PieceSymbol[]>;
  /** Material advantage of each side, counting promotions. Never negative. */
  advantage: Record<Color, number>;
}

export function summarizeMaterial(moves: readonly PlayedMove[]): MaterialSummary {
  const capturedBy: Record<Color, PieceSymbol[]> = { w: [], b: [] };
  const score: Record<Color, number> = { w: 0, b: 0 };

  for (const m of moves) {
    if (m.captured) {
      capturedBy[m.color].push(m.captured);
      score[m.color] += PIECE_VALUES[m.captured];
    }
    if (m.promotion) score[m.color] += PIECE_VALUES[m.promotion] - PIECE_VALUES.p;
  }

  const sort = (list: PieceSymbol[]) => list.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const diff = score.w - score.b;
  return {
    capturedBy: { w: sort(capturedBy.w), b: sort(capturedBy.b) },
    advantage: { w: Math.max(0, diff), b: Math.max(0, -diff) },
  };
}
