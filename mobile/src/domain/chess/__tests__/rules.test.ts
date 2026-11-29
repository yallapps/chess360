import {
  buildPgn,
  evaluatePosition,
  hasMatingMaterial,
  isValidFen,
  legalTargets,
  parsePgn,
  parseUci,
  positionKey,
  START_FEN,
  tryMove,
} from '../rules';
import { replayUci } from '../replay';
import type { MoveInput, Square } from '../types';

/** Plays SAN-like coordinate moves ("e2e4") and returns all FENs. */
function play(uci: string[], from = START_FEN) {
  return replayUci(from, uci);
}

const m = (from: string, to: string, promotion?: MoveInput['promotion']): MoveInput => ({
  from: from as Square,
  to: to as Square,
  promotion,
});

describe('legal movement', () => {
  it('generates the 20 legal opening moves', () => {
    const squares = ['a2', 'b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'h2', 'b1', 'g1'] as Square[];
    const total = squares.reduce((n, sq) => n + legalTargets(START_FEN, sq).length, 0);
    expect(total).toBe(20);
  });

  it('rejects illegal moves and moves of the wrong side', () => {
    expect(tryMove(START_FEN, m('e2', 'e5'))).toBeNull();
    expect(tryMove(START_FEN, m('e7', 'e5'))).toBeNull();
    expect(tryMove(START_FEN, m('b1', 'b3'))).toBeNull();
  });

  it('forbids moving a pinned piece and leaving the king in check', () => {
    // Black bishop on b4 pins the white knight on c3 to the king on e1 (d2 is empty).
    const fen = 'rnbqk1nr/pppp1ppp/8/4p3/1b2P3/2N5/PPP2PPP/R1BQKBNR w KQkq - 0 4';
    expect(tryMove(fen, m('c3', 'd5'))).toBeNull();
    expect(legalTargets(fen, 'c3')).toHaveLength(0);
  });

  it('produces UCI notation compatible with the engine', () => {
    const played = tryMove(START_FEN, m('g1', 'f3'));
    expect(played?.uci).toBe('g1f3');
    expect(played?.san).toBe('Nf3');
  });

  it('parses UCI moves including promotions', () => {
    expect(parseUci('e7e8q')).toEqual({ from: 'e7', to: 'e8', promotion: 'q' });
    expect(parseUci('a2a4')).toEqual({ from: 'a2', to: 'a4', promotion: undefined });
    expect(parseUci('(none)')).toBeNull();
    expect(parseUci('e9e8')).toBeNull();
  });
});

describe('special moves', () => {
  it('castles on both sides when legal', () => {
    const fen = 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1';
    const short = tryMove(fen, m('e1', 'g1'));
    expect(short?.san).toBe('O-O');
    expect(short?.fen.split(' ')[0]).toBe('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R4RK1');
    const long = tryMove(fen, m('e1', 'c1'));
    expect(long?.san).toBe('O-O-O');
  });

  it('forbids castling through check, out of check, or without rights', () => {
    // Black rook on f8 attacks f1: white cannot castle short.
    expect(tryMove('5r1k/8/8/8/8/8/8/R3K2R w KQ - 0 1', m('e1', 'g1'))).toBeNull();
    // White king in check from e8 rook.
    expect(tryMove('4r2k/8/8/8/8/8/8/R3K2R w KQ - 0 1', m('e1', 'g1'))).toBeNull();
    // No castling rights.
    expect(tryMove('4k3/8/8/8/8/8/8/R3K2R w - - 0 1', m('e1', 'g1'))).toBeNull();
  });

  it('allows en passant only immediately after the double step', () => {
    const { fens } = play(['e2e4', 'a7a6', 'e4e5', 'd7d5']);
    const ep = tryMove(fens[fens.length - 1]!, m('e5', 'd6'));
    expect(ep?.san).toBe('exd6');
    expect(ep?.captured).toBe('p');
    expect(ep?.fen.split(' ')[0]).toBe('rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR');

    const later = play(['e2e4', 'a7a6', 'e4e5', 'd7d5', 'g1f3', 'h7h6']);
    expect(tryMove(later.fens[later.fens.length - 1]!, m('e5', 'd6'))).toBeNull();
  });

  it('promotes to the chosen piece, including under-promotion', () => {
    const fen = '8/P6k/8/8/8/8/8/K7 w - - 0 1';
    expect(legalTargets(fen, 'a7')).toEqual([{ to: 'a8', capture: false, promotion: true }]);
    expect(tryMove(fen, m('a7', 'a8', 'q'))?.san).toBe('a8=Q');
    expect(tryMove(fen, m('a7', 'a8', 'n'))?.san).toBe('a8=N');
    expect(tryMove(fen, m('a7', 'a8', 'n'))?.uci).toBe('a7a8n');
  });
});

describe('game termination', () => {
  it('detects checkmate (fool’s mate)', () => {
    const { fens } = play(['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    const status = evaluatePosition(fens);
    expect(status.inCheck).toBe(true);
    expect(status.outcome).toEqual({ result: '0-1', reason: 'checkmate', winner: 'b' });
  });

  it('detects stalemate', () => {
    const status = evaluatePosition(['7k/5Q2/6K1/8/8/8/8/8 b - - 0 1']);
    expect(status.outcome).toEqual({ result: '1/2-1/2', reason: 'stalemate', winner: null });
  });

  it('detects insufficient material', () => {
    expect(evaluatePosition(['8/8/4k3/8/8/3K4/8/8 w - - 0 1']).outcome?.reason).toBe('insufficient-material');
    expect(evaluatePosition(['8/8/4k3/8/8/3KB3/8/8 w - - 0 1']).outcome?.reason).toBe('insufficient-material');
    expect(evaluatePosition(['8/8/4k3/8/8/3KR3/8/8 w - - 0 1']).outcome).toBeNull();
  });

  it('offers a threefold-repetition claim, then ends automatically on fivefold', () => {
    const shuffle = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
    const three = play([...shuffle, ...shuffle]);
    const s3 = evaluatePosition(three.fens);
    expect(s3.outcome).toBeNull();
    expect(s3.claimableDraw).toBe('threefold-repetition');

    const five = play([...shuffle, ...shuffle, ...shuffle, ...shuffle]);
    expect(evaluatePosition(five.fens).outcome?.reason).toBe('fivefold-repetition');
  });

  it('offers a 50-move claim and ends automatically at 75 moves', () => {
    expect(evaluatePosition(['8/8/4k3/8/8/3KR3/8/8 w - - 100 80']).claimableDraw).toBe('fifty-move-rule');
    expect(evaluatePosition(['8/8/4k3/8/8/3KR3/8/8 w - - 99 80']).claimableDraw).toBeNull();
    expect(evaluatePosition(['8/8/4k3/8/8/3KR3/8/8 w - - 150 100']).outcome?.reason).toBe('seventy-five-move-rule');
  });

  it('gives checkmate precedence over the 75-move rule', () => {
    // Back-rank mate delivered on the 150th halfmove.
    const status = evaluatePosition(['R5k1/5ppp/8/8/8/8/8/6K1 b - - 150 120']);
    expect(status.outcome?.reason).toBe('checkmate');
  });

  it('ignores an en-passant square that cannot be used for repetition', () => {
    expect(positionKey('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1')).toBe(
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -',
    );
  });
});

describe('mating material (flag-fall adjudication)', () => {
  it('treats lone king, K+N and K+B as unable to mate', () => {
    expect(hasMatingMaterial('8/8/4k3/8/8/3K4/8/8 w - - 0 1', 'w')).toBe(false);
    expect(hasMatingMaterial('8/8/4k3/8/8/3KN3/8/8 w - - 0 1', 'w')).toBe(false);
    expect(hasMatingMaterial('8/8/4k3/8/8/3KB3/8/8 w - - 0 1', 'w')).toBe(false);
  });
  it('treats a pawn, rook or two minors as mating material', () => {
    expect(hasMatingMaterial('8/8/4k3/8/8/3KP3/8/8 w - - 0 1', 'w')).toBe(true);
    expect(hasMatingMaterial('8/8/4k3/8/8/2NKB3/8/8 w - - 0 1', 'w')).toBe(true);
  });
});

describe('FEN and PGN', () => {
  it('validates FEN strings', () => {
    expect(isValidFen(START_FEN).ok).toBe(true);
    expect(isValidFen('not a fen').ok).toBe(false);
    expect(isValidFen('8/8/8/8/8/8/8/8 w - - 0 1').ok).toBe(false); // no kings
  });

  it('round-trips a game through PGN', () => {
    const { moves } = play(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5']);
    const pgn = buildPgn(START_FEN, moves, { White: 'A', Black: 'B', Result: '*' });
    expect(pgn).toContain('1. e4 e5 2. Nf3 Nc6 3. Bb5');
    const parsed = parsePgn(pgn);
    expect(parsed.moves.map((x) => x.uci)).toEqual(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5']);
    expect(parsed.headers.White).toBe('A');
    expect(parsed.initialFen).toBe(START_FEN);
  });

  it('keeps a custom starting position in the PGN', () => {
    const fen = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';
    const { moves } = replayUci(fen, ['e2e4']);
    const pgn = buildPgn(fen, moves, { Result: '*' });
    expect(pgn).toContain('[FEN "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"]');
    expect(parsePgn(pgn).initialFen).toBe(fen);
  });

  it('reports invalid PGN with a readable error', () => {
    expect(() => parsePgn('1. e4 e5 2. Ke3')).toThrow(/Invalid PGN/);
  });

  it('refuses to replay a corrupted move list', () => {
    expect(() => replayUci(START_FEN, ['e2e4', 'e2e4'])).toThrow(/Illegal move "e2e4" at ply 2/);
  });
});
