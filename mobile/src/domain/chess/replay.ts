import { parseUci, tryMove } from './rules';
import type { PlayedMove } from './types';

/** Replays UCI moves from a position. Throws if a stored move is not legal (corrupted record). */
export function replayUci(initialFen: string, uciMoves: readonly string[]): { moves: PlayedMove[]; fens: string[] } {
  const moves: PlayedMove[] = [];
  const fens = [initialFen];
  for (const uci of uciMoves) {
    const input = parseUci(uci);
    const played = input ? tryMove(fens[fens.length - 1]!, input) : null;
    if (!played) throw new Error(`Illegal move "${uci}" at ply ${moves.length + 1}`);
    moves.push(played);
    fens.push(played.fen);
  }
  return { moves, fens };
}
