import type { PieceSvgSet } from './types';

/**
 * "Neo": Chess360's own geometric piece set (original artwork, same licence as
 * the app). Drawn on a 45×45 grid like the classic set so both are interchangeable.
 */
interface Style {
  fill: string;
  stroke: string;
  accent: string;
}

const WHITE: Style = { fill: '#F6F8FF', stroke: '#141B33', accent: '#7C3AED' };
const BLACK: Style = { fill: '#1A2242', stroke: '#0A0F22', accent: '#22D3EE' };

const base = (s: Style, x = 11, w = 23) =>
  `<rect x="${x}" y="33" width="${w}" height="5" rx="2" fill="${s.fill}" stroke="${s.stroke}"/>`;

const shapes: Record<'k' | 'q' | 'r' | 'b' | 'n' | 'p', (s: Style) => string> = {
  p: (s) =>
    `<path d="M17.5 33 L19.8 21 H25.2 L27.5 33 Z" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<circle cx="22.5" cy="15.5" r="5.2" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<path d="M20.5 25 H24.5" stroke="${s.accent}" stroke-width="1.6"/>` +
    base(s, 14.5, 16),
  r: (s) =>
    `<path d="M13 8.5 H17.2 V12 H20.6 V8.5 H24.4 V12 H27.8 V8.5 H32 V16 H13 Z" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<path d="M15.2 16 H29.8 L28.8 33 H16.2 Z" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<path d="M17 20 H28 M17 29 H28" stroke="${s.accent}" stroke-width="1.6"/>` +
    base(s),
  b: (s) =>
    `<circle cx="22.5" cy="6.6" r="2.2" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<path d="M22.5 8.8 C29 13.5 30 20 27 25 H18 C15 20 16 13.5 22.5 8.8 Z" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<path d="M25.4 13.6 L21 18.5" stroke="${s.accent}" stroke-width="1.8"/>` +
    `<path d="M17 25 H28 V28 H17 Z" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<path d="M18 28 L16.6 33 H28.4 L27 28 Z" fill="${s.fill}" stroke="${s.stroke}"/>` +
    base(s),
  n: (s) =>
    `<path d="M14.5 33 L17.8 22.5 L12.3 21 L11.2 17.2 L18.8 10.6 L20.8 6.4 L23.6 9.6 C29.8 10.6 33.8 16.2 32.6 24.2 L31.2 33 Z" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<path d="M24.2 11.4 C28.4 13.4 30.4 18.2 29.8 24.6" stroke="${s.accent}" stroke-width="1.6" fill="none"/>` +
    `<circle cx="19.2" cy="14.6" r="1.3" fill="${s.accent}" stroke="none"/>` +
    base(s),
  q: (s) =>
    `<path d="M13.2 31 L10.5 14.5 L17 22 L22.5 11.5 L28 22 L34.5 14.5 L31.8 31 Z" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<circle cx="10.5" cy="12.6" r="2.2" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<circle cx="22.5" cy="9.4" r="2.2" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<circle cx="34.5" cy="12.6" r="2.2" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<path d="M14.6 27 H30.4" stroke="${s.accent}" stroke-width="1.8"/>` +
    `<path d="M13.2 31 H31.8 V33 H13.2 Z" fill="${s.fill}" stroke="${s.stroke}"/>` +
    base(s),
  k: (s) =>
    `<path d="M22.5 5.5 V15 M18.8 9.2 H26.2" stroke="${s.stroke}" stroke-width="2.6"/>` +
    `<path d="M22.5 5.5 V15 M18.8 9.2 H26.2" stroke="${s.fill}" stroke-width="1"/>` +
    `<path d="M14 31 C11.8 24 13 17.8 18 17.8 C20.6 17.8 22.5 21 22.5 21 C22.5 21 24.4 17.8 27 17.8 C32 17.8 33.2 24 31 31 Z" fill="${s.fill}" stroke="${s.stroke}"/>` +
    `<path d="M15.2 27 H29.8" stroke="${s.accent}" stroke-width="1.8"/>` +
    `<path d="M14 31 H31 V33 H14 Z" fill="${s.fill}" stroke="${s.stroke}"/>` +
    base(s),
};

function svg(type: keyof typeof shapes, style: Style): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45">` +
    `<g stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${shapes[type](style)}</g></svg>`
  );
}

export const neoSet: PieceSvgSet = {
  wk: svg('k', WHITE),
  wq: svg('q', WHITE),
  wr: svg('r', WHITE),
  wb: svg('b', WHITE),
  wn: svg('n', WHITE),
  wp: svg('p', WHITE),
  bk: svg('k', BLACK),
  bq: svg('q', BLACK),
  br: svg('r', BLACK),
  bb: svg('b', BLACK),
  bn: svg('n', BLACK),
  bp: svg('p', BLACK),
};
