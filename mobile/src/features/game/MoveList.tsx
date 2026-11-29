import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { useT } from '@/i18n';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius, spacing } from '@/ui/theme/tokens';

interface MoveListProps {
  sans: readonly string[];
  /** Index of the highlighted ply (0-based), or -1 for the start position. */
  activePly: number;
  /** Move number of the first ply (for games started from a FEN). */
  startMoveNumber?: number;
  /** Whether the first ply was played by Black. */
  startsWithBlack?: boolean;
  onSelectPly?: (ply: number) => void;
}

/** Horizontally scrolling move list in standard "1. e4 e5" notation. */
export function MoveList({ sans, activePly, startMoveNumber = 1, startsWithBlack = false, onSelectPly }: MoveListProps) {
  const { colors } = useTheme();
  const t = useT();
  const ref = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (activePly === sans.length - 1) ref.current?.scrollToEnd({ animated: true });
  }, [activePly, sans.length]);

  if (sans.length === 0) {
    return (
      <View style={[styles.empty, { borderColor: colors.border }]}>
        <AppText variant="caption" color="textFaint">
          {t.game.noMoves}
        </AppText>
      </View>
    );
  }

  const offset = startsWithBlack ? 1 : 0;
  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      accessibilityLabel={t.game.moveHistory}
    >
      {sans.map((san, i) => {
        const absolute = i + offset;
        const moveNo = startMoveNumber + Math.floor(absolute / 2);
        const white = absolute % 2 === 0;
        const active = i === activePly;
        return (
          <View key={i} style={styles.item}>
            {white || i === 0 ? (
              <AppText variant="caption" color="textFaint">
                {moveNo}.{white ? '' : '..'}
              </AppText>
            ) : null}
            <Pressable
              disabled={!onSelectPly}
              onPress={() => onSelectPly?.(i)}
              accessibilityRole={onSelectPly ? 'button' : 'text'}
              accessibilityLabel={t.game.moveLabel(moveNo, white ? 'w' : 'b', san)}
              style={[styles.san, active && { backgroundColor: colors.surfaceRaised, borderColor: colors.primary }]}
            >
              <AppText variant="bodyStrong" style={{ color: active ? colors.primary : colors.text }}>
                {san}
              </AppText>
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  san: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm, borderWidth: 1, borderColor: 'transparent', minHeight: 36, justifyContent: 'center' },
  empty: { height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed' },
});
