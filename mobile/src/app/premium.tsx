import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { AppText } from '@/ui/components/AppText';
import { Icon, type IconName } from '@/ui/components/Icon';
import { ScreenHeader } from '@/ui/components/ScreenHeader';
import { Badge, Card, Screen } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { spacing } from '@/ui/theme/tokens';

const FEATURE_ICONS: IconName[] = ['search', 'puzzle', 'chart'];

/**
 * Premium preview. No purchase flow exists yet: payments will only be added
 * with server-side receipt validation (docs/ROADMAP.md, Phase 8).
 */
export default function Premium() {
  const { colors } = useTheme();
  const t = useT();
  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={t.premium.header} />
      <View style={styles.hero}>
        <Icon name="crown" color={colors.accent} size={48} />
        <AppText variant="display" align="center">
          Premium
        </AppText>
        <Badge label={t.premium.notAvailable} tone="warning" />
        <AppText color="textMuted" align="center">
          {t.premium.intro}
        </AppText>
      </View>
      {t.premium.features.map((f, i) => (
        <Card key={f.title} style={styles.row}>
          <Icon name={FEATURE_ICONS[i] ?? 'sparkle'} color={colors.primary} size={26} />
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
