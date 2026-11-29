import type { Color, DrawClaim, GameOutcome, TerminationReason } from '@/domain/chess/types';
import { getLevel } from '@/engine/difficulty';
import { getMessages } from '@/i18n';

export function describeReason(reason: TerminationReason): string {
  return getMessages().reasons[reason];
}

export function describeOutcome(outcome: GameOutcome): string {
  const o = getMessages().outcome;
  const who = outcome.winner === 'w' ? o.whiteWins : outcome.winner === 'b' ? o.blackWins : o.draw;
  return `${who} ${describeReason(outcome.reason)}`;
}

export function describeClaim(claim: DrawClaim): string {
  return getMessages().claims[claim];
}

export function colorName(color: Color): string {
  const c = getMessages().common;
  return color === 'w' ? c.white : c.black;
}

/** Localized name of a difficulty level. */
export function levelName(id: number): string {
  const level = getLevel(id);
  return getMessages().levels[level.id]?.name ?? level.name;
}

export function levelDescription(id: number): string {
  const level = getLevel(id);
  return getMessages().levels[level.id]?.description ?? level.description;
}

/**
 * Time-control labels are persisted with each game ("Untimed", "Imported",
 * "5 min", PGN TimeControl…); only the two words are translated at display time.
 */
export function displayTimeControl(label: string): string {
  const c = getMessages().common;
  if (label === 'Untimed') return c.untimed;
  if (label === 'Imported') return c.imported;
  return label;
}
