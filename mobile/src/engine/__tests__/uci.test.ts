import { moveTimeBudget, getLevel } from '../difficulty';
import { BufferedTransport, parseHostMessage } from '../BufferedTransport';
import { formatScore, parseBestMove, parseInfo, scoreForWhite, scoreToCentipawns } from '../uci';

describe('UCI parsing', () => {
  it('parses info lines', () => {
    expect(parseInfo('info depth 14 seldepth 23 multipv 1 score cp -32 nodes 47992 pv e7e5 g1f3')).toEqual({
      depth: 14,
      multipv: 1,
      score: { kind: 'cp', value: -32 },
      pv: ['e7e5', 'g1f3'],
    });
    expect(parseInfo('info depth 3 score mate -2 upperbound pv a1a2')?.score).toEqual({ kind: 'mate', value: -2 });
    expect(parseInfo('info string NNUE evaluation enabled')).toBeNull();
    expect(parseInfo('bestmove e2e4')).toBeNull();
  });

  it('parses bestmove lines', () => {
    expect(parseBestMove('bestmove e7e5 ponder g1f3')).toEqual({ bestmove: 'e7e5' });
    expect(parseBestMove('bestmove (none)')).toEqual({ bestmove: null });
    expect(parseBestMove('info depth 1')).toBeNull();
  });

  it('converts and formats scores', () => {
    expect(scoreForWhite({ kind: 'cp', value: 50 }, 'b')).toEqual({ kind: 'cp', value: -50 });
    expect(scoreToCentipawns({ kind: 'mate', value: 3 })).toBeGreaterThan(9000);
    expect(scoreToCentipawns({ kind: 'mate', value: -1 })).toBeLessThan(-9000);
    expect(scoreToCentipawns({ kind: 'mate', value: 0 })).toBeLessThan(-9000);
    expect(formatScore({ kind: 'cp', value: 135 })).toBe('+1.4');
    expect(formatScore({ kind: 'mate', value: -4 })).toBe('-M4');
  });
});

describe('difficulty', () => {
  it('scales thinking time and caps it by the clock', () => {
    const lvl = getLevel(8);
    expect(moveTimeBudget(lvl, 'normal')).toBe(2000);
    expect(moveTimeBudget(lvl, 'deep')).toBe(5000);
    expect(moveTimeBudget(lvl, 'normal', { remainingMs: 25_000, incrementMs: 0 })).toBe(1000);
    expect(moveTimeBudget(lvl, 'normal', { remainingMs: 100, incrementMs: 0 })).toBe(50);
  });
  it('falls back to a default level for unknown ids', () => {
    expect(getLevel(99).id).toBe(3);
  });
});

describe('host transport', () => {
  it('buffers commands until the host page is attached', () => {
    const t = new BufferedTransport();
    t.send('uci');
    t.send('isready');
    const sent: string[] = [];
    t.attach((c) => sent.push(c));
    t.send('go depth 1');
    expect(sent).toEqual(['uci', 'isready', 'go depth 1']);
  });

  it('parses only well-formed host messages', () => {
    expect(parseHostMessage('{"type":"line","line":"uciok"}')).toEqual({ type: 'line', line: 'uciok' });
    expect(parseHostMessage('{"type":"ready"}')).toEqual({ type: 'ready' });
    expect(parseHostMessage('garbage')).toBeNull();
    expect(parseHostMessage({ type: 'ready' })).toBeNull();
  });
});
