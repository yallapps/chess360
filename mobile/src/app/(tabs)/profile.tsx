import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { DIFFICULTY_LEVELS } from '@/engine/difficulty';
import { levelName } from '@/features/game/describe';
import { useT } from '@/i18n';
import { computeStats, useHistory } from '@/state/historyStore';
import { useSettings } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Icon } from '@/ui/components/Icon';
import { Card, ListRow, Screen, SectionHeader } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius, spacing } from '@/ui/theme/tokens';

export default function Profile() {
  const { colors } = useTheme();
  const t = useT();
  const p = t.profile;
  const name = useSettings((s) => s.playerName);
  const games = useHistory((s) => s.games);
  const stats = computeStats(games);

  return (
    <Screen>
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: colors.surfaceRaised, borderColor: colors.accent }]}>
          <AppText variant="title" color="accent">
            {name.slice(0, 1).toUpperCase()}
          </AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="title">{name}</AppText>
          <AppText variant="caption" color="textMuted">
            {p.offline}
          </AppText>
        </View>
      </View>

      <View style={styles.grid}>
        <Stat label={p.games} value={String(stats.played)} />
        <Stat label={p.winRate} value={stats.played ? `${Math.round(stats.winRate * 100)}%` : '–'} />
        <Stat label={p.streak} value={String(stats.currentStreak)} hint={p.best(stats.bestStreak)} />
        <Stat label={p.topLevel} value={stats.highestLevelBeaten ? levelName(stats.highestLevelBeaten) : '–'} />
      </View>

      <SectionHeader title={p.byLevel} />
      <Card>
        {stats.byLevel.length === 0 ? (
          <AppText color="textMuted">{p.noStats}</AppText>
        ) : (
          stats.byLevel.map((l) => {
            const total = l.wins + l.draws + l.losses;
            return (
              <View key={l.level} style={styles.levelRow} accessibilityLabel={p.levelSummary(levelName(l.level), l.wins, l.draws, l.losses)}>
                <AppText variant="bodyStrong" style={styles.levelName}>
                  {levelName(l.level)}
                </AppText>
                <View style={[styles.track, { backgroundColor: colors.surfaceRaised }]}>
                  <View style={{ flex: l.wins, backgroundColor: colors.success }} />
                  <View style={{ flex: l.draws, backgroundColor: colors.textFaint }} />
                  <View style={{ flex: l.losses, backgroundColor: colors.danger }} />
                </View>
                <AppText variant="caption" color="textMuted" style={styles.levelCount}>
                  {l.wins}/{total}
                </AppText>
              </View>
            );
          })
        )}
        <AppText variant="caption" color="textFaint">
          {p.legend(DIFFICULTY_LEVELS.length)}
        </AppText>
      </Card>

      <Card>
        <ListRow icon="history" title={p.history} subtitle={p.savedGames(games.length)} onPress={() => router.push('/games')} />
        <ListRow icon="crown" title={t.premium.header} subtitle={p.premiumHint} onPress={() => router.push('/premium')} />
      </Card>

      <Card style={styles.online}>
        <Icon name="users" color={colors.textMuted} />
        <View style={styles.flex}>
          <AppText variant="bodyStrong">{p.online}</AppText>
          <AppText variant="caption" color="textMuted">
            {p.onlineHint}
          </AppText>
        </View>
      </Card>
      <Button label={t.common.newGame} icon="play" onPress={() => router.push('/play/setup')} />
    </Screen>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <AppText variant="overline" color="textMuted">
        {label}
      </AppText>
      <AppText variant="title" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      {hint ? (
        <AppText variant="caption" color="textFaint">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginTop: spacing.sm },
  avatar: { width: 64, height: 64, borderRadius: radius.xl, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  stat: { flexBasis: '46%', flexGrow: 1, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: 2 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 32 },
  levelName: { width: 104 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden', flexDirection: 'row' },
  levelCount: { width: 40, textAlign: 'right' },
  online: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
