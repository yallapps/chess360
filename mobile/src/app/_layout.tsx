import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider as NavigationTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { EngineProvider } from '@/engine/EngineProvider';
import { useGame } from '@/state/gameStore';
import { useHistory } from '@/state/historyStore';
import { useSettings } from '@/state/settingsStore';
import { ThemeProvider, useTheme } from '@/ui/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync().catch((e: unknown) => console.warn('[splash]', e));

/** Resolves once every persisted store has been read from storage. */
function useStoresHydrated(): boolean {
  const [hydrated, setHydrated] = useState(
    () => useSettings.persist.hasHydrated() && useGame.persist.hasHydrated() && useHistory.persist.hasHydrated(),
  );
  useEffect(() => {
    const check = () =>
      setHydrated(useSettings.persist.hasHydrated() && useGame.persist.hasHydrated() && useHistory.persist.hasHydrated());
    const unsubs = [useSettings, useGame, useHistory].map((s) => s.persist.onFinishHydration(check));
    check();
    return () => unsubs.forEach((u) => u());
  }, []);
  return hydrated;
}

function ThemedStack() {
  const { scheme, colors } = useTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return (
    <NavigationTheme
      value={{
        ...base,
        colors: { ...base.colors, background: colors.background, card: colors.surface, text: colors.text, border: colors.border, primary: colors.primary },
      }}
    >
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="play/setup" />
        <Stack.Screen name="play/game" options={{ gestureEnabled: false }} />
        <Stack.Screen name="games/index" />
        <Stack.Screen name="games/[id]" />
        <Stack.Screen name="premium" options={{ presentation: 'modal' }} />
      </Stack>
    </NavigationTheme>
  );
}

export default function RootLayout() {
  const hydrated = useStoresHydrated();

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync().catch((e: unknown) => console.warn('[splash]', e));
  }, [hydrated]);

  if (!hydrated) return null;

  return (
    <ThemeProvider>
      <EngineProvider>
        <ThemedStack />
      </EngineProvider>
    </ThemeProvider>
  );
}
