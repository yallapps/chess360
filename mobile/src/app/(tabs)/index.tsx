import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { getLevel } from '@/engine/difficulty';
import { useEngine } from '@/engine/EngineProvider';
import { describeReason } from '@/features/game/describe';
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
            Good to see you,
          </AppText>
          <AppText variant="title">{playerName}</AppText>
        </View>
        <View
          style={[styles.engine, { borderColor: colors.border }]}
          accessibilityLabel={`Engine ${engine.status}`}
        >
          <View
            style={[
              styles.engineDot,
              { backgroundColor: engine.status === 'ready' ? colors.success : engine.status === 'error' ? colors.danger : colors.warning },
            ]}
          />
          <AppText variant="caption" color="textMuted">
            {engine.status === 'ready' ? 'Engine ready' : engine.status === 'error' ? 'Engine error' : 'Engine starting'}
          </AppText>
        </View>
      </View>

      {ongoing ? (
        <Card highlight onPress={() => router.push('/play/game')} accessibilityLabel="Resume your current game">
          <View style={styles.cardRow}>
            <View style={[styles.cardIcon, { backgroundColor: colors.primary }]}>
              <Icon name="play" color={colors.primaryText} size={22} filled />
            </View>
            <View style={styles.flex}>
              <AppText variant="heading">Resume game</AppText>
              <AppText variant="caption" color="textMuted">
                {ongoing.config.mode === 'computer' ? `vs Stockfish · ${getLevel(ongoing.config.level).name}` : 'Pass & play'} ·{' '}
                {ongoing.moves.length} plies
              </AppText>
            </View>
            <Icon name="chevronRight" color={colors.textMuted} />
          </View>
        </Card>
      ) : null}

      <Card style={[styles.hero, { backgroundColor: colors.surfaceRaised }]}>
        <Badge label="Quick game" tone="primary" />
        <AppText variant="title">Play Stockfish</AppText>
        <AppText color="textMuted">
          {getLevel(lastGame.level).name} · {timeControlLabel(lastGame.timeControlId)} ·{' '}
          {lastGame.colorChoice === 'random' ? 'Random side' : lastGame.colorChoice === 'w' ? 'White' : 'Black'}
        </AppText>
        <View style={styles.heroActions}>
          <Button label="Play now" icon="bolt" onPress={quickGame} style={styles.flex} />
          <Button label="Custom" variant="secondary" onPress={() => router.push('/play/setup')} />
        </View>
      </Card>

      <View style={styles.tiles}>
        <Card style={styles.tile} onPress={() => router.push('/play/setup?mode=local')} accessibilityLabel="Pass and play">
          <Icon name="users" color={colors.accent} size={26} />
          <AppText variant="bodyStrong">Pass & play</AppText>
          <AppText variant="caption" color="textMuted">
            Two players, one device
          </AppText>
        </Card>
        <Card style={styles.tile} onPress={() => router.push('/learn')} accessibilityLabel="Puzzles and lessons">
          <Icon name="puzzle" color={colors.accent} size={26} />
          <AppText variant="bodyStrong">Train</AppText>
          <AppText variant="caption" color="textMuted">
            Puzzles & lessons
          </AppText>
        </Card>
      </View>

      <SectionHeader
        title="Recent games"
        action={
          games.length > 0 ? (
            <Button label="See all" variant="ghost" compact onPress={() => router.push('/games')} />
          ) : undefined
        }
      />
      <Card>
        {games.length === 0 ? (
          <AppText color="textMuted">Your finished games will appear here, ready for review.</AppText>
        ) : (
          games.slice(0, 3).map((g) => {
            const r = g.mode === 'computer' ? playerResult(g) : null;
            return (
              <ListRow
                key={g.id}
                icon={g.mode === 'computer' ? 'cpu' : 'users'}
                title={g.mode === 'computer' ? `vs ${getLevel(g.level).name} · ${r === 'win' ? 'Won' : r === 'loss' ? 'Lost' : 'Draw'}` : `Pass & play · ${g.result}`}
                subtitle={`${describeReason(g.reason)} · ${Math.ceil(g.moves.length / 2)} moves`}
                onPress={() => router.push(`/games/${g.id}`)}
              />
            );
          })
        )}
      </Card>

      {stats.played > 0 ? (
        <AppText variant="caption" color="textMuted" align="center">
          {stats.wins}W · {stats.draws}D · {stats.losses}L against Stockfish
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
