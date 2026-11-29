/** Engine score from the point of view of the side to move. */
export type EngineScore = { kind: 'cp'; value: number } | { kind: 'mate'; value: number };

export interface EngineInfo {
  depth: number;
  multipv: number;
  score: EngineScore | null;
  pv: string[];
}

export function parseInfo(line: string): EngineInfo | null {
  if (!line.startsWith('info ') || line.includes(' string ')) return null;
  const tokens = line.split(/\s+/);
  let depth = -1;
  let multipv = 1;
  let score: EngineScore | null = null;
  let pv: string[] = [];

  for (let i = 1; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === 'depth') depth = Number(tokens[++i]);
    else if (t === 'multipv') multipv = Number(tokens[++i]);
    else if (t === 'score') {
      const kind = tokens[++i];
      const value = Number(tokens[++i]);
      if ((kind === 'cp' || kind === 'mate') && Number.isFinite(value)) score = { kind, value };
      // Skip optional "lowerbound"/"upperbound" markers.
      if (tokens[i + 1] === 'lowerbound' || tokens[i + 1] === 'upperbound') i++;
    } else if (t === 'pv') {
      pv = tokens.slice(i + 1);
      break;
    }
  }
  if (depth < 0 || !Number.isFinite(depth)) return null;
  return { depth, multipv, score, pv };
}

/** Returns the best move in UCI notation, or null for "(none)" (no legal move). */
export function parseBestMove(line: string): { bestmove: string | null } | null {
  const match = /^bestmove\s+(\S+)/.exec(line);
  if (!match) return null;
  return { bestmove: match[1] === '(none)' ? null : match[1]! };
}

/** Converts a side-to-move score to White's point of view. */
export function scoreForWhite(score: EngineScore, sideToMove: 'w' | 'b'): EngineScore {
  return sideToMove === 'w' ? score : { kind: score.kind, value: -score.value };
}

/** Maps a score to centipawns, clamping mates to a large finite value. */
export function scoreToCentipawns(score: EngineScore): number {
  if (score.kind === 'cp') return score.value;
  // "mate 0" means the side to move is already mated.
  const sign = score.value > 0 ? 1 : -1;
  return sign * (10_000 - Math.min(Math.abs(score.value), 100) * 10);
}

export function formatScore(score: EngineScore): string {
  if (score.kind === 'mate') return `${score.value < 0 ? '-' : ''}M${Math.abs(score.value)}`;
  const pawns = score.value / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}
