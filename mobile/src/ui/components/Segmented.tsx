import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';
import { AppText } from './AppText';

interface Option<T> {
  value: T;
  label: string;
  accessibilityLabel?: string;
}

interface SegmentedProps<T> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Wraps options onto several lines instead of squeezing them. */
  wrap?: boolean;
  label: string;
}

export function Segmented<T extends string | number | null>({ options, value, onChange, wrap, label }: SegmentedProps<T>) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.group, wrap && styles.wrap, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.accessibilityLabel ?? o.label}
            accessibilityState={{ selected, checked: selected }}
            style={[styles.option, wrap && styles.wrapOption, selected && { backgroundColor: colors.primary }]}
          >
            <AppText variant="caption" style={{ color: selected ? colors.primaryText : colors.text, fontWeight: '700' }}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', borderRadius: radius.md, borderWidth: 1, padding: 3, gap: 3 },
  wrap: { flexWrap: 'wrap' },
  option: { flex: 1, minHeight: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm },
  wrapOption: { flexBasis: '30%', flexGrow: 1 },
});
