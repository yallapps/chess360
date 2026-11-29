import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { START_FEN } from '@/domain/chess/rules';
import { ChessBoard } from '@/features/board/ChessBoard';
import { useSettings } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Segmented } from '@/ui/components/Segmented';
import { Screen } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius, spacing } from '@/ui/theme/tokens';

const EXPERIENCE = [
  { value: 1, label: 'New' },
  { value: 3, label: 'Casual' },
  { value: 5, label: 'Club' },
  { value: 7, label: 'Strong' },
] as const;

export default function Onboarding() {
  const { colors } = useTheme();
  const settings = useSettings();
  const [name, setName] = useState('');
  const [level, setLevel] = useState<number>(3);

  const finish = () => {
    settings.set({ hasOnboarded: true, playerName: name.trim() || 'Player' });
    settings.setLastGame({ level });
    router.replace('/');
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <AppText variant="overline" color="primary">
          Welcome to
        </AppText>
        <AppText variant="display">
          Chess<AppText variant="display" color="accent">360</AppText>
        </AppText>
        <AppText color="textMuted">Play Stockfish at your level, offline, with every rule of chess enforced.</AppText>
      </View>

      <View style={styles.preview} accessible accessibilityLabel="Chess board preview">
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
          Your name
        </AppText>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Player"
          placeholderTextColor={colors.textFaint}
          maxLength={24}
          autoCapitalize="words"
          accessibilityLabel="Your name"
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />
      </View>

      <View style={styles.field}>
        <AppText variant="overline" color="textMuted">
          Your experience
        </AppText>
        <Segmented label="Experience" options={[...EXPERIENCE]} value={level} onChange={setLevel} />
        <AppText variant="caption" color="textMuted">
          Sets the starting difficulty. You can change it before every game.
        </AppText>
      </View>

      <Button label="Start playing" icon="play" onPress={finish} style={styles.cta} />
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
