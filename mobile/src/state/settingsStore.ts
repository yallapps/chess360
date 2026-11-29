import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { ThinkingTime } from '@/engine/difficulty';
import type { Color } from '@/domain/chess/types';
import type { LanguagePreference } from '@/i18n';
import { appStorage } from './storage';

export type ThemePreference = 'system' | 'dark' | 'light';
export type PieceSetId = 'classic' | 'neo';
export type ColorChoice = Color | 'random';

export interface GamePreferences {
  level: number;
  colorChoice: ColorChoice;
  timeControlId: string | null;
  thinking: ThinkingTime;
  allowTakebacks: boolean;
}

export interface SettingsState {
  hasOnboarded: boolean;
  language: LanguagePreference;
  playerName: string;
  theme: ThemePreference;
  boardThemeId: string;
  pieceSet: PieceSetId;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  sounds: boolean;
  haptics: boolean;
  animations: boolean;
  lastGame: GamePreferences;
  set: (patch: Partial<Omit<SettingsState, 'set' | 'setLastGame'>>) => void;
  setLastGame: (patch: Partial<GamePreferences>) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      hasOnboarded: false,
      language: 'system',
      playerName: 'Player',
      theme: 'system',
      boardThemeId: 'nebula',
      pieceSet: 'classic',
      showCoordinates: true,
      showLegalMoves: true,
      sounds: true,
      haptics: true,
      animations: true,
      lastGame: { level: 3, colorChoice: 'w', timeControlId: null, thinking: 'normal', allowTakebacks: true },
      set: (patch) => set(patch),
      setLastGame: (patch) => set((s) => ({ lastGame: { ...s.lastGame, ...patch } })),
    }),
    {
      name: 'chess360.settings',
      version: 1,
      storage: appStorage,
      partialize: ({ set: _set, setLastGame: _setLastGame, ...rest }) => rest,
    },
  ),
);
