import { useWindowDimensions } from 'react-native';

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isCompactWidth = width < 380;
  const isCompactHeight = height < 700;
  const isTablet = width >= 600;

  const scale = Math.min(Math.max(width / 390, 0.85), 1.25);

  return {
    width,
    height,
    isCompactWidth,
    isCompactHeight,
    isTablet,
    scale,
    font: (size: number) => Math.round(size * scale),
    space: (px: number) => Math.round(px * scale),
    maxContentWidth: isTablet ? 560 : width,
  };
}
