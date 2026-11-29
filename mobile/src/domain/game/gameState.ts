import {
  createClock,
  flagged,
  pauseClock,
  pressClock,
  startClock,
  type ClockState,
  type TimeControl,
} from '../chess/clock';
import { evaluatePosition, hasMatingMaterial, opposite, START_FEN, tryMove } from '../chess/rules';
import type { Color, GameOutcome, MoveInput, PlayedMove, PositionStatus } from '../chess/types';

export type GameMode = 'computer' | 'local';

export interface GameConfig {
  mode: GameMode;
  /** Side controlled by the human in computer games. White in local games. */
  playerColor: Color;
  /** Engine difficulty level id (see engine/difficulty.ts). Ignored for local games. */
  level: number;
  /** null for untimed games. */
  timeControl: TimeControl | null;
  /** Free-text label of the time control, e.g. "5 min". */
  timeControlLabel: string;
  allowTakebacks: boolean;
  /** Engine thinking-time preference. Ignored for local games. */
  thinking: 'fast' | 'normal' | 'deep';
  initialFen: string;
}

export interface GameState {
  id: string;
  config: GameConfig;
  createdAt: number;
  moves: PlayedMove[];
  /** fens[0] is the initial position; fens[i + 1] follows moves[i]. */
  fens: string[];
  clock: ClockState | null;
  status: PositionStatus;
  outcome: GameOutcome | null;
  endedAt: number | null;
}

export const DEFAULT_CONFIG: GameConfig = {
  mode: 'computer',
  playerColor: 'w',
  level: 3,
  timeControl: null,
  timeControlLabel: 'Untimed',
  allowTakebacks: true,
  thinking: 'normal',
  initialFen: START_FEN,
};

export function currentFen(game: GameState): string {
  return game.fens[game.fens.length - 1] ?? game.config.initialFen;
}

export function createGame(config: GameConfig, id: string, now: number): GameState {
  const fens = [config.initialFen];
  const status = evaluatePosition(fens);
  return {
    id,
    config,
    createdAt: now,
    moves: [],
    fens,
    clock: config.timeControl ? createClock(config.timeControl) : null,
    status,
    outcome: status.outcome,
    endedAt: status.outcome ? now : null,
  };
}

function finish(game: GameState, outcome: GameOutcome, now: number): GameState {
  return {
    ...game,
    outcome,
    endedAt: now,
    clock: game.clock ? pauseClock(game.clock, now) : null,
  };
}

/** Whether it is the human's turn to move (always true in local games). */
export function isHumanTurn(game: GameState): boolean {
  return game.config.mode === 'local' || game.status.turn === game.config.playerColor;
}

/**
 * Applies a move. Returns null if the game is over or the move is illegal.
 * The clock of the mover is stopped (with increment) and the opponent's started.
 */
export function applyMove(game: GameState, input: MoveInput, now: number): GameState | null {
  if (game.outcome) return null;
  if (game.clock && flagged(game.clock, now)) return null;

  const played = tryMove(currentFen(game), input);
  if (!played) return null;

  const fens = [...game.fens, played.fen];
  const status = evaluatePosition(fens);
  const tc = game.config.timeControl;
  const clock = game.clock && tc ? pressClock(game.clock, played.color, tc, now) : null;

  const next: GameState = { ...game, moves: [...game.moves, played], fens, status, clock };
  return status.outcome ? finish(next, status.outcome, now) : next;
}

/** Ends the game on time if a flag has fallen. Returns the same object otherwise. */
export function checkFlag(game: GameState, now: number): GameState {
  if (game.outcome || !game.clock) return game;
  const loser = flagged(game.clock, now);
  if (!loser) return game;
  const winner = opposite(loser);
  const outcome: GameOutcome = hasMatingMaterial(currentFen(game), winner)
    ? { result: winner === 'w' ? '1-0' : '0-1', reason: 'timeout', winner }
    : { result: '1/2-1/2', reason: 'timeout-vs-insufficient-material', winner: null };
  return finish(game, outcome, now);
}

export function resign(game: GameState, color: Color, now: number): GameState {
  if (game.outcome) return game;
  const winner = opposite(color);
  return finish(game, { result: winner === 'w' ? '1-0' : '0-1', reason: 'resignation', winner }, now);
}

export function agreeDraw(game: GameState, now: number): GameState {
  if (game.outcome) return game;
  return finish(game, { result: '1/2-1/2', reason: 'draw-agreement', winner: null }, now);
}

export function claimDraw(game: GameState, now: number): GameState {
  if (game.outcome || !game.status.claimableDraw) return game;
  return finish(game, { result: '1/2-1/2', reason: game.status.claimableDraw, winner: null }, now);
}

/**
 * Number of plies to take back so that it is the human's turn again:
 * one in local games, one or two against the computer.
 */
export function takebackPlies(game: GameState): number {
  if (game.config.mode === 'local') return game.moves.length > 0 ? 1 : 0;
  const last = game.moves[game.moves.length - 1];
  if (!last) return 0;
  const plies = last.color === game.config.playerColor ? 1 : 2;
  // The engine's first move (human playing Black) cannot be taken back alone.
  const lastHumanIndex = game.moves.length - plies;
  return game.moves[lastHumanIndex]?.color === game.config.playerColor ? plies : 0;
}

export function canTakeBack(game: GameState): boolean {
  return !game.outcome && game.config.allowTakebacks && game.config.timeControl === null && takebackPlies(game) > 0;
}

export function takeBack(game: GameState): GameState {
  if (!canTakeBack(game)) return game;
  const plies = takebackPlies(game);
  const moves = game.moves.slice(0, game.moves.length - plies);
  const fens = game.fens.slice(0, game.fens.length - plies);
  return { ...game, moves, fens, status: evaluatePosition(fens) };
}

export function pauseGameClock(game: GameState, now: number): GameState {
  if (!game.clock || game.clock.running === null) return game;
  return { ...game, clock: pauseClock(game.clock, now) };
}

/** Resumes the clock of the side to move, if the clock had been started. */
export function resumeGameClock(game: GameState, now: number): GameState {
  if (game.outcome || !game.clock || game.clock.running !== null || game.moves.length === 0) return game;
  return { ...game, clock: startClock(game.clock, game.status.turn, now) };
}
