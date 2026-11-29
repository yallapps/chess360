import { memo } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

/**
 * Minimal line-icon set drawn on a 24×24 grid (original artwork). Kept local to
 * avoid an icon-font dependency for the handful of glyphs the app needs.
 */
const ICONS = {
  home: 'M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-5.5h-5V21H5a1 1 0 0 1-1-1z',
  play: 'M8 5.5v13l10.5-6.5z',
  puzzle:
    'M10 4h4v2.2a1.8 1.8 0 1 0 3.6 0V4H20v6h-2.2a1.8 1.8 0 1 0 0 3.6H20V20h-6v-2.2a1.8 1.8 0 1 0-3.6 0V20H4v-6h2.2a1.8 1.8 0 1 0 0-3.6H4V4h6',
  book: 'M5 4.5h5.5A2.5 2.5 0 0 1 13 7v13a2 2 0 0 0-2-2H5zM19 4.5h-3.5A2.5 2.5 0 0 0 13 7v13a2 2 0 0 1 2-2h4z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-3.8 3.9-6 7.5-6s6.7 2.2 7.5 6',
  settings:
    'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM19.4 13.5l1.6 1.2-1.8 3.2-1.9-.7a7.4 7.4 0 0 1-1.9 1.1l-.3 2h-3.7l-.3-2a7.4 7.4 0 0 1-1.9-1.1l-1.9.7-1.8-3.2 1.6-1.2a7.6 7.6 0 0 1 0-3l-1.6-1.2 1.8-3.2 1.9.7a7.4 7.4 0 0 1 1.9-1.1l.3-2h3.7l.3 2a7.4 7.4 0 0 1 1.9 1.1l1.9-.7 1.8 3.2-1.6 1.2a7.6 7.6 0 0 1 0 3z',
  chevronRight: 'M9.5 5.5 16 12l-6.5 6.5',
  chevronLeft: 'M14.5 5.5 8 12l6.5 6.5',
  chevronsLeft: 'M12 5.5 5.5 12l6.5 6.5M18.5 5.5 12 12l6.5 6.5',
  chevronsRight: 'M12 5.5 18.5 12 12 18.5M5.5 5.5 12 12l-6.5 6.5',
  flag: 'M5.5 21V4.5M5.5 5h11l-2 4 2 4h-11',
  handshake: 'M3 12.5 7 8.5l3 1.5 3-2 4 1 4 3.5M7 8.5l-4 4 4.5 4.5 1.5-1.5M21 12.5 16.5 17l-3-3M10.5 14.5l2 2M9 16l2 2',
  undo: 'M9 7.5 4.5 12 9 16.5M5 12h9.5a5 5 0 0 1 0 10H12',
  flip: 'M7 4v14M7 4 4 7M7 4l3 3M17 20V6M17 20l-3-3M17 20l3-3',
  cpu: 'M7 7h10v10H7zM10 10h4v4h-4zM9.5 3.5V7M14.5 3.5V7M9.5 17v3.5M14.5 17v3.5M3.5 9.5H7M3.5 14.5H7M17 9.5h3.5M17 14.5h3.5',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.3 3.3-5.3 6.5-5.3s5.9 2 6.5 5.3M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.9c1.8.7 3.1 2.5 3.5 5.1',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3.5 3.5 0 0 0 3.8 4.2M16 6h3.5a3.5 3.5 0 0 1-3.8 4.2M12 13v4M8.5 20.5h7M10 17h4l.5 3.5h-5z',
  chart: 'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3',
  crown: 'M4 18h16M4.5 15 3 7l5 3.5L12 5l4 5.5L21 7l-1.5 8z',
  share: 'M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12v7.5h14V12',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5 9.5 17 19 7.5',
  bolt: 'M13 3 5 13.5h6L10.5 21 19 10.5h-6z',
  history: 'M3.5 12a8.5 8.5 0 1 0 2.5-6M3.5 4.5V9H8M12 8v4.5l3 2',
  search: 'M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15.5 15.5 21 21',
  lock: 'M6.5 11h11v9.5h-11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  sparkle: 'M12 3.5 13.8 10.2 20.5 12l-6.7 1.8L12 20.5l-1.8-6.7L3.5 12l6.7-1.8z',
  refresh: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4v4.5H15',
  trash: 'M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 14h9l1-14',
} as const;

export type IconName = keyof typeof ICONS | 'dot';

interface IconProps {
  name: IconName;
  size?: number;
  color: ColorValue;
  strokeWidth?: number;
  filled?: boolean;
}

export const Icon = memo(function Icon({ name, size = 22, color, strokeWidth = 1.8, filled = false }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      {name === 'dot' ? (
        <Circle cx={12} cy={12} r={4} fill={color} />
      ) : (
        <Path
          d={ICONS[name]}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={filled ? color : 'none'}
        />
      )}
    </Svg>
  );
});
