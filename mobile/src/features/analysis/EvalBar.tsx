import { StyleSheet, View } from 'react-native';

import { formatScore, type EngineScore } from '@/engine/uci';
import { AppText } from '@/ui/components/AppText';
import { useT } from '@/i18n';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius } from '@/ui/theme/tokens';
import { evalBarShare } from './classify';

/** Horizontal evaluation bar, White on the left. */
export function EvalBar({ cp, score, width }: { cp: number | null; score: EngineScore | null; width: number }) {
  const { colors } = useTheme();
  const t = useT();
  const share = cp === null ? 0.5 : evalBarShare(cp);
  const label = cp === null ? '–' : score ? formatScore(score) : cp === 0 ? '0.0' : cp > 0 ? '1-0' : '0-1';
  return (
    <View
      style={[styles.bar, { width, backgroundColor: '#1B2340', borderColor: colors.border }]}
      accessibilityLabel={t.review.evaluation(label)}
    >
      <View style={[styles.white, { width: width * share }]} />
      <View style={styles.label}>
        <AppText variant="caption" style={{ color: share >= 0.5 ? '#1B2340' : '#F6F8FF', fontWeight: '800' }}>
          {label}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 22, borderRadius: radius.sm, overflow: 'hidden', borderWidth: 1, alignSelf: 'center' },
  white: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#F6F8FF' },
  label: { ...StyleSheet.absoluteFill, justifyContent: 'center', paddingHorizontal: 8 },
});
