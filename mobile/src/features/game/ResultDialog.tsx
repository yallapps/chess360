import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { GameState } from '@/domain/game/gameState';
import { Button } from '@/ui/components/Button';
import { Dialog } from '@/ui/components/Dialog';
import { Icon } from '@/ui/components/Icon';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius, spacing } from '@/ui/theme/tokens';
import { describeOutcome, describeReason } from './describe';

interface Props {
  game: GameState;
  visible: boolean;
  onClose: () => void;
  onRematch: () => void;
}

export function ResultDialog({ game, visible, onClose, onRematch }: Props) {
  const { colors } = useTheme();
  const { outcome, config } = game;
  if (!outcome) return null;

  let title: string;
  let tone: 'success' | 'danger' | 'accent';
  if (config.mode === 'computer') {
    if (outcome.winner === null) {
      title = 'Draw';
      tone = 'accent';
    } else if (outcome.winner === config.playerColor) {
      title = 'You won!';
      tone = 'success';
    } else {
      title = 'Stockfish wins';
      tone = 'danger';
    }
  } else {
    title = outcome.winner === null ? 'Draw' : outcome.winner === 'w' ? 'White wins' : 'Black wins';
    tone = outcome.winner === null ? 'accent' : 'success';
  }

  const message =
    config.mode === 'computer' ? `${outcome.result} · ${describeReason(outcome.reason)}` : `${outcome.result} · ${describeOutcome(outcome)}`;

  return (
    <Dialog
      visible={visible}
      title={title}
      message={message}
      onDismiss={onClose}
      actions={
        <>
          <Button label="Rematch" icon="refresh" onPress={onRematch} />
          <Button
            label="Review game"
            icon="search"
            variant="secondary"
            onPress={() => {
              onClose();
              router.push(`/games/${game.id}`);
            }}
          />
          <Button label="View board" variant="ghost" onPress={onClose} />
        </>
      }
    >
      <View style={[styles.emblem, { borderColor: colors[tone], backgroundColor: colors.surfaceRaised }]}>
        <Icon name={tone === 'success' ? 'trophy' : tone === 'danger' ? 'flag' : 'handshake'} color={colors[tone]} size={34} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  emblem: {
    position: 'absolute',
    right: spacing.xl,
    top: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
