import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Text } from '@/components/ui/text';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useServers } from '@/src/hooks/useServers';
import { useHomeData } from '@/src/hooks/useHomeData';
import { useCatalogRegion } from '@/src/hooks/useCatalogRegion';
import type { RootStackScreenProps } from '@/src/navigation/types';

/** The full intro runs for three seconds, including the final fade. */
const INTRO_MS = 3000;
const EXIT_MS = 480;
const EXIT_START_MS = INTRO_MS - EXIT_MS;
const LETTER_START_MS = 220;
const LETTER_STAGGER_MS = 55;
const SWEEP_START_MS = 1120;
const SWEEP_MS = 560;
const PUNCH_START_MS = 1320;
const TAGLINE_START_MS = 1580;

const WORDMARK = 'CoFFe House';
const WORDMARK_BREAK = WORDMARK.indexOf(' ');
const ACCENT = '#F1263C';

/**
 * A Nightflix-style cold-start intro: the app icon lands, the CoFFe House
 * wordmark builds letter by letter, a light sweep and a small punch land, then
 * the tagline appears before the whole screen fades away.
 *
 * Boot work still runs in the background, but it never holds the intro on
 * screen. Home owns its own skeleton/retry states.
 */
export const SplashScreen = ({ navigation }: RootStackScreenProps<'Splash'>) => {
  const { width: windowWidth } = useWindowDimensions();
  const { refreshBuiltInServers } = useServers();
  const { prefetch } = useHomeData();
  const { loaded: regionLoaded } = useCatalogRegion();

  const didNavigateRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const bootFnsRef = useRef({ refreshBuiltInServers, prefetch });
  bootFnsRef.current = { refreshBuiltInServers, prefetch };

  const [wordmarkWidth, setWordmarkWidth] = useState(0);

  const exitOpacity = useSharedValue(1);
  const exitScale = useSharedValue(1);
  const iconOpacity = useSharedValue(0);
  const iconScale = useSharedValue(0.86);
  const glow = useSharedValue(0);
  const sweep = useSharedValue(0);
  const punch = useSharedValue(1);
  const taglineOpacity = useSharedValue(0);
  const taglineTranslate = useSharedValue(14);

  const goMain = useCallback(() => {
    if (didNavigateRef.current) return;
    didNavigateRef.current = true;
    navigation.replace('Main');
  }, [navigation]);

  useEffect(() => {
    const timers = timersRef.current;

    glow.value = withTiming(1, {
      duration: 700,
      easing: Easing.out(Easing.cubic),
    });
    iconOpacity.value = withTiming(1, {
      duration: 460,
      easing: Easing.out(Easing.cubic),
    });
    iconScale.value = withTiming(1, {
      duration: 720,
      easing: Easing.out(Easing.back(1.35)),
    });

    sweep.value = withDelay(
      SWEEP_START_MS,
      withTiming(1, {
        duration: SWEEP_MS,
        easing: Easing.inOut(Easing.cubic),
      }),
    );
    punch.value = withDelay(
      PUNCH_START_MS,
      withSequence(
        withTiming(1.055, {
          duration: 160,
          easing: Easing.out(Easing.cubic),
        }),
        withTiming(1, {
          duration: 300,
          easing: Easing.out(Easing.cubic),
        }),
      ),
    );
    taglineOpacity.value = withDelay(
      TAGLINE_START_MS,
      withTiming(1, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
      }),
    );
    taglineTranslate.value = withDelay(
      TAGLINE_START_MS,
      withTiming(0, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
      }),
    );

    timers.push(
      setTimeout(() => {
        exitOpacity.value = withTiming(0, {
          duration: EXIT_MS,
          easing: Easing.inOut(Easing.quad),
        });
        exitScale.value = withTiming(1.06, {
          duration: EXIT_MS,
          easing: Easing.in(Easing.quad),
        });
      }, EXIT_START_MS),
    );
    timers.push(setTimeout(goMain, INTRO_MS));

    return () => {
      timers.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, [
    exitOpacity,
    exitScale,
    glow,
    goMain,
    iconOpacity,
    iconScale,
    punch,
    sweep,
    taglineOpacity,
    taglineTranslate,
  ]);

  // A stray Back press during the intro must not close the app.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => true,
    );
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!regionLoaded) return;

    let cancelled = false;
    void (async () => {
      const { refreshBuiltInServers: refreshServers, prefetch: prefetchHome } =
        bootFnsRef.current;
      // Fire-and-forget: a slow server list or TMDB request must never keep
      // the intro on screen. Home renders its own skeleton if needed.
      await Promise.allSettled([refreshServers(), prefetchHome()]);
      if (cancelled) return;
    })();

    return () => {
      cancelled = true;
    };
  }, [regionLoaded]);

  const exitStyle = useAnimatedStyle(() => ({
    opacity: exitOpacity.value,
    transform: [{ scale: exitScale.value }],
  }));
  const iconStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.value,
    transform: [{ scale: iconScale.value }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.16 + glow.value * 0.3,
    transform: [{ scale: 0.82 + glow.value * 0.28 }],
  }));
  const wordmarkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: punch.value }],
  }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineTranslate.value }],
  }));
  const sweepStyle = useAnimatedStyle(() => {
    const sweepWidth = Math.max(56, wordmarkWidth * 0.24);
    return {
      width: sweepWidth,
      opacity: sweep.value > 0 && sweep.value < 1 ? 0.8 : 0,
      transform: [
        {
          translateX:
            -sweepWidth + sweep.value * (wordmarkWidth + sweepWidth * 2),
        },
      ],
    };
  });

  const isWide = windowWidth >= 900;
  const logoSize = isWide
    ? Math.min(windowWidth * 0.19, 216)
    : Math.min(windowWidth * 0.34, 156);
  const fontSize = isWide
    ? Math.min(windowWidth * 0.052, 64)
    : Math.min(windowWidth * 0.1, 44);

  return (
    <Animated.View style={[styles.root, exitStyle]} pointerEvents="none">
      <LinearGradient
        colors={['#16050A', '#080B19', '#000000', '#04111B']}
        locations={[0, 0.34, 0.7, 1]}
        start={{ x: 0.18, y: 0 }}
        end={{ x: 0.82, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.center}>
        <View
          style={[
            styles.iconStage,
            { width: logoSize + 60, height: logoSize + 46 },
          ]}
        >
          <Animated.View
            style={[
              styles.iconGlow,
              {
                width: logoSize * 1.5,
                height: logoSize * 1.5,
                borderRadius: logoSize * 0.75,
              },
              glowStyle,
            ]}
          />
          <Animated.View
            style={[
              styles.iconFrame,
              {
                width: logoSize + 18,
                height: logoSize + 18,
                borderRadius: (logoSize + 18) * 0.24,
              },
              iconStyle,
            ]}
          >
            <Image
              accessible
              accessibilityLabel="CoFFe House"
              source={require('../../assets/applogo/coffe-house-icon.png')}
              style={{
                width: logoSize,
                height: logoSize,
                borderRadius: logoSize * 0.22,
              }}
              resizeMode="cover"
            />
          </Animated.View>
        </View>

        <Animated.View style={[styles.wordmarkBlock, wordmarkStyle]}>
          <View
            style={styles.wordmarkRow}
            onLayout={(event) => setWordmarkWidth(event.nativeEvent.layout.width)}
          >
            {Array.from(WORDMARK).map((character, index) => {
              if (character === ' ') {
                return (
                  <View
                    key={`space-${index}`}
                    style={{ width: fontSize * 0.34 }}
                  />
                );
              }
              return (
                <WordmarkLetter
                  key={`${character}-${index}`}
                  character={character}
                  color={index < WORDMARK_BREAK ? ACCENT : '#FFFFFF'}
                  delay={LETTER_START_MS + index * LETTER_STAGGER_MS}
                  fontSize={fontSize}
                />
              );
            })}

            <Animated.View style={[styles.sweep, sweepStyle]} pointerEvents="none">
              <LinearGradient
                colors={[
                  'rgba(255,255,255,0)',
                  'rgba(255,255,255,0.92)',
                  'rgba(255,255,255,0)',
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ flex: 1 }}
              />
            </Animated.View>
          </View>
        </Animated.View>

        <Animated.View style={[styles.tagline, taglineStyle]}>
          <Text size="sm" className="text-center text-muted-foreground">
            Your coffee. Your cinema.
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
};

const WordmarkLetter = ({
  character,
  color,
  delay,
  fontSize,
}: {
  character: string;
  color: string;
  delay: number;
  fontSize: number;
}) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, {
        duration: 300,
        easing: Easing.out(Easing.back(1.25)),
      }),
    );
  }, [delay, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: (1 - progress.value) * 24 },
      { scale: 0.72 + progress.value * 0.28 },
    ],
  }));

  return (
    <Animated.Text
      style={[
        styles.letter,
        { color, fontSize, lineHeight: fontSize * 1.08 },
        style,
      ]}
    >
      {character}
    </Animated.Text>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  iconStage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlow: {
    position: 'absolute',
    backgroundColor: 'rgba(211,47,47,0.42)',
  },
  iconFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(211,47,47,0.5)',
    backgroundColor: 'rgba(255,255,255,0.025)',
    shadowColor: '#F1263C',
    shadowOpacity: 0.35,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  wordmarkBlock: {
    marginTop: 10,
    alignItems: 'center',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    overflow: 'hidden',
    paddingHorizontal: 2,
  },
  letter: {
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  sweep: {
    position: 'absolute',
    top: -18,
    bottom: -18,
    left: 0,
    width: 64,
  },
  tagline: {
    marginTop: 18,
    minHeight: 24,
  },
});
