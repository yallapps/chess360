import type { DrawClaim, GameOutcome, TerminationReason } from '@/domain/chess/types';

const REASONS: Record<TerminationReason, string> = {
  checkmate: 'by checkmate',
  stalemate: 'by stalemate',
  'insufficient-material': 'by insufficient material',
  'fivefold-repetition': 'by fivefold repetition',
  'seventy-five-move-rule': 'by the 75-move rule',
  'threefold-repetition': 'by threefold repetition',
  'fifty-move-rule': 'by the 50-move rule',
  'draw-agreement': 'by agreement',
  resignation: 'by resignation',
  timeout: 'on time',
  'timeout-vs-insufficient-material': 'timeout vs insufficient material',
  unknown: '(imported game)',
};

export function describeReason(reason: TerminationReason): string {
  return REASONS[reason];
}

export function describeOutcome(outcome: GameOutcome): string {
  const who = outcome.winner === 'w' ? 'White wins' : outcome.winner === 'b' ? 'Black wins' : 'Draw';
  return `${who} ${describeReason(outcome.reason)}`;
}

export function describeClaim(claim: DrawClaim): string {
  return claim === 'threefold-repetition' ? 'Threefold repetition' : '50-move rule';
}
