import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { buildPgn, parsePgn } from '@/domain/chess/rules';
import type { Color, GameResult, TerminationReason } from '@/domain/chess/types';
import type { GameMode, GameState } from '@/domain/game/gameState';
import { appStorage } from './storage';

export interface ArchivedGame {
  id: string;
  /** 'imported' games come from a PGN and are excluded from statistics. */
  source?: 'played' | 'imported';
  mode: GameMode;
  playerColor: Color;
  level: number;
  timeControlLabel: string;
  initialFen: string;
  /** Moves in UCI notation; replayed through chess.js when reviewing. */
  moves: string[];
  sans: string[];
  /** '*' only for imported games without a recorded result. */
  result: GameResult | '*';
  reason: TerminationReason;
  winner: Color | null;
  startedAt: number;
  endedAt: number;
  pgn: string;
}

const MAX_GAMES = 300;

export function archiveFromGame(game: GameState, playerName: string): ArchivedGame | null {
  if (!game.outcome || game.endedAt === null) return null;
  const { config } = game;
  const engineName = `Stockfish (level ${config.level})`;
  const white = config.mode === 'local' ? 'White' : config.playerColor === 'w' ? playerName : engineName;
  const black = config.mode === 'local' ? 'Black' : config.playerColor === 'b' ? playerName : engineName;
  const date = new Date(game.createdAt);
  const pgn = buildPgn(config.initialFen, game.moves, {
    Event: config.mode === 'local' ? 'Chess360 local game' : 'Chess360 vs computer',
    Site: 'Chess360',
    Date: `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`,
    White: white,
    Black: black,
    Result: game.outcome.result,
    TimeControl: config.timeControl ? `${config.timeControl.initialMs / 1000}+${config.timeControl.incrementMs / 1000}` : '-',
    Termination: game.outcome.reason,
  });
  return {
    id: game.id,
    mode: config.mode,
    playerColor: config.playerColor,
    level: config.level,
    timeControlLabel: config.timeControlLabel,
    initialFen: config.initialFen,
    moves: game.moves.map((m) => m.uci),
    sans: game.moves.map((m) => m.san),
    result: game.outcome.result,
    reason: game.outcome.reason,
    winner: game.outcome.winner,
    startedAt: game.createdAt,
    endedAt: game.endedAt,
    pgn,
  };
}

/** Builds a history entry from a PGN. Throws with a readable message if the PGN is invalid. */
export function archiveFromPgn(pgn: string, id: string, now: number): ArchivedGame {
  const parsed = parsePgn(pgn);
  if (parsed.moves.length === 0) throw new Error('The PGN contains no moves.');
  const tag = parsed.headers.Result;
  const result: ArchivedGame['result'] = tag === '1-0' || tag === '0-1' || tag === '1/2-1/2' ? tag : '*';
  return {
    id,
    source: 'imported',
    mode: 'local',
    playerColor: 'w',
    level: 0,
    timeControlLabel: parsed.headers.TimeControl ?? 'Imported',
    initialFen: parsed.initialFen,
    moves: parsed.moves.map((m) => m.uci),
    sans: parsed.moves.map((m) => m.san),
    result,
    reason: 'unknown',
    winner: result === '1-0' ? 'w' : result === '0-1' ? 'b' : null,
    startedAt: now,
    endedAt: now,
    pgn: pgn.trim(),
  };
}

interface HistoryState {
  games: ArchivedGame[];
  add: (game: ArchivedGame) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export const useHistory = create<HistoryState>()(
  persist(
    (set) => ({
      games: [],
      add: (game) =>
        set((s) => ({ games: [game, ...s.games.filter((g) => g.id !== game.id)].slice(0, MAX_GAMES) })),
      remove: (id) => set((s) => ({ games: s.games.filter((g) => g.id !== id) })),
      clear: () => set({ games: [] }),
    }),
    { name: 'chess360.history', version: 1, storage: appStorage, partialize: (s) => ({ games: s.games }) },
  ),
);

export type PlayerResult = 'win' | 'loss' | 'draw';

export function playerResult(game: ArchivedGame): PlayerResult {
  if (game.winner === null) return 'draw';
  return game.winner === game.playerColor ? 'win' : 'loss';
}

export interface Stats {
  played: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  currentStreak: number;
  bestStreak: number;
  highestLevelBeaten: number | null;
  byLevel: Array<{ level: number; wins: number; losses: number; draws: number }>;
}

/** Statistics over games against the computer (local games have no "player" side). */
export function computeStats(games: readonly ArchivedGame[]): Stats {
  const vsComputer = games.filter((g) => g.mode === 'computer' && g.source !== 'imported');
  const byLevelMap = new Map<number, { level: number; wins: number; losses: number; draws: number }>();
  let wins = 0;
  let losses = 0;
  let draws = 0;
  let highest: number | null = null;

  for (const g of vsComputer) {
    const r = playerResult(g);
    const entry = byLevelMap.get(g.level) ?? { level: g.level, wins: 0, losses: 0, draws: 0 };
    if (r === 'win') {
      wins++;
      entry.wins++;
      highest = Math.max(highest ?? 0, g.level);
    } else if (r === 'loss') {
      losses++;
      entry.losses++;
    } else {
      draws++;
      entry.draws++;
    }
    byLevelMap.set(g.level, entry);
  }

  // Games are stored most recent first.
  let currentStreak = 0;
  for (const g of vsComputer) {
    if (playerResult(g) !== 'win') break;
    currentStreak++;
  }
  let bestStreak = 0;
  let run = 0;
  for (const g of vsComputer) {
    run = playerResult(g) === 'win' ? run + 1 : 0;
    bestStreak = Math.max(bestStreak, run);
  }

  const played = vsComputer.length;
  return {
    played,
    wins,
    losses,
    draws,
    winRate: played ? wins / played : 0,
    currentStreak,
    bestStreak,
    highestLevelBeaten: highest,
    byLevel: [...byLevelMap.values()].sort((a, b) => a.level - b.level),
  };
}
