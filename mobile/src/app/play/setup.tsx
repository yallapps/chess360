import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { TIME_CONTROLS } from '@/domain/chess/clock';
import { evaluatePosition, isValidFen, START_FEN } from '@/domain/chess/rules';
import type { GameMode } from '@/domain/game/gameState';
import { DIFFICULTY_LEVELS } from '@/engine/difficulty';
import { buildGameConfig } from '@/features/game/setup';
import { useGame } from '@/state/gameStore';
import { useSettings, type ColorChoice } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { ScreenHeader } from '@/ui/components/ScreenHeader';
import { Segmented } from '@/ui/components/Segmented';
import { Card, Screen, SectionHeader } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius, spacing } from '@/ui/theme/tokens';

export default function GameSetup() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const { colors } = useTheme();
  const prefs = useSettings((s) => s.lastGame);
  const setLastGame = useSettings((s) => s.setLastGame);
  const [mode, setMode] = useState<GameMode>(params.mode === 'local' ? 'local' : 'computer');
  const [customFen, setCustomFen] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const fen = customFen.trim();
  const fenCheck = fen ? isValidFen(fen) : { ok: true };
  const fenError = !fenCheck.ok
    ? fenCheck.error
    : fen && evaluatePosition([fen]).outcome
      ? 'This position is already finished.'
      : undefined;

  const start = () => {
    if (fenError) return;
    useGame.getState().start(buildGameConfig(mode, prefs, fen || START_FEN));
    router.replace('/play/game');
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="New game" />

      <Segmented
        label="Game mode"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'computer', label: 'vs Computer' },
          { value: 'local', label: 'Pass & play' },
        ]}
      />

      {mode === 'computer' ? (
        <>
          <SectionHeader title="Difficulty" />
          <View style={styles.levels} accessibilityRole="radiogroup" accessibilityLabel="Difficulty">
            {DIFFICULTY_LEVELS.map((l) => {
              const selected = l.id === prefs.level;
              return (
                <Pressable
                  key={l.id}
                  onPress={() => setLastGame({ level: l.id })}
                  accessibilityRole="radio"
                  accessibilityState={{ selected, checked: selected }}
                  accessibilityLabel={`Level ${l.id}, ${l.name}. ${l.description}`}
                  style={[
                    styles.level,
                    { backgroundColor: colors.surface, borderColor: selected ? colors.primary : colors.border },
                  ]}
                >
                  <AppText variant="overline" color={selected ? 'primary' : 'textFaint'}>
                    Level {l.id}
                  </AppText>
                  <AppText variant="bodyStrong">{l.name}</AppText>
                  <View style={styles.meter}>
                    {DIFFICULTY_LEVELS.map((x) => (
                      <View
                        key={x.id}
                        style={[styles.meterBar, { backgroundColor: x.id <= l.id ? (selected ? colors.primary : colors.accent) : colors.border }]}
                      />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
          <AppText variant="caption" color="textMuted">
            {DIFFICULTY_LEVELS.find((l) => l.id === prefs.level)?.description} Levels are not calibrated to a rating yet.
          </AppText>

          <SectionHeader title="Play as" />
          <Segmented<ColorChoice>
            label="Play as"
            value={prefs.colorChoice}
            onChange={(colorChoice) => setLastGame({ colorChoice })}
            options={[
              { value: 'w', label: 'White' },
              { value: 'random', label: 'Random' },
              { value: 'b', label: 'Black' },
            ]}
          />

          <SectionHeader title="Engine thinking time" />
          <Segmented
            label="Engine thinking time"
            value={prefs.thinking}
            onChange={(thinking) => setLastGame({ thinking })}
            options={[
              { value: 'fast', label: 'Fast' },
              { value: 'normal', label: 'Normal' },
              { value: 'deep', label: 'Deep' },
            ]}
          />
        </>
      ) : null}

      <SectionHeader title="Time control" />
      <Segmented<string | null>
        label="Time control"
        wrap
        value={prefs.timeControlId}
        onChange={(timeControlId) => setLastGame({ timeControlId })}
        options={[{ value: null, label: 'Untimed' }, ...TIME_CONTROLS.map((t) => ({ value: t.id, label: t.label, accessibilityLabel: `${t.category} ${t.label}` }))]}
      />

      <Card>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">Allow takebacks</AppText>
            <AppText variant="caption" color="textMuted">
              Only in untimed games.
            </AppText>
          </View>
          <Switch
            value={prefs.allowTakebacks}
            onValueChange={(allowTakebacks) => setLastGame({ allowTakebacks })}
            trackColor={{ true: colors.primary, false: colors.border }}
            accessibilityLabel="Allow takebacks"
          />
        </View>
      </Card>

      <Pressable onPress={() => setShowAdvanced((v) => !v)} accessibilityRole="button" style={styles.advancedToggle}>
        <AppText variant="caption" color="primary">
          {showAdvanced ? 'Hide' : 'Start from a custom position (FEN)'}
        </AppText>
      </Pressable>
      {showAdvanced ? (
        <View style={styles.fenBox}>
          <TextInput
            value={customFen}
            onChangeText={setCustomFen}
            placeholder={START_FEN}
            placeholderTextColor={colors.textFaint}
            autoCapitalize="none"
            autoCorrect={false}
            multiline
            accessibilityLabel="Starting position in FEN"
            style={[styles.input, { color: colors.text, borderColor: fenError ? colors.danger : colors.border, backgroundColor: colors.surface }]}
          />
          {fenError ? (
            <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">
              {fenError}
            </AppText>
          ) : null}
        </View>
      ) : null}

      <Button label="Start game" icon="play" onPress={start} disabled={!!fenError} style={styles.cta} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  levels: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  level: { flexBasis: '47%', flexGrow: 1, borderWidth: 1.5, borderRadius: radius.md, padding: spacing.md, gap: 2, minHeight: 88 },
  meter: { flexDirection: 'row', gap: 3, marginTop: spacing.sm },
  meterBar: { flex: 1, height: 4, borderRadius: 2 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  advancedToggle: { minHeight: 44, justifyContent: 'center' },
  fenBox: { gap: spacing.xs },
  input: { minHeight: 64, borderRadius: radius.md, borderWidth: 1, padding: spacing.md, fontSize: 14 },
  cta: { marginTop: spacing.md },
});
