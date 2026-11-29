import { summarizeMaterial } from '@/domain/chess/material';
import { replayUci } from '@/domain/chess/replay';
import { START_FEN } from '@/domain/chess/rules';
import { applyMove, createGame, DEFAULT_CONFIG, resign } from '@/domain/game/gameState';
import { classifyMove, evalBarShare } from '@/features/analysis/classify';
import { buildGameConfig } from '@/features/game/setup';
import { archiveFromGame, archiveFromPgn, computeStats, type ArchivedGame } from '../historyStore';

function archived(winner: 'w' | 'b' | null, level = 3, playerColor: 'w' | 'b' = 'w'): ArchivedGame {
  return {
    id: Math.random().toString(),
    mode: 'computer',
    playerColor,
    level,
    timeControlLabel: 'Untimed',
    initialFen: START_FEN,
    moves: [],
    sans: [],
    result: winner === 'w' ? '1-0' : winner === 'b' ? '0-1' : '1/2-1/2',
    reason: winner ? 'checkmate' : 'stalemate',
    winner,
    startedAt: 0,
    endedAt: 0,
    pgn: '',
  };
}

describe('statistics', () => {
  it('computes results, streaks and levels (most recent first)', () => {
    const games = [archived('w', 4), archived('w', 5), archived('b', 5), archived(null, 2), archived('w', 2)];
    const s = computeStats(games);
    expect(s).toMatchObject({ played: 5, wins: 3, losses: 1, draws: 1, currentStreak: 2, bestStreak: 2, highestLevelBeaten: 5 });
    expect(s.byLevel.map((l) => l.level)).toEqual([2, 4, 5]);
  });

  it('counts wins from the player’s side and ignores imported games', () => {
    const s = computeStats([archived('b', 3, 'b'), { ...archived('w'), source: 'imported' }]);
    expect(s.played).toBe(1);
    expect(s.wins).toBe(1);
  });
});

describe('archiving', () => {
  it('archives a finished game with a PGN', () => {
    let g = createGame(DEFAULT_CONFIG, 'id1', Date.UTC(2026, 0, 2));
    g = applyMove(g, { from: 'e2', to: 'e4' }, 1)!;
    expect(archiveFromGame(g, 'Ann')).toBeNull();
    g = resign(g, 'b', 2);
    const a = archiveFromGame(g, 'Ann')!;
    expect(a.moves).toEqual(['e2e4']);
    expect(a.pgn).toContain('[White "Ann"]');
    expect(a.pgn).toContain('[Result "1-0"]');
    expect(a.pgn).toContain('1. e4');
  });

  it('imports a PGN', () => {
    const a = archiveFromPgn('[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1', 'x', 0);
    expect(a.source).toBe('imported');
    expect(a.winner).toBe('b');
    expect(a.moves).toEqual(['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    expect(() => archiveFromPgn('', 'y', 0)).toThrow();
  });
});

describe('game setup', () => {
  it('resolves a random side and maps the time control', () => {
    const prefs = { level: 4, colorChoice: 'random' as const, timeControlId: '3+2', thinking: 'normal' as const, allowTakebacks: true };
    const c = buildGameConfig('computer', prefs, START_FEN, () => 0.9);
    expect(c.playerColor).toBe('b');
    expect(c.timeControl).toEqual({ initialMs: 180_000, incrementMs: 2_000 });
    expect(buildGameConfig('local', prefs, START_FEN, () => 0.9).playerColor).toBe('w');
  });
});

describe('material and analysis helpers', () => {
  it('summarises captures and material balance', () => {
    const { moves } = replayUci(START_FEN, ['e2e4', 'd7d5', 'e4d5', 'd8d5']);
    const s = summarizeMaterial(moves);
    expect(s.capturedBy.w).toEqual(['p']);
    expect(s.capturedBy.b).toEqual(['p']);
    expect(s.advantage).toEqual({ w: 0, b: 0 });
  });

  it('classifies moves by centipawn loss for the mover', () => {
    expect(classifyMove(50, 40, 'w', false)).toBe('good');
    expect(classifyMove(50, -60, 'w', false)).toBe('inaccuracy');
    expect(classifyMove(50, -400, 'w', false)).toBe('blunder');
    expect(classifyMove(-50, 200, 'b', false)).toBe('mistake');
    expect(classifyMove(0, -900, 'w', true)).toBe('best');
    expect(evalBarShare(0)).toBeCloseTo(0.5);
    expect(evalBarShare(10_000)).toBe(0.97);
  });
});
