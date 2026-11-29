import { EngineCancelledError, EngineClient, type EngineTransport } from '../EngineClient';

/** Scripted UCI engine: records commands, replies on demand. */
class FakeEngine implements EngineTransport {
  sent: string[] = [];
  private listener: ((line: string) => void) | null = null;
  autoReply = true;

  send(command: string) {
    this.sent.push(command);
    if (!this.autoReply) return;
    if (command === 'uci') queueMicrotask(() => this.emit('id name Fake', 'uciok'));
    if (command === 'isready') queueMicrotask(() => this.emit('readyok'));
  }
  onLine(listener: (line: string) => void) {
    this.listener = listener;
    return () => {
      this.listener = null;
    };
  }
  emit(...lines: string[]) {
    lines.forEach((l) => this.listener?.(l));
  }
}

const FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

async function ready() {
  const t = new FakeEngine();
  const c = new EngineClient(t, () => 0);
  await c.init(1000);
  return { t, c };
}

describe('EngineClient', () => {
  it('initialises with uci / isready', async () => {
    const { t, c } = await ready();
    expect(c.status).toBe('ready');
    expect(t.sent).toEqual(['uci', 'setoption name Hash value 16', 'isready']);
  });

  it('fails initialisation on timeout', async () => {
    const t = new FakeEngine();
    t.autoReply = false;
    const c = new EngineClient(t);
    await expect(c.init(20)).rejects.toThrow(/did not respond/);
    expect(c.status).toBe('error');
  });

  it('sends skill, position and limits, and resolves with the best move and last score', async () => {
    const { t, c } = await ready();
    const infos: number[] = [];
    const p = c.search({ fen: FEN, movetimeMs: 500, depth: 8, skill: 5, onInfo: (i) => infos.push(i.depth) });
    expect(t.sent.slice(-3)).toEqual(['setoption name Skill Level value 5', `position fen ${FEN}`, 'go depth 8 movetime 500']);
    t.emit('info depth 1 score cp 20 pv e2e4', 'info depth 2 multipv 1 score cp 35 nodes 10 pv d2d4 d7d5', 'bestmove d2d4 ponder d7d5');
    await expect(p).resolves.toMatchObject({ bestmove: 'd2d4', score: { kind: 'cp', value: 35 }, depth: 2 });
    expect(infos).toEqual([1, 2]);
  });

  it('does not resend an unchanged skill level', async () => {
    const { t, c } = await ready();
    const p1 = c.search({ fen: FEN, depth: 1, skill: 3 });
    t.emit('bestmove e2e4');
    await p1;
    const before = t.sent.length;
    const p2 = c.search({ fen: FEN, depth: 1, skill: 3 });
    t.emit('bestmove e2e4');
    await p2;
    expect(t.sent.slice(before).some((s) => s.startsWith('setoption'))).toBe(false);
  });

  it('cancels a running search: sends stop and discards its late bestmove', async () => {
    const { t, c } = await ready();
    const ctrl = new AbortController();
    const stale = c.search({ fen: FEN, movetimeMs: 1000, signal: ctrl.signal });
    ctrl.abort();
    await expect(stale).rejects.toBeInstanceOf(EngineCancelledError);
    expect(t.sent[t.sent.length - 1]).toBe('stop');

    // A new search is issued before the stale bestmove arrives.
    const fresh = c.search({ fen: FEN, movetimeMs: 100 });
    t.emit('bestmove a2a3'); // answer to the cancelled search
    t.emit('info depth 5 score mate 2 pv h2h4', 'bestmove h2h4');
    await expect(fresh).resolves.toMatchObject({ bestmove: 'h2h4', score: { kind: 'mate', value: 2 } });
  });

  it('stops a queued search that was cancelled before it started', async () => {
    const { t, c } = await ready();
    const first = c.search({ fen: FEN, movetimeMs: 100 });
    const ctrl = new AbortController();
    const second = c.search({ fen: FEN, movetimeMs: 100, signal: ctrl.signal });
    ctrl.abort();
    await expect(second).rejects.toBeInstanceOf(EngineCancelledError);
    const stopsBefore = t.sent.filter((s) => s === 'stop').length;
    expect(stopsBefore).toBe(0); // the running search is not the cancelled one
    t.emit('bestmove e2e4');
    await expect(first).resolves.toMatchObject({ bestmove: 'e2e4' });
    expect(t.sent[t.sent.length - 1]).toBe('stop');
  });

  it('reports "(none)" as a null best move', async () => {
    const { t, c } = await ready();
    const p = c.search({ fen: FEN, depth: 1 });
    t.emit('bestmove (none)');
    await expect(p).resolves.toMatchObject({ bestmove: null });
  });

  it('refuses to search before initialisation', async () => {
    const c = new EngineClient(new FakeEngine());
    await expect(c.search({ fen: FEN, depth: 1 })).rejects.toThrow(/not ready/);
  });
});
