import { getMessages } from '@/i18n';
import { useCallback, useEffect, useRef, useState } from 'react';

import { evaluatePosition, turnOf } from '@/domain/chess/rules';
import { EngineCancelledError } from '@/engine/EngineClient';
import { useEngine } from '@/engine/EngineProvider';
import { scoreForWhite, scoreToCentipawns, type EngineScore } from '@/engine/uci';

export interface PositionEval {
  /** White's point of view, centipawns (mates mapped to ±~10000). */
  cp: number;
  score: EngineScore | null;
  bestmove: string | null;
}

export type AnalysisState =
  | { phase: 'idle' }
  | { phase: 'running'; done: number; total: number }
  | { phase: 'done' }
  | { phase: 'error'; message: string };

const ANALYSIS_DEPTH = 12;

/**
 * Evaluates every position of a game with Stockfish at full strength, one
 * after the other. Results stream in so the UI updates progressively.
 */
export function useGameAnalysis(fens: readonly string[]) {
  const { client, status } = useEngine();
  const [state, setState] = useState<AnalysisState>({ phase: 'idle' });
  const [evals, setEvals] = useState<(PositionEval | null)[]>(() => fens.map(() => null));
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const start = useCallback(async () => {
    if (!client || status !== 'ready') {
      setState({ phase: 'error', message: getMessages().review.notReady });
      return;
    }
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    const results: (PositionEval | null)[] = fens.map(() => null);
    setEvals([...results]);
    setState({ phase: 'running', done: 0, total: fens.length });

    try {
      for (let i = 0; i < fens.length; i++) {
        const fen = fens[i]!;
        const terminal = evaluatePosition([fen]).outcome;
        if (terminal) {
          // Mate: the side to move has lost. Other terminal positions are draws.
          const cp = terminal.reason === 'checkmate' ? (turnOf(fen) === 'w' ? -10_000 : 10_000) : 0;
          results[i] = { cp, score: null, bestmove: null };
        } else {
          const r = await client.search({ fen, depth: ANALYSIS_DEPTH, skill: 20, signal: ctrl.signal });
          const white = r.score ? scoreForWhite(r.score, turnOf(fen)) : null;
          results[i] = { cp: white ? scoreToCentipawns(white) : 0, score: white, bestmove: r.bestmove };
        }
        if (ctrl.signal.aborted) return;
        setEvals([...results]);
        setState({ phase: 'running', done: i + 1, total: fens.length });
      }
      setState({ phase: 'done' });
    } catch (e) {
      if (e instanceof EngineCancelledError) return;
      console.error('[analysis]', e);
      setState({ phase: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  }, [client, status, fens]);

  const cancel = useCallback(() => {
    controller.current?.abort();
    setState({ phase: 'idle' });
  }, []);

  return { state, evals, start, cancel, engineReady: status === 'ready' };
}
