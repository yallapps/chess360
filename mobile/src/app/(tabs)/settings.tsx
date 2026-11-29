import Constants from 'expo-constants';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, View } from 'react-native';

import { ChessBoard } from '@/features/board/ChessBoard';
import { PIECE_SETS } from '@/features/board/pieces/Piece';
import { LANGUAGE_NAMES, useT, type LanguagePreference } from '@/i18n';
import { useHistory } from '@/state/historyStore';
import { useSettings, type PieceSetId, type ThemePreference } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Dialog } from '@/ui/components/Dialog';
import { Segmented } from '@/ui/components/Segmented';
import { Card, Screen, SectionHeader } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { BOARD_THEMES, radius, spacing } from '@/ui/theme/tokens';

// GPLv3: users must be able to obtain the corresponding source code.
const SOURCE_URL = 'https://github.com/yallapps/chess360';

const PREVIEW_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

export default function Settings() {
  const { colors } = useTheme();
  const t = useT();
  const st = t.settings;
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
        {st.title}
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

      <SectionHeader title={st.appearance} />
      <Segmented<LanguagePreference>
        label={st.language}
        value={s.language}
        onChange={(language) => s.set({ language })}
        options={[
          { value: 'system', label: st.themes.system },
          { value: 'en', label: LANGUAGE_NAMES.en },
          { value: 'fr', label: LANGUAGE_NAMES.fr },
        ]}
      />
      <Segmented<ThemePreference>
        label={st.appTheme}
        value={s.theme}
        onChange={(theme) => s.set({ theme })}
        options={[
          { value: 'system', label: st.themes.system },
          { value: 'dark', label: st.themes.dark },
          { value: 'light', label: st.themes.light },
        ]}
      />

      <View style={styles.swatches} accessibilityRole="radiogroup" accessibilityLabel={st.boardTheme}>
        {BOARD_THEMES.map((theme) => {
          const selected = theme.id === s.boardThemeId;
          return (
            <Pressable
              key={theme.id}
              onPress={() => s.set({ boardThemeId: theme.id })}
              accessibilityRole="radio"
              accessibilityLabel={st.boardThemeItem(theme.name)}
              accessibilityState={{ selected, checked: selected }}
              style={[styles.swatch, { borderColor: selected ? colors.primary : colors.border }]}
            >
              <View style={styles.swatchSquares}>
                <View style={[styles.sq, { backgroundColor: theme.light }]} />
                <View style={[styles.sq, { backgroundColor: theme.dark }]} />
                <View style={[styles.sq, { backgroundColor: theme.dark }]} />
                <View style={[styles.sq, { backgroundColor: theme.light }]} />
              </View>
              <AppText variant="caption">{theme.name}</AppText>
            </Pressable>
          );
        })}
      </View>

      <Segmented<PieceSetId>
        label={st.pieceStyle}
        value={s.pieceSet}
        onChange={(pieceSet) => s.set({ pieceSet })}
        options={(Object.keys(PIECE_SETS) as PieceSetId[]).map((id) => ({ value: id, label: t.pieces.sets[id] }))}
      />

      <SectionHeader title={st.board} />
      <Card>
        {toggle(st.coordinates, s.showCoordinates, (showCoordinates) => s.set({ showCoordinates }))}
        {toggle(st.legalMoves, s.showLegalMoves, (showLegalMoves) => s.set({ showLegalMoves }))}
        {toggle(st.animations, s.animations, (animations) => s.set({ animations }))}
        {toggle(st.sounds, s.sounds, (sounds) => s.set({ sounds }), st.soundsHint)}
        {toggle(st.haptics, s.haptics, (haptics) => s.set({ haptics }), st.hapticsHint)}
      </Card>

      <SectionHeader title={st.data} />
      <Card>
        <AppText color="textMuted">{st.dataHint}</AppText>
        <Button label={st.deleteHistory} variant="danger" icon="trash" onPress={() => setConfirmClear(true)} />
      </Card>

      <SectionHeader title={st.about} />
      <Card>
        <AppText variant="bodyStrong">Chess360 {Constants.expoConfig?.version ?? ''}</AppText>
        <AppText variant="caption" color="textMuted">
          {st.credits}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {st.license}
        </AppText>
        <Button
          label={st.sourceCode}
          icon="share"
          variant="secondary"
          onPress={() => Linking.openURL(SOURCE_URL).catch((e: unknown) => console.warn('[settings]', e))}
        />
      </Card>

      <Dialog
        visible={confirmClear}
        title={st.confirmTitle}
        message={st.confirmMessage}
        onDismiss={() => setConfirmClear(false)}
        actions={
          <>
            <Button
              label={st.delete}
              variant="danger"
              onPress={() => {
                clearHistory();
                setConfirmClear(false);
              }}
            />
            <Button label={t.common.cancel} variant="ghost" onPress={() => setConfirmClear(false)} />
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
