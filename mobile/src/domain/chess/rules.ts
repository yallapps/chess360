import { Chess, DEFAULT_POSITION, validateFen, type Move } from 'chess.js';

import type {
  Color,
  DrawClaim,
  GameOutcome,
  MoveInput,
  PlayedMove,
  PositionStatus,
  PromotionPiece,
  Square,
} from './types';

export const START_FEN = DEFAULT_POSITION;

export const opposite = (color: Color): Color => (color === 'w' ? 'b' : 'w');

/**
 * Identity of a position for repetition purposes: placement, side to move,
 * castling rights and en-passant square. chess.js only writes the en-passant
 * square when a capture is actually possible, which matches FIDE 9.2.2.
 */
export function positionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

function halfmoveClock(fen: string): number {
  return Number(fen.split(' ')[4] ?? '0');
}

export function isValidFen(fen: string): { ok: boolean; error?: string } {
  return validateFen(fen.trim());
}

function toPlayed(move: Move): PlayedMove {
  return {
    san: move.san,
    uci: move.lan,
    from: move.from,
    to: move.to,
    color: move.color,
    piece: move.piece,
    captured: move.captured,
    promotion: move.promotion,
    fen: move.after,
  };
}

/**
 * Plays a move on the given position. Returns null when the move is illegal.
 * chess.js signals illegal moves by throwing, which is an expected outcome
 * here rather than an error condition.
 */
export function tryMove(fen: string, input: MoveInput): PlayedMove | null {
  const chess = new Chess(fen);
  try {
    return toPlayed(chess.move({ from: input.from, to: input.to, promotion: input.promotion }));
  } catch {
    return null;
  }
}

export function parseUci(uci: string): MoveInput | null {
  const match = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(uci);
  if (!match) return null;
  return {
    from: match[1] as Square,
    to: match[2] as Square,
    promotion: match[3] as PromotionPiece | undefined,
  };
}

export interface LegalTarget {
  to: Square;
  capture: boolean;
  promotion: boolean;
}

export function legalTargets(fen: string, from: Square): LegalTarget[] {
  const chess = new Chess(fen);
  const seen = new Map<Square, LegalTarget>();
  for (const move of chess.moves({ square: from, verbose: true })) {
    // Promotions produce four moves to the same square; keep one target.
    if (!seen.has(move.to)) {
      seen.set(move.to, { to: move.to, capture: move.isCapture(), promotion: move.isPromotion() });
    }
  }
  return [...seen.values()];
}

export function pieceAt(fen: string, square: Square) {
  return new Chess(fen).get(square) ?? null;
}

export function turnOf(fen: string): Color {
  return fen.split(' ')[1] === 'b' ? 'b' : 'w';
}

export function findKing(fen: string, color: Color): Square | null {
  return new Chess(fen).findPiece({ type: 'k', color })[0] ?? null;
}

/**
 * Whether `color` still has material that could theoretically deliver mate.
 * Used for flag-fall adjudication (FIDE 6.9): if the side whose flag did NOT
 * fall cannot mate by any series of legal moves, the game is drawn.
 * This is the standard conservative approximation (lone king, K+N, K+B).
 */
export function hasMatingMaterial(fen: string, color: Color): boolean {
  const board = new Chess(fen).board().flat();
  const own = board.filter((p) => p !== null && p.color === color && p.type !== 'k');
  if (own.length === 0) return false;
  if (own.length === 1 && (own[0]!.type === 'n' || own[0]!.type === 'b')) return false;
  return true;
}

/**
 * Evaluates the current position of a game.
 * @param fens every position of the game in order, starting with the initial one.
 */
export function evaluatePosition(fens: readonly string[]): PositionStatus {
  const fen = fens[fens.length - 1] ?? START_FEN;
  const chess = new Chess(fen);
  const turn = chess.turn();
  const inCheck = chess.inCheck();

  const decisive = (reason: GameOutcome['reason']): GameOutcome =>
    reason === 'checkmate'
      ? { result: turn === 'w' ? '0-1' : '1-0', reason, winner: opposite(turn) }
      : { result: '1/2-1/2', reason, winner: null };

  if (chess.isCheckmate()) return { turn, inCheck, outcome: decisive('checkmate'), claimableDraw: null };
  if (chess.isStalemate()) return { turn, inCheck, outcome: decisive('stalemate'), claimableDraw: null };
  if (chess.isInsufficientMaterial()) {
    return { turn, inCheck, outcome: decisive('insufficient-material'), claimableDraw: null };
  }

  const key = positionKey(fen);
  const repetitions = fens.reduce((n, f) => (positionKey(f) === key ? n + 1 : n), 0);
  const halfmoves = halfmoveClock(fen);

  if (repetitions >= 5) return { turn, inCheck, outcome: decisive('fivefold-repetition'), claimableDraw: null };
  if (halfmoves >= 150) return { turn, inCheck, outcome: decisive('seventy-five-move-rule'), claimableDraw: null };

  let claimableDraw: DrawClaim | null = null;
  if (repetitions >= 3) claimableDraw = 'threefold-repetition';
  else if (halfmoves >= 100) claimableDraw = 'fifty-move-rule';

  return { turn, inCheck, outcome: null, claimableDraw };
}

export interface PgnHeaders {
  [tag: string]: string;
}

export function buildPgn(initialFen: string, moves: readonly PlayedMove[], headers: PgnHeaders): string {
  const chess = new Chess(initialFen);
  for (const [tag, value] of Object.entries(headers)) chess.setHeader(tag, value);
  if (initialFen !== START_FEN) {
    chess.setHeader('SetUp', '1');
    chess.setHeader('FEN', initialFen);
  }
  for (const m of moves) chess.move({ from: m.from, to: m.to, promotion: m.promotion });
  return chess.pgn();
}

export interface ParsedPgn {
  initialFen: string;
  moves: PlayedMove[];
  headers: Record<string, string>;
}

/** Parses a PGN. Throws an Error with a readable message when the PGN is invalid. */
export function parsePgn(pgn: string): ParsedPgn {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch (e) {
    throw new Error(`Invalid PGN: ${e instanceof Error ? e.message : String(e)}`);
  }
  const headers = chess.getHeaders();
  const history = chess.history({ verbose: true });
  const initialFen = history[0]?.before ?? headers.FEN ?? START_FEN;
  return { initialFen, moves: history.map(toPlayed), headers };
}
