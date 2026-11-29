import { TIME_CONTROLS } from '@/domain/chess/clock';
import { START_FEN } from '@/domain/chess/rules';
import type { GameConfig, GameMode } from '@/domain/game/gameState';
import { getMessages } from '@/i18n';
import type { GamePreferences } from '@/state/settingsStore';

/** Display label (localized "Untimed"). The stored config keeps the English key. */
export function timeControlLabel(id: string | null): string {
  return TIME_CONTROLS.find((t) => t.id === id)?.label ?? getMessages().common.untimed;
}

/** Turns the saved game preferences into a concrete configuration (resolving "random" side). */
export function buildGameConfig(mode: GameMode, prefs: GamePreferences, initialFen: string = START_FEN, random = Math.random): GameConfig {
  const tc = TIME_CONTROLS.find((t) => t.id === prefs.timeControlId) ?? null;
  const playerColor = prefs.colorChoice === 'random' ? (random() < 0.5 ? 'w' : 'b') : prefs.colorChoice;
  return {
    mode,
    playerColor: mode === 'local' ? 'w' : playerColor,
    level: prefs.level,
    timeControl: tc ? { initialMs: tc.initialMs, incrementMs: tc.incrementMs } : null,
    timeControlLabel: tc?.label ?? 'Untimed',
    allowTakebacks: prefs.allowTakebacks,
    thinking: prefs.thinking,
    initialFen,
  };
}
