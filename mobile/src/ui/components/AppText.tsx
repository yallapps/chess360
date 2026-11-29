import { Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { typography, type Palette, type TypographyVariant } from '../theme/tokens';

interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: keyof Palette;
  align?: TextStyle['textAlign'];
}

export function AppText({ variant = 'body', color = 'text', align, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[typography[variant] as TextStyle, { color: colors[color], textAlign: align }, style]}
    />
  );
}
