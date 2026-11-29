import { parseBestMove, parseInfo, type EngineInfo, type EngineScore } from './uci';

/** Bidirectional line transport to a UCI engine (WebView, iframe, or fake). */
export interface EngineTransport {
  send(command: string): void;
  /** Registers the line listener. Returns an unsubscribe function. */
  onLine(listener: (line: string) => void): () => void;
}

export type EngineStatus = 'idle' | 'starting' | 'ready' | 'error';

export class EngineCancelledError extends Error {
  constructor() {
    super('Engine search cancelled');
    this.name = 'EngineCancelledError';
  }
}

export class EngineTimeoutError extends Error {
  constructor(what: string) {
    super(`Engine did not respond in time (${what})`);
    this.name = 'EngineTimeoutError';
  }
}

export interface SearchRequest {
  fen: string;
  movetimeMs?: number;
  depth?: number;
  skill?: number;
  signal?: AbortSignal;
  onInfo?: (info: EngineInfo) => void;
}

export interface SearchResult {
  /** UCI move, or null when the position has no legal move. */
  bestmove: string | null;
  /** Score of the deepest completed iteration, from the side to move's view. */
  score: EngineScore | null;
  depth: number;
  pv: string[];
  elapsedMs: number;
}

interface PendingSearch {
  request: SearchRequest;
  cancelled: boolean;
  last: EngineInfo | null;
  startedAt: number;
  resolve: (r: SearchResult) => void;
  reject: (e: Error) => void;
  cleanup: () => void;
}

/**
 * UCI client with strict request/response bookkeeping.
 *
 * Every "go" yields exactly one "bestmove", in order, so searches are tracked in
 * a FIFO queue. Cancelling a search sends "stop" and marks it cancelled; its
 * bestmove is still consumed from the queue but discarded, which guarantees a
 * stale result can never be applied to a newer position.
 */
export class EngineClient {
  private queue: PendingSearch[] = [];
  private readyWaiters: Array<() => void> = [];
  private currentSkill: number | null = null;
  private unsubscribe: (() => void) | null = null;
  status: EngineStatus = 'idle';

  constructor(
    private readonly transport: EngineTransport,
    private readonly now: () => number = () => Date.now(),
    private readonly searchTimeoutSlackMs = 15_000,
  ) {}

  async init(timeoutMs = 20_000): Promise<void> {
    this.status = 'starting';
    this.unsubscribe = this.transport.onLine((line) => this.handleLine(line));
    const uciOk = this.waitForLine((l) => l === 'uciok', timeoutMs, 'uci');
    this.transport.send('uci');
    try {
      await uciOk;
      this.transport.send('setoption name Hash value 16');
      await this.isReady(timeoutMs);
      this.status = 'ready';
    } catch (e) {
      this.status = 'error';
      throw e;
    }
  }

  newGame(): void {
    this.cancelAll();
    this.transport.send('ucinewgame');
  }

  isReady(timeoutMs = 10_000): Promise<void> {
    const p = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.readyWaiters = this.readyWaiters.filter((w) => w !== done);
        reject(new EngineTimeoutError('isready'));
      }, timeoutMs);
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      this.readyWaiters.push(done);
    });
    this.transport.send('isready');
    return p;
  }

  search(request: SearchRequest): Promise<SearchResult> {
    if (this.status !== 'ready') return Promise.reject(new Error(`Engine not ready (status: ${this.status})`));
    if (request.signal?.aborted) return Promise.reject(new EngineCancelledError());

    return new Promise<SearchResult>((resolve, reject) => {
      const budget = (request.movetimeMs ?? 0) + this.searchTimeoutSlackMs + (request.depth ? 30_000 : 0);
      const timer = setTimeout(() => {
        this.status = 'error';
        pending.cancelled = true;
        pending.cleanup();
        reject(new EngineTimeoutError('search'));
      }, budget);
      const onAbort = () => this.cancel(pending);
      request.signal?.addEventListener('abort', onAbort);

      const pending: PendingSearch = {
        request,
        cancelled: false,
        last: null,
        startedAt: this.now(),
        resolve,
        reject,
        cleanup: () => {
          clearTimeout(timer);
          request.signal?.removeEventListener('abort', onAbort);
        },
      };
      this.queue.push(pending);

      if (request.skill !== undefined && request.skill !== this.currentSkill) {
        this.transport.send(`setoption name Skill Level value ${request.skill}`);
        this.currentSkill = request.skill;
      }
      this.transport.send(`position fen ${request.fen}`);
      const limits = [
        request.depth !== undefined ? `depth ${request.depth}` : '',
        request.movetimeMs !== undefined ? `movetime ${request.movetimeMs}` : '',
      ].filter(Boolean);
      this.transport.send(`go ${limits.join(' ') || 'depth 10'}`);
    });
  }

  /** Cancels every outstanding search (e.g. on undo, new game, or screen exit). */
  cancelAll(): void {
    for (const p of this.queue) this.cancel(p);
  }

  dispose(): void {
    this.cancelAll();
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.status = 'idle';
  }

  private cancel(p: PendingSearch): void {
    if (p.cancelled) return;
    p.cancelled = true;
    p.cleanup();
    p.reject(new EngineCancelledError());
    // Only the search at the head of the queue is actually running.
    if (this.queue[0] === p) this.transport.send('stop');
  }

  private lineWaiters: Array<{ match: (l: string) => boolean; done: () => void }> = [];

  private waitForLine(match: (l: string) => boolean, timeoutMs: number, what: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const waiter = {
        match,
        done: () => {
          clearTimeout(timer);
          resolve();
        },
      };
      const timer = setTimeout(() => {
        this.lineWaiters = this.lineWaiters.filter((w) => w !== waiter);
        reject(new EngineTimeoutError(what));
      }, timeoutMs);
      this.lineWaiters.push(waiter);
    });
  }

  private handleLine(raw: string): void {
    const line = raw.trim();
    if (!line) return;

    for (const w of [...this.lineWaiters]) {
      if (w.match(line)) {
        this.lineWaiters = this.lineWaiters.filter((x) => x !== w);
        w.done();
      }
    }

    if (line === 'readyok') {
      const waiters = this.readyWaiters;
      this.readyWaiters = [];
      waiters.forEach((w) => w());
      return;
    }

    const head = this.queue[0];
    if (!head) return;

    const info = parseInfo(line);
    if (info) {
      if (info.multipv === 1 && info.score) {
        head.last = info;
        if (!head.cancelled) head.request.onInfo?.(info);
      }
      return;
    }

    const best = parseBestMove(line);
    if (best) {
      this.queue.shift();
      // A search queued behind the one that just finished may have been
      // cancelled before it started; stop it as soon as it is running.
      if (this.queue[0]?.cancelled) this.transport.send('stop');
      if (head.cancelled) return;
      head.cleanup();
      head.resolve({
        bestmove: best.bestmove,
        score: head.last?.score ?? null,
        depth: head.last?.depth ?? 0,
        pv: head.last?.pv ?? [],
        elapsedMs: this.now() - head.startedAt,
      });
    }
  }
}
