import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { MoveInput } from '@/domain/chess/types';
import {
  agreeDraw,
  applyMove,
  checkFlag,
  claimDraw,
  createGame,
  pauseGameClock,
  resign,
  resumeGameClock,
  takeBack,
  type GameConfig,
  type GameState,
} from '@/domain/game/gameState';
import { archiveFromGame, useHistory } from './historyStore';
import { useSettings } from './settingsStore';
import { appStorage, makeId } from './storage';

interface GameStore {
  game: GameState | null;
  start: (config: GameConfig) => GameState;
  /** Returns true if the move was legal and applied. */
  move: (input: MoveInput) => boolean;
  tick: () => void;
  resign: () => void;
  agreeDraw: () => void;
  claimDraw: () => void;
  takeBack: () => void;
  pause: () => void;
  resume: () => void;
  discard: () => void;
}

/** Saves a finished game to history exactly once. */
function archiveIfFinished(prev: GameState | null, next: GameState): void {
  if (!next.outcome || prev?.outcome) return;
  const archived = archiveFromGame(next, useSettings.getState().playerName);
  if (archived) useHistory.getState().add(archived);
}

export const useGame = create<GameStore>()(
  persist(
    (set, get) => {
      const update = (fn: (g: GameState, now: number) => GameState | null): boolean => {
        const prev = get().game;
        if (!prev) return false;
        const next = fn(prev, Date.now());
        if (!next || next === prev) return false;
        set({ game: next });
        archiveIfFinished(prev, next);
        return true;
      };

      return {
        game: null,
        start: (config) => {
          const game = createGame(config, makeId(), Date.now());
          set({ game });
          return game;
        },
        move: (input) => update((g, now) => applyMove(g, input, now)),
        tick: () => {
          update((g, now) => checkFlag(g, now));
        },
        resign: () => {
          update((g, now) => {
            // In local games the side to move resigns; otherwise the human does.
            const color = g.config.mode === 'local' ? g.status.turn : g.config.playerColor;
            return resign(g, color, now);
          });
        },
        agreeDraw: () => {
          update((g, now) => agreeDraw(g, now));
        },
        claimDraw: () => {
          update((g, now) => claimDraw(g, now));
        },
        takeBack: () => {
          update((g) => takeBack(g));
        },
        pause: () => {
          update((g, now) => pauseGameClock(g, now));
        },
        resume: () => {
          update((g, now) => resumeGameClock(g, now));
        },
        discard: () => set({ game: null }),
      };
    },
    {
      name: 'chess360.activeGame',
      version: 1,
      storage: appStorage,
      partialize: (s) => ({ game: s.game }),
      // A game restored from storage resumes with a paused clock: time spent
      // while the app was closed is never charged to either player.
      merge: (persisted, current) => {
        const saved = (persisted as { game?: GameState | null } | undefined)?.game ?? null;
        const game = saved ? pauseGameClock(saved, saved.clock?.startedAt ?? Date.now()) : null;
        return { ...current, game };
      },
    },
  ),
);
