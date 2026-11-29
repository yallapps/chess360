import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatClock, remainingAt, type ClockState } from '@/domain/chess/clock';
import type { Color, PieceSymbol } from '@/domain/chess/types';
import type { PieceSetId } from '@/state/settingsStore';
import { Piece } from '@/features/board/pieces/Piece';
import { AppText } from '@/ui/components/AppText';
import { Icon, type IconName } from '@/ui/components/Icon';
import { useT } from '@/i18n';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius, spacing } from '@/ui/theme/tokens';

interface PlayerBarProps {
  name: string;
  subtitle?: string;
  icon: IconName;
  color: Color;
  /** Pieces this player has captured. */
  captured: PieceSymbol[];
  advantage: number;
  pieceSet: PieceSetId;
  clock: ClockState | null;
  active: boolean;
  thinking?: boolean;
}

export function PlayerBar(props: PlayerBarProps) {
  const { name, subtitle, icon, color, captured, advantage, pieceSet, clock, active, thinking } = props;
  const { colors } = useTheme();
  const t = useT();
  const capturedColor: Color = color === 'w' ? 'b' : 'w';

  return (
    <View style={styles.row}>
      <View style={[styles.avatar, { backgroundColor: colors.surfaceRaised, borderColor: active ? colors.primary : colors.border }]}>
        <Icon name={icon} color={active ? colors.primary : colors.textMuted} size={20} />
      </View>
      <View style={styles.info}>
        <View style={styles.nameRow}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {name}
          </AppText>
          {thinking ? (
            <AppText variant="caption" color="accent">
              {t.game.thinkingShort}
            </AppText>
          ) : subtitle ? (
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        <View style={styles.captured} accessibilityLabel={t.game.captured(captured.length, advantage)}>
          {captured.map((p, i) => (
            <View key={`${p}${i}`} style={styles.capturedPiece}>
              <Piece color={capturedColor} type={p} size={18} set={pieceSet} />
            </View>
          ))}
          {advantage > 0 ? (
            <AppText variant="caption" color="textMuted" style={styles.advantage}>
              +{advantage}
            </AppText>
          ) : null}
        </View>
      </View>
      {clock ? <LiveClock clock={clock} color={color} name={name} /> : null}
    </View>
  );
}

/** Re-renders itself only, ~10 times per second while running. */
function LiveClock({ clock, color, name }: { clock: ClockState; color: Color; name: string }) {
  const { colors } = useTheme();
  const t = useT();
  const running = clock.running === color;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [running]);

  const ms = remainingAt(clock, color, running ? now : Date.now());
  const low = ms < 20_000;
  const text = formatClock(ms);
  return (
    <View
      accessibilityRole="timer"
      accessibilityLabel={t.game.clock(name, text)}
      style={[
        styles.clock,
        {
          backgroundColor: running ? (low ? colors.danger : colors.text) : colors.surfaceRaised,
          borderColor: running ? 'transparent' : colors.border,
        },
      ]}
    >
      <AppText variant="mono" style={{ color: running ? colors.background : colors.textMuted }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52 },
  avatar: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  info: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  captured: { flexDirection: 'row', alignItems: 'center', minHeight: 18, flexWrap: 'wrap' },
  capturedPiece: { marginRight: -6 },
  advantage: { marginLeft: spacing.sm },
  clock: { borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, minWidth: 92, alignItems: 'flex-end', borderWidth: 1 },
});
