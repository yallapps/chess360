import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { TIME_CONTROLS } from '@/domain/chess/clock';
import { evaluatePosition, isValidFen, START_FEN } from '@/domain/chess/rules';
import type { GameMode } from '@/domain/game/gameState';
import { DIFFICULTY_LEVELS } from '@/engine/difficulty';
import { levelDescription, levelName } from '@/features/game/describe';
import { buildGameConfig } from '@/features/game/setup';
import { useT } from '@/i18n';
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
  const t = useT();
  const su = t.setup;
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
      ? su.finished
      : undefined;

  const start = () => {
    if (fenError) return;
    useGame.getState().start(buildGameConfig(mode, prefs, fen || START_FEN));
    router.replace('/play/game');
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={su.title} />

      <Segmented
        label={su.mode}
        value={mode}
        onChange={setMode}
        options={[
          { value: 'computer', label: su.vsComputer },
          { value: 'local', label: t.common.passAndPlay },
        ]}
      />

      {mode === 'computer' ? (
        <>
          <SectionHeader title={su.difficulty} />
          <View style={styles.levels} accessibilityRole="radiogroup" accessibilityLabel={su.difficulty}>
            {DIFFICULTY_LEVELS.map((l) => {
              const selected = l.id === prefs.level;
              return (
                <Pressable
                  key={l.id}
                  onPress={() => setLastGame({ level: l.id })}
                  accessibilityRole="radio"
                  accessibilityState={{ selected, checked: selected }}
                  accessibilityLabel={su.levelLabel(l.id, levelName(l.id), levelDescription(l.id))}
                  style={[
                    styles.level,
                    { backgroundColor: colors.surface, borderColor: selected ? colors.primary : colors.border },
                  ]}
                >
                  <AppText variant="overline" color={selected ? 'primary' : 'textFaint'}>
                    {su.level(l.id)}
                  </AppText>
                  <AppText variant="bodyStrong">{levelName(l.id)}</AppText>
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
            {levelDescription(prefs.level)} {su.notCalibrated}
          </AppText>

          <SectionHeader title={su.playAs} />
          <Segmented<ColorChoice>
            label={su.playAs}
            value={prefs.colorChoice}
            onChange={(colorChoice) => setLastGame({ colorChoice })}
            options={[
              { value: 'w', label: t.common.white },
              { value: 'random', label: su.random },
              { value: 'b', label: t.common.black },
            ]}
          />

          <SectionHeader title={su.thinking} />
          <Segmented
            label={su.thinking}
            value={prefs.thinking}
            onChange={(thinking) => setLastGame({ thinking })}
            options={[
              { value: 'fast', label: su.thinkingOptions.fast },
              { value: 'normal', label: su.thinkingOptions.normal },
              { value: 'deep', label: su.thinkingOptions.deep },
            ]}
          />
        </>
      ) : null}

      <SectionHeader title={su.timeControl} />
      <Segmented<string | null>
        label={su.timeControl}
        wrap
        value={prefs.timeControlId}
        onChange={(timeControlId) => setLastGame({ timeControlId })}
        options={[{ value: null, label: t.common.untimed }, ...TIME_CONTROLS.map((tc) => ({ value: tc.id, label: tc.label, accessibilityLabel: `${t.timeCategory[tc.category]} ${tc.label}` }))]}
      />

      <Card>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{su.takebacks}</AppText>
            <AppText variant="caption" color="textMuted">
              {su.takebacksHint}
            </AppText>
          </View>
          <Switch
            value={prefs.allowTakebacks}
            onValueChange={(allowTakebacks) => setLastGame({ allowTakebacks })}
            trackColor={{ true: colors.primary, false: colors.border }}
            accessibilityLabel={su.takebacks}
          />
        </View>
      </Card>

      <Pressable onPress={() => setShowAdvanced((v) => !v)} accessibilityRole="button" style={styles.advancedToggle}>
        <AppText variant="caption" color="primary">
          {showAdvanced ? su.hideFen : su.showFen}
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
            accessibilityLabel={su.fenLabel}
            style={[styles.input, { color: colors.text, borderColor: fenError ? colors.danger : colors.border, backgroundColor: colors.surface }]}
          />
          {fenError ? (
            <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">
              {fenError}
            </AppText>
          ) : null}
        </View>
      ) : null}

      <Button label={su.start} icon="play" onPress={start} disabled={!!fenError} style={styles.cta} />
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
