import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { AppText } from '@/ui/components/AppText';
import { Icon, type IconName } from '@/ui/components/Icon';
import { Badge, Card, Screen } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius, spacing } from '@/ui/theme/tokens';

/**
 * Daily puzzles and lessons are scheduled for Phase 5 (see docs/ROADMAP.md).
 * This screen is an explicit placeholder: nothing here pretends to work.
 */
export default function Learn() {
  const t = useT();
  return (
    <Screen>
      <AppText variant="title" accessibilityRole="header" style={styles.title}>
        {t.learn.title}
      </AppText>
      <Placeholder
        icon="puzzle"
        title={t.learn.puzzles}
        body={t.learn.puzzlesBody}
      />
      <Placeholder
        icon="book"
        title={t.learn.lessons}
        body={t.learn.lessonsBody}
      />
      <AppText variant="caption" color="textMuted" align="center">
        {t.learn.meanwhile}
      </AppText>
    </Screen>
  );
}

function Placeholder({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  const { colors } = useTheme();
  const t = useT();
  return (
    <Card>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: colors.surfaceRaised }]}>
          <Icon name={icon} color={colors.accent} size={26} />
        </View>
        <View style={styles.flex}>
          <AppText variant="heading">{title}</AppText>
          <Badge label={t.common.comingSoon} tone="warning" />
        </View>
      </View>
      <AppText color="textMuted">{body}</AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 52, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: spacing.xs },
});
