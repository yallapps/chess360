import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useEngine } from '@/engine/EngineProvider';
import { describeReason, levelName } from '@/features/game/describe';
import { buildGameConfig, timeControlLabel } from '@/features/game/setup';
import { useGame } from '@/state/gameStore';
import { computeStats, playerResult, useHistory } from '@/state/historyStore';
import { useSettings } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Icon } from '@/ui/components/Icon';
import { Badge, Card, ListRow, Screen, SectionHeader } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius, spacing } from '@/ui/theme/tokens';

export default function Home() {
  const { colors } = useTheme();
  const t = useT();
  const h = t.home;
  const playerName = useSettings((s) => s.playerName);
  const lastGame = useSettings((s) => s.lastGame);
  const active = useGame((s) => s.game);
  const games = useHistory((s) => s.games);
  const engine = useEngine();
  const stats = computeStats(games);
  const ongoing = active && !active.outcome ? active : null;

  const quickGame = () => {
    useGame.getState().start(buildGameConfig('computer', lastGame));
    router.push('/play/game');
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <AppText variant="caption" color="textMuted">
            {h.greeting}
          </AppText>
          <AppText variant="title">{playerName}</AppText>
        </View>
        <View
          style={[styles.engine, { borderColor: colors.border }]}
          accessibilityLabel={h.engineStatus(engine.status === 'ready' ? h.engineReady : engine.status === 'error' ? h.engineError : h.engineStarting)}
        >
          <View
            style={[
              styles.engineDot,
              { backgroundColor: engine.status === 'ready' ? colors.success : engine.status === 'error' ? colors.danger : colors.warning },
            ]}
          />
          <AppText variant="caption" color="textMuted">
            {engine.status === 'ready' ? h.engineReady : engine.status === 'error' ? h.engineError : h.engineStarting}
          </AppText>
        </View>
      </View>

      {ongoing ? (
        <Card highlight onPress={() => router.push('/play/game')} accessibilityLabel={h.resumeLabel}>
          <View style={styles.cardRow}>
            <View style={[styles.cardIcon, { backgroundColor: colors.primary }]}>
              <Icon name="play" color={colors.primaryText} size={22} filled />
            </View>
            <View style={styles.flex}>
              <AppText variant="heading">{h.resume}</AppText>
              <AppText variant="caption" color="textMuted">
                {ongoing.config.mode === 'computer' ? t.common.vsStockfish(levelName(ongoing.config.level)) : t.common.passAndPlay} ·{' '}
                {h.plies(ongoing.moves.length)}
              </AppText>
            </View>
            <Icon name="chevronRight" color={colors.textMuted} />
          </View>
        </Card>
      ) : null}

      <Card style={[styles.hero, { backgroundColor: colors.surfaceRaised }]}>
        <Badge label={h.quickGame} tone="primary" />
        <AppText variant="title">{h.playStockfish}</AppText>
        <AppText color="textMuted">
          {levelName(lastGame.level)} · {timeControlLabel(lastGame.timeControlId)} ·{' '}
          {lastGame.colorChoice === 'random' ? h.randomSide : lastGame.colorChoice === 'w' ? t.common.white : t.common.black}
        </AppText>
        <View style={styles.heroActions}>
          <Button label={h.playNow} icon="bolt" onPress={quickGame} style={styles.flex} />
          <Button label={h.custom} variant="secondary" onPress={() => router.push('/play/setup')} />
        </View>
      </Card>

      <View style={styles.tiles}>
        <Card style={styles.tile} onPress={() => router.push('/play/setup?mode=local')} accessibilityLabel={t.common.passAndPlay}>
          <Icon name="users" color={colors.accent} size={26} />
          <AppText variant="bodyStrong">{t.common.passAndPlay}</AppText>
          <AppText variant="caption" color="textMuted">
            {h.passAndPlayHint}
          </AppText>
        </Card>
        <Card style={styles.tile} onPress={() => router.push('/learn')} accessibilityLabel={h.trainHint}>
          <Icon name="puzzle" color={colors.accent} size={26} />
          <AppText variant="bodyStrong">{h.train}</AppText>
          <AppText variant="caption" color="textMuted">
            {h.trainHint}
          </AppText>
        </Card>
      </View>

      <SectionHeader
        title={h.recentGames}
        action={
          games.length > 0 ? (
            <Button label={h.seeAll} variant="ghost" compact onPress={() => router.push('/games')} />
          ) : undefined
        }
      />
      <Card>
        {games.length === 0 ? (
          <AppText color="textMuted">{h.noGames}</AppText>
        ) : (
          games.slice(0, 3).map((g) => {
            const r = g.mode === 'computer' ? playerResult(g) : null;
            return (
              <ListRow
                key={g.id}
                icon={g.mode === 'computer' ? 'cpu' : 'users'}
                title={g.mode === 'computer' ? `${t.common.vsLevel(levelName(g.level))} · ${r === 'win' ? t.common.won : r === 'loss' ? t.common.lost : t.common.draw}` : `${t.common.passAndPlay} · ${g.result}`}
                subtitle={`${describeReason(g.reason)} · ${t.common.moves(Math.ceil(g.moves.length / 2))}`}
                onPress={() => router.push(`/games/${g.id}`)}
              />
            );
          })
        )}
      </Card>

      {stats.played > 0 ? (
        <AppText variant="caption" color="textMuted" align="center">
          {h.record(stats.wins, stats.draws, stats.losses)}
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm },
  engine: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  engineDot: { width: 8, height: 8, borderRadius: 4 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardIcon: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  hero: { gap: spacing.sm, paddingVertical: spacing.xl },
  heroActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  tiles: { flexDirection: 'row', gap: spacing.md },
  tile: { flex: 1, gap: spacing.xs },
});
