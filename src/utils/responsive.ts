import { useWindowDimensions } from 'react-native';
import {
  moderateScale,
  moderateVerticalScale,
  scale,
  verticalScale,
} from 'react-native-size-matters';

export { moderateScale, moderateVerticalScale, scale, verticalScale };

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isCompactWidth = width < 380;
  const isCompactHeight = height < 700;
  const isTablet = width >= 600;

  return {
    width,
    height,
    isCompactWidth,
    isCompactHeight,
    isTablet,
    s: scale,
    vs: verticalScale,
    ms: (size: number, factor = 0.45) =>
      Math.round(moderateScale(size, factor)),
    mvs: (size: number, factor = 0.45) =>
      Math.round(moderateVerticalScale(size, factor)),
    font: (size: number) => Math.round(moderateScale(size, 0.38)),
    space: (px: number) => Math.round(scale(px)),
    maxContentWidth: isTablet ? 580 : width,
  };
}
