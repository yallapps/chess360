import { Redirect } from 'expo-router';
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';

import { useT } from '@/i18n';
import { useSettings } from '@/state/settingsStore';
import { Icon, type IconName } from '@/ui/components/Icon';
import { useTheme } from '@/ui/theme/ThemeProvider';

const tabIcon =
  (name: IconName) =>
  ({ color }: { color: ColorValue }) => <Icon name={name} color={color} size={22} />;

export default function TabsLayout() {
  const hasOnboarded = useSettings((s) => s.hasOnboarded);
  const { colors } = useTheme();
  const t = useT();

  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontWeight: '600', fontSize: 11, lineHeight: 14 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.tabs.home, tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="learn" options={{ title: t.tabs.learn, tabBarIcon: tabIcon('puzzle') }} />
      <Tabs.Screen name="profile" options={{ title: t.tabs.profile, tabBarIcon: tabIcon('chart') }} />
      <Tabs.Screen name="settings" options={{ title: t.tabs.settings, tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
