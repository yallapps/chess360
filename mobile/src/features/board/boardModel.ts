import type { Color, PieceSymbol, Square } from '@/domain/chess/types';

const FILES = 'abcdefgh';

export interface BoardPiece {
  square: Square;
  color: Color;
  type: PieceSymbol;
}

/** A piece with a stable identity across positions, used to animate moves. */
export interface TrackedPiece extends BoardPiece {
  id: string;
}

export function parseBoard(fen: string): BoardPiece[] {
  const placement = fen.split(' ')[0] ?? '';
  const pieces: BoardPiece[] = [];
  placement.split('/').forEach((row, r) => {
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        file += Number(ch);
        continue;
      }
      const square = `${FILES[file]}${8 - r}` as Square;
      const color: Color = ch === ch.toUpperCase() ? 'w' : 'b';
      pieces.push({ square, color, type: ch.toLowerCase() as PieceSymbol });
      file++;
    }
  });
  return pieces;
}

/** Column/row (0..7, top-left origin) of a square for a given orientation. */
export function squareToCell(square: Square, orientation: Color): { col: number; row: number } {
  const file = FILES.indexOf(square[0]!);
  const rank = Number(square[1]) - 1;
  return orientation === 'w' ? { col: file, row: 7 - rank } : { col: 7 - file, row: rank };
}

export function cellToSquare(col: number, row: number, orientation: Color): Square | null {
  if (col < 0 || col > 7 || row < 0 || row > 7) return null;
  const file = orientation === 'w' ? col : 7 - col;
  const rank = orientation === 'w' ? 7 - row : row;
  return `${FILES[file]}${rank + 1}` as Square;
}

export function pointToSquare(x: number, y: number, size: number, orientation: Color): Square | null {
  const cell = size / 8;
  return cellToSquare(Math.floor(x / cell), Math.floor(y / cell), orientation);
}

export function isLightSquare(square: Square): boolean {
  const file = FILES.indexOf(square[0]!);
  const rank = Number(square[1]) - 1;
  return (file + rank) % 2 === 1;
}

function distance(a: Square, b: Square): number {
  const df = FILES.indexOf(a[0]!) - FILES.indexOf(b[0]!);
  const dr = Number(a[1]) - Number(b[1]);
  return Math.abs(df) + Math.abs(dr);
}

/**
 * Assigns identities to the pieces of a new position by matching them against
 * the previous one: unchanged squares keep their id, then remaining pieces are
 * paired with the nearest previous piece of the same colour and type. This
 * animates normal moves, castling, en passant and take-backs; promoted pieces
 * appear with a fresh id.
 */
export function trackPieces(previous: readonly TrackedPiece[], next: readonly BoardPiece[], makeId: () => string): TrackedPiece[] {
  const result: (TrackedPiece | null)[] = next.map(() => null);
  const unused = new Set(previous);

  next.forEach((p, i) => {
    const same = previous.find((q) => unused.has(q) && q.square === p.square && q.color === p.color && q.type === p.type);
    if (same) {
      unused.delete(same);
      result[i] = { ...p, id: same.id };
    }
  });

  next.forEach((p, i) => {
    if (result[i]) return;
    let best: TrackedPiece | null = null;
    for (const q of unused) {
      if (q.color !== p.color || q.type !== p.type) continue;
      if (!best || distance(q.square, p.square) < distance(best.square, p.square)) best = q;
    }
    if (best) {
      unused.delete(best);
      result[i] = { ...p, id: best.id };
    } else {
      result[i] = { ...p, id: makeId() };
    }
  });

  return result as TrackedPiece[];
}
