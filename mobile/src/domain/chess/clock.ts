import type { Color } from './types';

export interface TimeControl {
  /** Initial time per side in milliseconds. */
  initialMs: number;
  /** Fischer increment added after each move, in milliseconds. */
  incrementMs: number;
}

export interface TimeControlPreset extends TimeControl {
  id: string;
  label: string;
  category: 'bullet' | 'blitz' | 'rapid' | 'classical';
}

const min = (m: number) => m * 60_000;
const sec = (s: number) => s * 1000;

export const TIME_CONTROLS: TimeControlPreset[] = [
  { id: '1+0', label: '1 min', category: 'bullet', initialMs: min(1), incrementMs: 0 },
  { id: '3+2', label: '3 | 2', category: 'blitz', initialMs: min(3), incrementMs: sec(2) },
  { id: '5+0', label: '5 min', category: 'blitz', initialMs: min(5), incrementMs: 0 },
  { id: '10+0', label: '10 min', category: 'rapid', initialMs: min(10), incrementMs: 0 },
  { id: '15+10', label: '15 | 10', category: 'rapid', initialMs: min(15), incrementMs: sec(10) },
  { id: '30+0', label: '30 min', category: 'classical', initialMs: min(30), incrementMs: 0 },
];

/**
 * Chess clock state. Time is derived from timestamps rather than decremented by
 * a timer, so it stays exact regardless of render or interval jitter.
 */
export interface ClockState {
  remainingMs: Record<Color, number>;
  /** Side whose clock is running, or null when paused / not started. */
  running: Color | null;
  /** Epoch ms at which the running side's clock was last (re)started. */
  startedAt: number | null;
}

export function createClock(tc: TimeControl): ClockState {
  return { remainingMs: { w: tc.initialMs, b: tc.initialMs }, running: null, startedAt: null };
}

export function remainingAt(clock: ClockState, color: Color, now: number): number {
  const base = clock.remainingMs[color];
  if (clock.running !== color || clock.startedAt === null) return base;
  return Math.max(0, base - (now - clock.startedAt));
}

export function startClock(clock: ClockState, color: Color, now: number): ClockState {
  return { ...clock, running: color, startedAt: now };
}

/** Stops the running clock, committing elapsed time. */
export function pauseClock(clock: ClockState, now: number): ClockState {
  if (clock.running === null) return clock;
  const color = clock.running;
  return {
    remainingMs: { ...clock.remainingMs, [color]: remainingAt(clock, color, now) },
    running: null,
    startedAt: null,
  };
}

/**
 * Called after `mover` completes a move: commits their elapsed time, adds the
 * increment and starts the opponent's clock.
 */
export function pressClock(clock: ClockState, mover: Color, tc: TimeControl, now: number): ClockState {
  const paused = pauseClock(clock, now);
  const next: Color = mover === 'w' ? 'b' : 'w';
  // Increment is only earned for a move made on a running clock.
  const earned = clock.running === mover ? tc.incrementMs : 0;
  return {
    remainingMs: { ...paused.remainingMs, [mover]: paused.remainingMs[mover] + earned },
    running: next,
    startedAt: now,
  };
}

/** Returns the side whose flag has fallen, if any. */
export function flagged(clock: ClockState, now: number): Color | null {
  if (clock.running === null) return null;
  return remainingAt(clock, clock.running, now) <= 0 ? clock.running : null;
}

export function formatClock(ms: number): string {
  const clamped = Math.max(0, ms);
  if (clamped < 10_000) {
    const tenths = Math.floor(clamped / 100);
    return `0:0${Math.floor(tenths / 10)}.${tenths % 10}`;
  }
  const totalSec = Math.ceil(clamped / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const ss = s.toString().padStart(2, '0');
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
