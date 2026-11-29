import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { getLevel } from '@/engine/difficulty';
import { describeReason } from '@/features/game/describe';
import { archiveFromPgn, playerResult, useHistory, type ArchivedGame } from '@/state/historyStore';
import { makeId } from '@/state/storage';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Dialog } from '@/ui/components/Dialog';
import { ScreenHeader } from '@/ui/components/ScreenHeader';
import { Card, ListRow, Screen, StateView } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius, spacing } from '@/ui/theme/tokens';

function rowTitle(g: ArchivedGame): string {
  if (g.source === 'imported') return `Imported · ${g.result}`;
  if (g.mode === 'local') return `Pass & play · ${g.result}`;
  const r = playerResult(g);
  return `vs ${getLevel(g.level).name} · ${r === 'win' ? 'Won' : r === 'loss' ? 'Lost' : 'Draw'}`;
}

export default function GameHistory() {
  const games = useHistory((s) => s.games);
  const add = useHistory((s) => s.add);
  const { colors } = useTheme();
  const [importing, setImporting] = useState(false);
  const [pgn, setPgn] = useState('');
  const [error, setError] = useState<string | null>(null);

  const doImport = () => {
    try {
      const game = archiveFromPgn(pgn, makeId(), Date.now());
      add(game);
      setImporting(false);
      setPgn('');
      setError(null);
      router.push(`/games/${game.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader
        title="Game history"
        subtitle={`${games.length} games`}
        right={<Button label="Import PGN" variant="ghost" compact onPress={() => setImporting(true)} />}
      />
      {games.length === 0 ? (
        <StateView
          icon="history"
          title="No games yet"
          message="Finished games are saved on this device so you can replay and analyze them."
          action={<Button label="Play a game" icon="play" onPress={() => router.replace('/play/setup')} />}
        />
      ) : (
        <Card>
          {games.map((g) => (
            <ListRow
              key={g.id}
              icon={g.source === 'imported' ? 'share' : g.mode === 'computer' ? 'cpu' : 'users'}
              title={rowTitle(g)}
              subtitle={`${new Date(g.endedAt).toLocaleDateString()} · ${g.reason === 'unknown' ? '' : `${describeReason(g.reason)} · `}${Math.ceil(g.moves.length / 2)} moves`}
              onPress={() => router.push(`/games/${g.id}`)}
            />
          ))}
        </Card>
      )}

      <Dialog
        visible={importing}
        title="Import PGN"
        message="Paste a game in PGN format to replay and analyze it."
        onDismiss={() => setImporting(false)}
        actions={
          <>
            <Button label="Import" onPress={doImport} disabled={!pgn.trim()} />
            <Button label="Cancel" variant="ghost" onPress={() => setImporting(false)} />
          </>
        }
      >
        <View style={styles.field}>
          <TextInput
            value={pgn}
            onChangeText={(t) => {
              setPgn(t);
              setError(null);
            }}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={'[Event "?"]\n\n1. e4 e5 2. Nf3 ...'}
            placeholderTextColor={colors.textFaint}
            accessibilityLabel="PGN text"
            style={[styles.input, { color: colors.text, borderColor: error ? colors.danger : colors.border, backgroundColor: colors.background }]}
          />
          {error ? (
            <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">
              {error}
            </AppText>
          ) : null}
        </View>
      </Dialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  input: { minHeight: 140, maxHeight: 260, borderRadius: radius.md, borderWidth: 1, padding: spacing.md, fontSize: 13, textAlignVertical: 'top' },
});
