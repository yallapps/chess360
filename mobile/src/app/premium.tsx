import { StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { Icon, type IconName } from '@/ui/components/Icon';
import { ScreenHeader } from '@/ui/components/ScreenHeader';
import { Badge, Card, Screen } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { spacing } from '@/ui/theme/tokens';

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'search', title: 'Deep analysis', body: 'Stronger, deeper engine reviews with best-line explanations.' },
  { icon: 'puzzle', title: 'Unlimited training', body: 'Unlimited puzzles and the complete lesson library.' },
  { icon: 'chart', title: 'Advanced statistics', body: 'Opening reports and progress over time.' },
];

/**
 * Premium preview. No purchase flow exists yet: payments will only be added
 * with server-side receipt validation (docs/ROADMAP.md, Phase 8).
 */
export default function Premium() {
  const { colors } = useTheme();
  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Chess360 Premium" />
      <View style={styles.hero}>
        <Icon name="crown" color={colors.accent} size={48} />
        <AppText variant="display" align="center">
          Premium
        </AppText>
        <Badge label="Not available yet" tone="warning" />
        <AppText color="textMuted" align="center">
          Everything you can do today is free. These are the features we plan to offer later.
        </AppText>
      </View>
      {FEATURES.map((f) => (
        <Card key={f.title} style={styles.row}>
          <Icon name={f.icon} color={colors.primary} size={26} />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{f.title}</AppText>
            <AppText variant="caption" color="textMuted">
              {f.body}
            </AppText>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
});
