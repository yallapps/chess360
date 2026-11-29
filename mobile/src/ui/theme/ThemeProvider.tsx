import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useSettings } from '@/state/settingsStore';
import { darkPalette, getBoardTheme, lightPalette, type BoardTheme, type Palette } from './tokens';

export interface Theme {
  scheme: 'dark' | 'light';
  colors: Palette;
  board: BoardTheme;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const preference = useSettings((s) => s.theme);
  const boardThemeId = useSettings((s) => s.boardThemeId);

  const value = useMemo<Theme>(() => {
    const scheme = preference === 'system' ? (system === 'light' ? 'light' : 'dark') : preference;
    return {
      scheme,
      colors: scheme === 'dark' ? darkPalette : lightPalette,
      board: getBoardTheme(boardThemeId),
    };
  }, [preference, system, boardThemeId]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
