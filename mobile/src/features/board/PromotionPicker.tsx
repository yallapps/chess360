import { Pressable, StyleSheet, View } from 'react-native';

import type { Color, PromotionPiece } from '@/domain/chess/types';
import type { PieceSetId } from '@/state/settingsStore';
import { Icon } from '@/ui/components/Icon';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { useT } from '@/i18n';
import { Piece, pieceName } from './pieces/Piece';

const CHOICES: PromotionPiece[] = ['q', 'n', 'r', 'b'];

interface Props {
  color: Color;
  pieceSet: PieceSetId;
  cell: number;
  column: number;
  /** Whether the promotion square is on the top edge of the board as displayed. */
  fromTop: boolean;
  onPick: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

export function PromotionPicker({ color, pieceSet, cell, column, fromTop, onPick, onCancel }: Props) {
  const { colors } = useTheme();
  const t = useT();
  const items = fromTop ? CHOICES : [...CHOICES].reverse();
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Pressable
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel={t.board.cancelPromotion}
      />
      <View
        style={[
          styles.column,
          { left: column * cell, width: cell, backgroundColor: colors.surface, borderColor: colors.primary },
          fromTop ? { top: 0 } : { bottom: 0 },
        ]}
      >
        {items.map((p) => (
          <Pressable
            key={p}
            onPress={() => onPick(p)}
            accessibilityRole="button"
            accessibilityLabel={t.board.promoteTo(pieceName(color, p))}
            style={({ pressed }) => [{ width: cell, height: cell }, pressed && { backgroundColor: colors.surfaceRaised }]}
          >
            <Piece color={color} type={p} size={cell} set={pieceSet} />
          </Pressable>
        ))}
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel={t.board.cancelPromotion}
          style={[styles.cancel, { height: cell * 0.6 }]}
        >
          <Icon name="close" color={colors.textMuted} size={18} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { position: 'absolute', borderWidth: 2, borderRadius: 8, overflow: 'hidden', elevation: 8 },
  cancel: { alignItems: 'center', justifyContent: 'center' },
});
