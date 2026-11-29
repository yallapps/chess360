import { useWindowDimensions } from 'react-native';

/**
 * Board edge length that fits the screen: full width on phones, bounded by the
 * available height (leaving room for player bars and controls) and capped on tablets.
 */
export function useBoardSize(reservedHeight = 330, horizontalPadding = 16): number {
  const { width, height } = useWindowDimensions();
  const size = Math.min(width - horizontalPadding * 2, height - reservedHeight, 620);
  // Multiple of 8 keeps square edges on whole pixels.
  return Math.max(240, Math.floor(size / 8) * 8);
}
