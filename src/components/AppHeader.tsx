import { StyleSheet, View } from 'react-native';
import { HStack } from '@/components/ui/hstack';
import { Box } from '@/components/ui/box';
import { Text } from '@/components/ui/text';
import { FlickLogo } from '@/src/components/FlickLogo';
import type { ReactNode } from 'react';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { usePalette } from '@/src/hooks/usePalette';
// Display version from `APP_VERSION` in `.env` (via app.config → expoConfig).
import { getAppVersion } from '@/src/utils/appVersion';

interface AppHeaderProps {
  right?: ReactNode;
  paddingHorizontal?: number;
  /**
   * 0 → 1 scroll progress driving the sticky-header reveal: 0 while the
   * header still sits over unscrolled content (fully transparent, no
   * backdrop), 1 once the screen has scrolled past its fade distance
   * (translucent plate + hairline border, logo slightly shrunk). Omit for a
   * static, always-transparent header (e.g. non-scrolling contexts).
   */
  progress?: SharedValue<number>;
  /**
   * Safe-area top inset (`useSafeAreaInsets().top`), applied as internal
   * padding rather than an external offset so the animated backdrop covers
   * the status bar strip too - otherwise that strip stays transparent while
   * the row below it turns solid, giving a visibly two-toned header.
   */
  topInset?: number;
}

// Logo starts slightly oversized (1.3x) while unscrolled/over the hero, and
// settles to its natural size (1x) once fully scrolled - the version text's
// left padding scales by the same factor so its gap from the logo shrinks
// in proportion instead of looking fixed while everything around it moves.
const LOGO_SCALE_RANGE: [number, number] = [1.3, 1];
const VERSION_PADDING_LEFT_BASE = 0; // px, matches Tailwind's `pl-2`

export const AppHeader = ({
  right,
  paddingHorizontal = 16,
  progress,
  topInset = 0,
}: AppHeaderProps) => {
  const { colors } = usePalette();

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress?.value ?? 0,
  }));

  const logoStyle = useAnimatedStyle(() => {
    const p = progress?.value ?? 0;
    const scale = interpolate(p, [0, 1], LOGO_SCALE_RANGE, Extrapolation.CLAMP);
    return {
      transform: [
        { scale },
        { translateY: interpolate(p, [0, 1], [0, -2], Extrapolation.CLAMP) },
      ],
    };
  });

  const versionStyle = useAnimatedStyle(() => {
    const p = progress?.value ?? 0;
    const scale = interpolate(p, [0, 1], LOGO_SCALE_RANGE, Extrapolation.CLAMP);
    return {
      paddingLeft: VERSION_PADDING_LEFT_BASE + (scale - 1) * 10,
    };
  });

  return (
    <Box className="relative" style={{ paddingTop: topInset }}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }, backdropStyle]}
        pointerEvents="none"
      >
        <View
          style={[
            styles.hairline,
            { backgroundColor: colors.hairline },
          ]}
        />
      </Animated.View>

      <HStack
        className="items-center space-between"
        style={{
          paddingHorizontal,
          paddingTop: 10,
          paddingBottom: 6,
          minHeight: 48,
        }}
      >
        <Animated.View style={logoStyle}>
          <Box style={{ width: 120, height: 32 }}>
            <FlickLogo width={120} height={32} />
          </Box>
        </Animated.View>

        <HStack space="sm" className="items-center">
          <Animated.View style={versionStyle}>
            <Text
              style={{
                fontSize: 10,
                letterSpacing: 0.4,
                color: colors.textDim,
              }}
            >
              v{getAppVersion()}
            </Text>
          </Animated.View>
          {right}
        </HStack>
      </HStack>
    </Box>
  );
};

const styles = StyleSheet.create({
  hairline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});
