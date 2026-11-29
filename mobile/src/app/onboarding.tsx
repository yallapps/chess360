import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { START_FEN } from '@/domain/chess/rules';
import { ChessBoard } from '@/features/board/ChessBoard';
import { useT } from '@/i18n';
import { useSettings } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Segmented } from '@/ui/components/Segmented';
import { Screen } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius, spacing } from '@/ui/theme/tokens';

export default function Onboarding() {
  const { colors } = useTheme();
  const t = useT();
  const o = t.onboarding;
  const experience = [
    { value: 1, label: o.experienceLevels.new },
    { value: 3, label: o.experienceLevels.casual },
    { value: 5, label: o.experienceLevels.club },
    { value: 7, label: o.experienceLevels.strong },
  ];
  const settings = useSettings();
  const [name, setName] = useState('');
  const [level, setLevel] = useState<number>(3);

  const finish = () => {
    settings.set({ hasOnboarded: true, playerName: name.trim() || t.common.player });
    settings.setLastGame({ level });
    router.replace('/');
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <AppText variant="overline" color="primary">
          {o.welcome}
        </AppText>
        <AppText variant="display">
          Chess<AppText variant="display" color="accent">360</AppText>
        </AppText>
        <AppText color="textMuted">{o.tagline}</AppText>
      </View>

      <View style={styles.preview} accessible accessibilityLabel={o.boardPreview}>
        <ChessBoard
          fen={START_FEN}
          size={232}
          orientation="w"
          movableColors={[]}
          pieceSet={settings.pieceSet}
          showCoordinates={false}
          showLegalMoves={false}
          animate={false}
        />
      </View>

      <View style={styles.field}>
        <AppText variant="overline" color="textMuted">
          {o.yourName}
        </AppText>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={t.common.player}
          placeholderTextColor={colors.textFaint}
          maxLength={24}
          autoCapitalize="words"
          accessibilityLabel={o.yourName}
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />
      </View>

      <View style={styles.field}>
        <AppText variant="overline" color="textMuted">
          {o.yourExperience}
        </AppText>
        <Segmented label={o.experience} options={experience} value={level} onChange={setLevel} />
        <AppText variant="caption" color="textMuted">
          {o.experienceHint}
        </AppText>
      </View>

      <Button label={o.start} icon="play" onPress={finish} style={styles.cta} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.sm, marginTop: spacing.xl },
  preview: { alignItems: 'center', marginVertical: spacing.md },
  field: { gap: spacing.sm },
  input: { minHeight: 52, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: spacing.lg, fontSize: 16 },
  cta: { marginTop: 'auto' },
});
