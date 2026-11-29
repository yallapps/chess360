import { StyleSheet, View } from 'react-native';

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
  return (
    <Screen>
      <AppText variant="title" accessibilityRole="header" style={styles.title}>
        Learn
      </AppText>
      <Placeholder
        icon="puzzle"
        title="Daily puzzles"
        body="A new tactical puzzle every day, verified by Stockfish, with hints and streaks."
      />
      <Placeholder
        icon="book"
        title="Chess lessons"
        body="Structured lessons from piece movement to endgame technique, with interactive exercises."
      />
      <AppText variant="caption" color="textMuted" align="center">
        Meanwhile, the review screen of any finished game can analyze your mistakes.
      </AppText>
    </Screen>
  );
}

function Placeholder({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  const { colors } = useTheme();
  return (
    <Card>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: colors.surfaceRaised }]}>
          <Icon name={icon} color={colors.accent} size={26} />
        </View>
        <View style={styles.flex}>
          <AppText variant="heading">{title}</AppText>
          <Badge label="Coming soon" tone="warning" />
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
