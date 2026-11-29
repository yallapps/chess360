import type { MoveInput, Square } from '@/domain/chess/types';
import {
  agreeDraw,
  applyMove,
  canTakeBack,
  checkFlag,
  claimDraw,
  createGame,
  currentFen,
  DEFAULT_CONFIG,
  resign,
  takeBack,
  type GameConfig,
  type GameState,
} from '../gameState';

const mv = (uci: string): MoveInput => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });

function playAll(game: GameState, ucis: string[], start = 0): GameState {
  return ucis.reduce((g, u, i) => {
    const next = applyMove(g, mv(u), start + i * 1000);
    if (!next) throw new Error(`move ${u} rejected`);
    return next;
  }, game);
}

const config = (patch: Partial<GameConfig> = {}): GameConfig => ({ ...DEFAULT_CONFIG, ...patch });

describe('game state', () => {
  it('applies legal moves and rejects illegal ones', () => {
    const g = createGame(config(), 'g1', 0);
    expect(applyMove(g, mv('e2e5'), 0)).toBeNull();
    const next = applyMove(g, mv('e2e4'), 0)!;
    expect(next.moves).toHaveLength(1);
    expect(next.fens).toHaveLength(2);
    expect(next.status.turn).toBe('b');
  });

  it('ends on checkmate and refuses further moves', () => {
    const g = playAll(createGame(config(), 'g', 0), ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    expect(g.outcome?.reason).toBe('checkmate');
    expect(g.endedAt).not.toBeNull();
    expect(applyMove(g, mv('a2a3'), 10_000)).toBeNull();
  });

  it('resigns for the given side', () => {
    const g = resign(createGame(config(), 'g', 0), 'w', 5);
    expect(g.outcome).toEqual({ result: '0-1', reason: 'resignation', winner: 'b' });
  });

  it('records a draw by agreement', () => {
    const g = agreeDraw(playAll(createGame(config(), 'g', 0), ['e2e4', 'e7e5']), 5);
    expect(g.outcome?.reason).toBe('draw-agreement');
  });

  it('only allows a draw claim when one is available', () => {
    const fresh = createGame(config(), 'g', 0);
    expect(claimDraw(fresh, 1)).toBe(fresh);
    const shuffle = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
    const rep = playAll(fresh, [...shuffle, ...shuffle]);
    expect(claimDraw(rep, 1).outcome?.reason).toBe('threefold-repetition');
  });

  describe('takebacks vs computer', () => {
    it('takes back the human move and the engine reply', () => {
      const g = playAll(createGame(config({ playerColor: 'w' }), 'g', 0), ['e2e4', 'e7e5']);
      expect(canTakeBack(g)).toBe(true);
      const back = takeBack(g);
      expect(back.moves).toHaveLength(0);
      expect(currentFen(back)).toBe(DEFAULT_CONFIG.initialFen);
    });

    it('takes back a single ply while the engine is thinking', () => {
      const g = playAll(createGame(config({ playerColor: 'w' }), 'g', 0), ['e2e4']);
      expect(takeBack(g).moves).toHaveLength(0);
    });

    it('cannot take back the engine’s opening move when playing Black', () => {
      const g = playAll(createGame(config({ playerColor: 'b' }), 'g', 0), ['e2e4']);
      expect(canTakeBack(g)).toBe(false);
    });

    it('is disabled in timed games and when takebacks are off', () => {
      const timed = playAll(createGame(config({ timeControl: { initialMs: 60_000, incrementMs: 0 } }), 'g', 0), ['e2e4', 'e7e5']);
      expect(canTakeBack(timed)).toBe(false);
      const off = playAll(createGame(config({ allowTakebacks: false }), 'g', 0), ['e2e4', 'e7e5']);
      expect(canTakeBack(off)).toBe(false);
    });
  });

  describe('clocks', () => {
    const timed = config({ timeControl: { initialMs: 10_000, incrementMs: 0 } });

    it('ends the game on time with a win for the opponent', () => {
      const g = playAll(createGame(timed, 'g', 0), ['e2e4']); // black clock starts at t=0
      expect(checkFlag(g, 9_999)).toBe(g);
      const flagged = checkFlag(g, 10_000);
      expect(flagged.outcome).toEqual({ result: '1-0', reason: 'timeout', winner: 'w' });
    });

    it('draws on time when the opponent cannot mate', () => {
      // Black's flag falls; White still has a pawn, so White wins on time.
      const lone = config({ timeControl: { initialMs: 10_000, incrementMs: 0 }, initialFen: 'r3k3/8/8/8/8/8/3P4/4K3 w - - 0 1' });
      const g = applyMove(createGame(lone, 'g', 0), mv('d2d3'), 0)!;
      expect(checkFlag(g, 10_000).outcome?.reason).toBe('timeout');

      const bare = config({ timeControl: { initialMs: 10_000, incrementMs: 0 }, initialFen: 'r3k3/8/8/8/8/8/8/4K3 w - - 0 1' });
      const g2 = applyMove(createGame(bare, 'g', 0), mv('e1d2'), 0)!;
      expect(checkFlag(g2, 10_000).outcome?.reason).toBe('timeout-vs-insufficient-material');
    });

    it('rejects a move made after the flag has fallen', () => {
      const g = playAll(createGame(timed, 'g', 0), ['e2e4']);
      expect(applyMove(g, mv('e7e5'), 11_000)).toBeNull();
    });
  });
});
