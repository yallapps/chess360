import { createClock, flagged, formatClock, pauseClock, pressClock, remainingAt, startClock } from '../clock';

const tc = { initialMs: 60_000, incrementMs: 2_000 };

describe('chess clock', () => {
  it('does not run before the first move', () => {
    const c = createClock(tc);
    expect(remainingAt(c, 'w', 999_999)).toBe(60_000);
    expect(flagged(c, 999_999)).toBeNull();
  });

  it('starts the opponent clock and grants no increment for the untimed first move', () => {
    const c = pressClock(createClock(tc), 'w', tc, 1_000);
    expect(c.running).toBe('b');
    expect(c.remainingMs.w).toBe(60_000);
    expect(remainingAt(c, 'b', 4_000)).toBe(57_000);
  });

  it('deducts thinking time and adds the increment after a timed move', () => {
    let c = pressClock(createClock(tc), 'w', tc, 0); // black to move, clock running
    c = pressClock(c, 'b', tc, 10_000); // black thought 10s
    expect(c.remainingMs.b).toBe(60_000 - 10_000 + 2_000);
    expect(c.running).toBe('w');
  });

  it('pauses and resumes without losing time', () => {
    let c = startClock(createClock(tc), 'w', 0);
    c = pauseClock(c, 5_000);
    expect(c.running).toBeNull();
    expect(remainingAt(c, 'w', 50_000)).toBe(55_000);
    c = startClock(c, 'w', 50_000);
    expect(remainingAt(c, 'w', 51_000)).toBe(54_000);
  });

  it('reports a flag fall and never goes negative', () => {
    const c = startClock(createClock(tc), 'b', 0);
    expect(flagged(c, 59_999)).toBeNull();
    expect(flagged(c, 60_000)).toBe('b');
    expect(remainingAt(c, 'b', 90_000)).toBe(0);
  });

  it('formats times', () => {
    expect(formatClock(600_000)).toBe('10:00');
    expect(formatClock(61_000)).toBe('1:01');
    expect(formatClock(3_725_000)).toBe('1:02:05');
    expect(formatClock(9_450)).toBe('0:09.4');
    expect(formatClock(-5)).toBe('0:00.0');
  });
});
