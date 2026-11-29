import type { Color, PieceSymbol, Square } from 'chess.js';

export type { Color, PieceSymbol, Square };

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

/** A move expressed in coordinates, as produced by the board or the engine. */
export interface MoveInput {
  from: Square;
  to: Square;
  promotion?: PromotionPiece;
}

/** A move that has been played and validated. */
export interface PlayedMove {
  san: string;
  /** Long algebraic notation understood by UCI engines, e.g. "e7e8q". */
  uci: string;
  from: Square;
  to: Square;
  color: Color;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  /** FEN after the move. */
  fen: string;
}

export type GameResult = '1-0' | '0-1' | '1/2-1/2';

export type TerminationReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient-material'
  | 'fivefold-repetition'
  | 'seventy-five-move-rule'
  | 'threefold-repetition'
  | 'fifty-move-rule'
  | 'draw-agreement'
  | 'resignation'
  | 'timeout'
  | 'timeout-vs-insufficient-material'
  /** Imported game whose termination is not recorded. */
  | 'unknown';

export interface GameOutcome {
  result: GameResult;
  reason: TerminationReason;
  /** Side that won, or null for a draw. */
  winner: Color | null;
}

/** Draws that a player may claim but that do not end the game automatically (FIDE 9.2 / 9.3). */
export type DrawClaim = 'threefold-repetition' | 'fifty-move-rule';

export interface PositionStatus {
  turn: Color;
  inCheck: boolean;
  /** Set when the position itself ends the game (mate, stalemate, automatic draws). */
  outcome: GameOutcome | null;
  claimableDraw: DrawClaim | null;
}
