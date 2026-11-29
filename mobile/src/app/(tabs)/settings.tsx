import Constants from 'expo-constants';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { ChessBoard } from '@/features/board/ChessBoard';
import { PIECE_SETS } from '@/features/board/pieces/Piece';
import { useHistory } from '@/state/historyStore';
import { useSettings, type PieceSetId, type ThemePreference } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Dialog } from '@/ui/components/Dialog';
import { Segmented } from '@/ui/components/Segmented';
import { Card, Screen, SectionHeader } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { BOARD_THEMES, radius, spacing } from '@/ui/theme/tokens';

const PREVIEW_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

export default function Settings() {
  const { colors } = useTheme();
  const s = useSettings();
  const clearHistory = useHistory((h) => h.clear);
  const [confirmClear, setConfirmClear] = useState(false);

  const toggle = (label: string, value: boolean, onChange: (v: boolean) => void, hint?: string) => (
    <View style={styles.toggleRow}>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{label}</AppText>
        {hint ? (
          <AppText variant="caption" color="textMuted">
            {hint}
          </AppText>
        ) : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.border }} accessibilityLabel={label} />
    </View>
  );

  return (
    <Screen>
      <AppText variant="title" accessibilityRole="header" style={styles.title}>
        Settings
      </AppText>

      <View style={styles.preview}>
        <ChessBoard
          fen={PREVIEW_FEN}
          size={216}
          orientation="w"
          movableColors={[]}
          lastMove={{ from: 'f1', to: 'c4' }}
          pieceSet={s.pieceSet}
          showCoordinates={s.showCoordinates}
          showLegalMoves={false}
          animate={false}
        />
      </View>

      <SectionHeader title="Appearance" />
      <Segmented<ThemePreference>
        label="App theme"
        value={s.theme}
        onChange={(theme) => s.set({ theme })}
        options={[
          { value: 'system', label: 'System' },
          { value: 'dark', label: 'Dark' },
          { value: 'light', label: 'Light' },
        ]}
      />

      <View style={styles.swatches} accessibilityRole="radiogroup" accessibilityLabel="Board theme">
        {BOARD_THEMES.map((t) => {
          const selected = t.id === s.boardThemeId;
          return (
            <Pressable
              key={t.id}
              onPress={() => s.set({ boardThemeId: t.id })}
              accessibilityRole="radio"
              accessibilityLabel={`${t.name} board`}
              accessibilityState={{ selected, checked: selected }}
              style={[styles.swatch, { borderColor: selected ? colors.primary : colors.border }]}
            >
              <View style={styles.swatchSquares}>
                <View style={[styles.sq, { backgroundColor: t.light }]} />
                <View style={[styles.sq, { backgroundColor: t.dark }]} />
                <View style={[styles.sq, { backgroundColor: t.dark }]} />
                <View style={[styles.sq, { backgroundColor: t.light }]} />
              </View>
              <AppText variant="caption">{t.name}</AppText>
            </Pressable>
          );
        })}
      </View>

      <Segmented<PieceSetId>
        label="Piece style"
        value={s.pieceSet}
        onChange={(pieceSet) => s.set({ pieceSet })}
        options={(Object.keys(PIECE_SETS) as PieceSetId[]).map((id) => ({ value: id, label: PIECE_SETS[id].name }))}
      />

      <SectionHeader title="Board" />
      <Card>
        {toggle('Coordinates', s.showCoordinates, (showCoordinates) => s.set({ showCoordinates }))}
        {toggle('Legal move hints', s.showLegalMoves, (showLegalMoves) => s.set({ showLegalMoves }))}
        {toggle('Piece animations', s.animations, (animations) => s.set({ animations }))}
        {toggle('Haptic feedback', s.haptics, (haptics) => s.set({ haptics }), 'On supported devices')}
      </Card>

      <SectionHeader title="Data" />
      <Card>
        <AppText color="textMuted">All games and settings are stored only on this device.</AppText>
        <Button label="Delete game history" variant="danger" icon="trash" onPress={() => setConfirmClear(true)} />
      </Card>

      <SectionHeader title="About" />
      <Card>
        <AppText variant="bodyStrong">Chess360 {Constants.expoConfig?.version ?? ''}</AppText>
        <AppText variant="caption" color="textMuted">
          Engine: Stockfish 19 (Stockfish.js lite build), licensed under the GNU GPL v3. Classic pieces by Colin M.L. Burnett (BSD).
          Chess rules by chess.js (BSD-2-Clause).
        </AppText>
      </Card>

      <Dialog
        visible={confirmClear}
        title="Delete all saved games?"
        message="This cannot be undone. Your statistics will be reset."
        onDismiss={() => setConfirmClear(false)}
        actions={
          <>
            <Button
              label="Delete"
              variant="danger"
              onPress={() => {
                clearHistory();
                setConfirmClear(false);
              }}
            />
            <Button label="Cancel" variant="ghost" onPress={() => setConfirmClear(false)} />
          </>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { marginTop: spacing.sm },
  preview: { alignItems: 'center' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48 },
  swatches: { flexDirection: 'row', gap: spacing.sm },
  swatch: { flex: 1, borderWidth: 1.5, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center', gap: spacing.xs, minHeight: 44 },
  swatchSquares: { width: 36, height: 36, flexDirection: 'row', flexWrap: 'wrap', borderRadius: 4, overflow: 'hidden' },
  sq: { width: 18, height: 18 },
});
