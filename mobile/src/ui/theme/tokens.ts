export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 } as const;

export const typography = {
  display: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.8 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '700', letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  overline: { fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase' },
  mono: { fontSize: 22, lineHeight: 26, fontWeight: '700', fontVariant: ['tabular-nums'] },
} as const;

export type TypographyVariant = keyof typeof typography;

export interface Palette {
  background: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  primary: string;
  primaryText: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
  overlay: string;
}

export const darkPalette: Palette = {
  background: '#070B18',
  surface: '#0E1528',
  surfaceRaised: '#152039',
  border: '#22304F',
  text: '#EEF2FF',
  textMuted: '#9AA6C4',
  textFaint: '#5D6A8A',
  primary: '#22D3EE',
  primaryText: '#04121A',
  accent: '#8B5CF6',
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  overlay: 'rgba(3, 6, 14, 0.72)',
};

export const lightPalette: Palette = {
  background: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceRaised: '#EDF1F9',
  border: '#D9E0EE',
  text: '#0B1226',
  textMuted: '#4D5875',
  textFaint: '#8892AB',
  primary: '#0891B2',
  primaryText: '#FFFFFF',
  accent: '#7C3AED',
  success: '#059669',
  warning: '#B45309',
  danger: '#DC2626',
  overlay: 'rgba(11, 18, 38, 0.45)',
};

export interface BoardTheme {
  id: string;
  name: string;
  light: string;
  dark: string;
  /** Colour of light/dark coordinate labels (drawn on the opposite square colour). */
  coordOnLight: string;
  coordOnDark: string;
  lastMove: string;
  selected: string;
  hint: string;
  check: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: 'nebula',
    name: 'Nebula',
    light: '#C9D3EA',
    dark: '#5B6B9A',
    coordOnLight: '#5B6B9A',
    coordOnDark: '#C9D3EA',
    lastMove: 'rgba(34, 211, 238, 0.38)',
    selected: 'rgba(139, 92, 246, 0.55)',
    hint: 'rgba(7, 11, 24, 0.32)',
    check: 'rgba(248, 113, 113, 0.85)',
  },
  {
    id: 'walnut',
    name: 'Walnut',
    light: '#EED8B6',
    dark: '#AE7F5B',
    coordOnLight: '#AE7F5B',
    coordOnDark: '#EED8B6',
    lastMove: 'rgba(240, 200, 60, 0.45)',
    selected: 'rgba(120, 160, 60, 0.6)',
    hint: 'rgba(40, 25, 10, 0.3)',
    check: 'rgba(220, 38, 38, 0.8)',
  },
  {
    id: 'glacier',
    name: 'Glacier',
    light: '#E3EEF4',
    dark: '#7FA6BE',
    coordOnLight: '#7FA6BE',
    coordOnDark: '#E3EEF4',
    lastMove: 'rgba(56, 189, 248, 0.4)',
    selected: 'rgba(14, 116, 144, 0.5)',
    hint: 'rgba(8, 47, 73, 0.3)',
    check: 'rgba(225, 29, 72, 0.8)',
  },
  {
    id: 'tournament',
    name: 'Tournament',
    light: '#EBECD0',
    dark: '#739552',
    coordOnLight: '#739552',
    coordOnDark: '#EBECD0',
    lastMove: 'rgba(245, 246, 130, 0.6)',
    selected: 'rgba(186, 202, 68, 0.75)',
    hint: 'rgba(20, 40, 10, 0.28)',
    check: 'rgba(220, 38, 38, 0.8)',
  },
];

export function getBoardTheme(id: string): BoardTheme {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0]!;
}
