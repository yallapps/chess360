import { Chess } from 'chess.js';
import { useCallback, useEffect, useRef, useState } from 'react';

import { remainingAt } from '@/domain/chess/clock';
import { parseUci } from '@/domain/chess/rules';
import type { MoveInput } from '@/domain/chess/types';
import { currentFen, type GameState } from '@/domain/game/gameState';
import { getLevel, moveTimeBudget } from '@/engine/difficulty';
import { EngineCancelledError } from '@/engine/EngineClient';
import { useEngine } from '@/engine/EngineProvider';
import { scoreToCentipawns, type EngineScore } from '@/engine/uci';
import { useGame } from '@/state/gameStore';

/** Minimum visible "thinking" time so instant replies at low levels don't feel abrupt. */
const MIN_REPLY_MS = 350;

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new EngineCancelledError());
    const t = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new EngineCancelledError());
    });
  });
}

function randomLegalMove(fen: string): MoveInput | null {
  const moves = new Chess(fen).moves({ verbose: true });
  const m = moves[Math.floor(Math.random() * moves.length)];
  return m ? { from: m.from, to: m.to, promotion: m.promotion as MoveInput['promotion'] } : null;
}

/**
 * Plays the engine's moves in a computer game. Each request is bound to the FEN
 * it was computed for; if the position changed (take-back, resign, new game)
 * the request is aborted and any late answer is discarded.
 */
export function useComputerOpponent(game: GameState | null) {
  const { client, status, error: engineError, restart } = useEngine();
  const move = useGame((s) => s.move);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  /** Last evaluation from the engine's point of view, keyed by the position it searched. */
  const lastEval = useRef<{ ply: number; score: EngineScore } | null>(null);

  const fen = game ? currentFen(game) : null;
  const engineColor = game?.config.mode === 'computer' ? (game.config.playerColor === 'w' ? 'b' : 'w') : null;
  const engineToMove = !!game && !game.outcome && engineColor !== null && game.status.turn === engineColor;

  useEffect(() => {
    if (!engineToMove || !game || !fen || !client || status !== 'ready') return;
    const controller = new AbortController();
    const { signal } = controller;
    const level = getLevel(game.config.level);
    const startedAt = Date.now();
    const ply = game.moves.length;
    setThinking(true);
    setError(null);

    const run = async () => {
      let choice: MoveInput | null;
      if (level.randomMoveRate > 0 && Math.random() < level.randomMoveRate) {
        choice = randomLegalMove(fen);
      } else {
        const tc = game.config.timeControl;
        const budget = moveTimeBudget(
          level,
          game.config.thinking,
          tc && game.clock ? { remainingMs: remainingAt(game.clock, engineColor!, Date.now()), incrementMs: tc.incrementMs } : undefined,
        );
        const result = await client.search({ fen, movetimeMs: budget, depth: level.depth, skill: level.skill, signal });
        if (result.score) lastEval.current = { ply, score: result.score };
        choice = result.bestmove ? parseUci(result.bestmove) : null;
      }
      const wait = MIN_REPLY_MS - (Date.now() - startedAt);
      if (wait > 0) await sleep(wait, signal);
      if (signal.aborted || !choice) return;

      // Guard against applying a move to a position that changed meanwhile.
      const latest = useGame.getState().game;
      if (!latest || latest.outcome || currentFen(latest) !== fen) return;
      if (!move(choice)) throw new Error(`Engine proposed an illegal move: ${JSON.stringify(choice)}`);
    };

    run()
      .catch((e: unknown) => {
        if (e instanceof EngineCancelledError) return;
        const err = e instanceof Error ? e : new Error(String(e));
        console.error('[opponent]', err);
        setError(err);
      })
      .finally(() => {
        if (!signal.aborted) setThinking(false);
      });

    return () => {
      controller.abort();
      setThinking(false);
    };
    // The effect is keyed on the position; `game` is read for its config at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engineToMove, fen, client, status]);

  /**
   * Decides on a draw offer from the human. The engine accepts when its last
   * evaluation is clearly worse for itself, or when the position is level and
   * the game is long. Without a recent evaluation (e.g. after a random move) it declines.
   */
  const respondToDrawOffer = useCallback((): boolean => {
    if (!game) return false;
    const evaluation = lastEval.current;
    if (!evaluation || game.moves.length - evaluation.ply > 2) return false;
    const cp = scoreToCentipawns(evaluation.score);
    return cp <= -150 || (Math.abs(cp) <= 30 && game.moves.length >= 60);
  }, [game]);

  const retry = useCallback(() => {
    setError(null);
    restart();
  }, [restart]);

  return {
    thinking,
    engineStatus: status,
    error: error ?? (status === 'error' ? engineError : null),
    retry,
    respondToDrawOffer,
  };
}
