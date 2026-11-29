import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { getMessages, useLocale, useT } from '@/i18n';
import { describeReason, levelName } from '@/features/game/describe';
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
  const t = getMessages();
  if (g.source === 'imported') return t.history.importedRow(g.result);
  if (g.mode === 'local') return `${t.common.passAndPlay} · ${g.result}`;
  const r = playerResult(g);
  return `${t.common.vsLevel(levelName(g.level))} · ${r === 'win' ? t.common.won : r === 'loss' ? t.common.lost : t.common.draw}`;
}

export default function GameHistory() {
  const games = useHistory((s) => s.games);
  const add = useHistory((s) => s.add);
  const { colors } = useTheme();
  const t = useT();
  const locale = useLocale();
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
        title={t.history.title}
        subtitle={t.common.games(games.length)}
        right={<Button label={t.history.importPgn} variant="ghost" compact onPress={() => setImporting(true)} />}
      />
      {games.length === 0 ? (
        <StateView
          icon="history"
          title={t.history.empty}
          message={t.history.emptyHint}
          action={<Button label={t.history.play} icon="play" onPress={() => router.replace('/play/setup')} />}
        />
      ) : (
        <Card>
          {games.map((g) => (
            <ListRow
              key={g.id}
              icon={g.source === 'imported' ? 'share' : g.mode === 'computer' ? 'cpu' : 'users'}
              title={rowTitle(g)}
              subtitle={`${new Date(g.endedAt).toLocaleDateString(locale)} · ${g.reason === 'unknown' ? '' : `${describeReason(g.reason)} · `}${t.common.moves(Math.ceil(g.moves.length / 2))}`}
              onPress={() => router.push(`/games/${g.id}`)}
            />
          ))}
        </Card>
      )}

      <Dialog
        visible={importing}
        title={t.history.importPgn}
        message={t.history.importHint}
        onDismiss={() => setImporting(false)}
        actions={
          <>
            <Button label={t.history.import} onPress={doImport} disabled={!pgn.trim()} />
            <Button label={t.common.cancel} variant="ghost" onPress={() => setImporting(false)} />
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
            accessibilityLabel={t.history.pgnLabel}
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
