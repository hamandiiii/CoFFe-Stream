import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Defs,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { Text } from '@/components/ui/text';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { usePalette } from '@/src/hooks/usePalette';

/**
 * Boot intro shown as an OVERLAY above the mounted app — never as a route.
 *
 * That distinction is the whole point: the old implementation navigated
 * Splash → Main with `animation: 'fade'`, so the intro's own fade-out and the
 * navigator's fade overlapped into one abrupt cut (and iOS — where the first
 * frame lands later — lost the beginning of the animation entirely).
 * Mounting the app first also means Home is already fetching artwork while
 * the wordmark builds, so the reveal lands on a warm screen.
 */

const ACCENT_FALLBACK = '#F1263C';

/** Full timeline for a cold start. */
const COLD = {
  icon: 120,
  letters: 260,
  letterStagger: 45,
  letterDur: 320,
  sweep: 1000,
  sweepDur: 520,
  punch: 1140,
  tagline: 1380,
  progressStart: 300,
  holdEnd: 3000,
  fade: 360,
};

/** Warm start in the same session: keep the identity, lose the wait. */
const WARM = {
  ...COLD,
  letters: 120,
  letterStagger: 28,
  sweep: 620,
  sweepDur: 360,
  punch: 760,
  tagline: 900,
  holdEnd: 1200,
  fade: 260,
};

/** Reduced-motion: one calm plate, no letter choreography. */
const CALM = {
  ...COLD,
  letters: 0,
  letterStagger: 0,
  letterDur: 200,
  sweep: 100,
  sweepDur: 200,
  punch: 0,
  tagline: 200,
  holdEnd: 900,
  fade: 300,
};

const WORDMARK = 'CoFFe House';
const WORDMARK_BREAK = WORDMARK.indexOf(' ');

/** Only the first mount per app session gets the full cold-start intro. */
let playedThisSession = false;

interface IntroOverlayProps {
  onFinish: () => void;
}

export const IntroOverlay = ({ onFinish }: IntroOverlayProps) => {
  const { colors, type } = usePalette();
  const { width } = useWindowDimensions();

  const [reduceMotion, setReduceMotion] = useState(false);
  const [ready, setReady] = useState(false);

  const timeline = reduceMotion ? CALM : playedThisSession ? WARM : COLD;

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finishingRef = useRef(false);

  const fade = useSharedValue(1);
  const lift = useSharedValue(0);
  const iconOpacity = useSharedValue(0);
  const iconScale = useSharedValue(0.86);
  const glow = useSharedValue(0);
  const sweep = useSharedValue(0);
  const punch = useSharedValue(1);
  const taglineOpacity = useSharedValue(0);
  const taglineTranslate = useSharedValue(14);
  const progress = useSharedValue(0);
  const skipHint = useSharedValue(0);

  const [wordmarkWidth, setWordmarkWidth] = useState(0);

  const fadeOut = useCallback(
    (duration: number) => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      playedThisSession = true;
      fade.value = withTiming(
        0,
        { duration, easing: Easing.inOut(Easing.quad) },
        (done) => {
          if (done) runOnJS(onFinish)();
        },
      );
      lift.value = withTiming(1, {
        duration,
        easing: Easing.in(Easing.quad),
      });
    },
    [fade, lift, onFinish],
  );

  // Resolve the accessibility preference before the timeline starts so the
  // calm path never flashes the full choreography.
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) {
          setReduceMotion(value);
          setReady(true);
        }
      })
      .catch(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timers = timersRef.current;

    iconOpacity.value = withDelay(
      timeline.icon,
      withTiming(1, { duration: 460, easing: Easing.out(Easing.cubic) }),
    );
    iconScale.value = withDelay(
      timeline.icon,
      withTiming(1, { duration: 720, easing: Easing.out(Easing.back(1.3)) }),
    );
    glow.value = withTiming(1, {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });

    sweep.value = withDelay(
      timeline.sweep,
      withTiming(1, {
        duration: timeline.sweepDur,
        easing: Easing.inOut(Easing.cubic),
      }),
    );
    punch.value = withDelay(
      timeline.punch,
      withSequence(
        withTiming(1.05, { duration: 160, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }),
      ),
    );
    taglineOpacity.value = withDelay(
      timeline.tagline,
      withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }),
    );
    taglineTranslate.value = withDelay(
      timeline.tagline,
      withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) }),
    );
    skipHint.value = withDelay(
      timeline.tagline + 500,
      withTiming(1, { duration: 320 }),
    );
    progress.value = withDelay(
      timeline.progressStart,
      withTiming(1, {
        duration: Math.max(200, timeline.holdEnd - timeline.progressStart),
        easing: Easing.linear,
      }),
    );

    timers.push(setTimeout(() => fadeOut(timeline.fade), timeline.holdEnd));

    return () => {
      timers.forEach(clearTimeout);
      timersRef.current = [];
    };
    // `timeline` is derived from state that is resolved once before `ready`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // Android back must not close the app mid-intro.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => true,
    );
    return () => subscription.remove();
  }, []);

  const rootStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ scale: 1 + lift.value * 0.04 }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + glow.value * 0.65,
    transform: [{ scale: 0.9 + glow.value * 0.1 }],
  }));
  const iconStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.value,
    transform: [{ scale: iconScale.value }],
  }));
  const wordmarkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: punch.value }],
  }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineTranslate.value }],
  }));
  const skipStyle = useAnimatedStyle(() => ({ opacity: skipHint.value }));
  const progressStyle = useAnimatedStyle(() => {
    const track = Math.min(width * 0.5, 220);
    return { width: Math.max(0, progress.value * track) };
  });
  const sweepStyle = useAnimatedStyle(() => {
    const sweepWidth = Math.max(56, wordmarkWidth * 0.24);
    return {
      width: sweepWidth,
      opacity: sweep.value > 0 && sweep.value < 1 ? 0.85 : 0,
      transform: [
        {
          translateX:
            -sweepWidth + sweep.value * (wordmarkWidth + sweepWidth * 2),
        },
      ],
    };
  });

  const isWide = width >= 900;
  const logoSize = isWide
    ? Math.min(width * 0.16, 208)
    : Math.min(width * 0.32, 152);
  const fontSize = isWide
    ? Math.min(width * 0.05, 60)
    : Math.min(width * 0.098, 42);
  const trackWidth = Math.min(width * 0.5, 220);

  // Keep the wordmark legible on very narrow screens.
  const accent = colors.brand || ACCENT_FALLBACK;

  return (
    <Animated.View style={[styles.root, { backgroundColor: colors.bgCanvas }, rootStyle]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => fadeOut(180)}
        accessibilityRole="button"
        accessibilityLabel="Skip intro"
      >
        <LinearGradient
          colors={[colors.bg, colors.bgCanvas, colors.bgCanvas]}
          locations={[0, 0.62, 1]}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        <Animated.View
          style={[styles.glow, glowStyle]}
          pointerEvents="none"
        >
          <Svg width="100%" height="100%">
            <Defs>
              <RadialGradient id="intro-glow" cx="50%" cy="42%" r="58%">
                <Stop offset="0" stopColor={accent} stopOpacity={0.42} />
                <Stop offset="0.55" stopColor={accent} stopOpacity={0.12} />
                <Stop offset="1" stopColor={accent} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#intro-glow)" />
          </Svg>
        </Animated.View>

        <View style={styles.center}>
          <Animated.View
            style={[
              styles.iconFrame,
              {
                width: logoSize + 20,
                height: logoSize + 20,
                borderRadius: (logoSize + 20) * 0.26,
                borderColor: colors.hairlineStrong,
              },
              iconStyle,
            ]}
          >
            <Image
              accessible
              accessibilityLabel="CoFFe House"
              source={require('../../../assets/applogo/coffe-house-icon.png')}
              style={{
                width: logoSize,
                height: logoSize,
                borderRadius: logoSize * 0.22,
              }}
              resizeMode="cover"
            />
          </Animated.View>

          <Animated.View style={[styles.wordmarkBlock, wordmarkStyle]}>
            <View
              style={styles.wordmarkRow}
              onLayout={(event) =>
                setWordmarkWidth(event.nativeEvent.layout.width)
              }
            >
              {Array.from(WORDMARK).map((character, index) => {
                if (character === ' ') {
                  return (
                    <View
                      key={`space-${index}`}
                      style={{ width: fontSize * 0.32 }}
                    />
                  );
                }
                return (
                  <WordmarkLetter
                    key={`${character}-${index}`}
                    character={character}
                    color={
                      index < WORDMARK_BREAK ? accent : colors.text
                    }
                    delay={timeline.letters + index * timeline.letterStagger}
                    duration={timeline.letterDur}
                    fontSize={fontSize}
                  />
                );
              })}

              <Animated.View
                style={[styles.sweep, sweepStyle]}
                pointerEvents="none"
              >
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
            <Text
              style={[
                type.caption,
                { color: colors.textMuted, textAlign: 'center' },
              ]}
            >
              Your coffee. Your cinema.
            </Text>
          </Animated.View>

          <View
            style={[
              styles.track,
              { width: trackWidth, backgroundColor: colors.hairline },
            ]}
          >
            <Animated.View
              style={[
                styles.trackFill,
                { backgroundColor: accent },
                progressStyle,
              ]}
            />
          </View>
        </View>

        <Animated.View style={[styles.skipHint, skipStyle]} pointerEvents="none">
          <Text style={[type.micro, { color: colors.textDim }]}>
            TAP TO SKIP
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

const WordmarkLetter = ({
  character,
  color,
  delay,
  duration,
  fontSize,
}: {
  character: string;
  color: string;
  delay: number;
  duration: number;
  fontSize: number;
}) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, {
        duration,
        easing: Easing.out(Easing.back(1.2)),
      }),
    );
  }, [delay, duration, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: (1 - progress.value) * 22 },
      { scale: 0.74 + progress.value * 0.26 },
    ],
  }));

  return (
    <Animated.Text
      style={[
        styles.letter,
        {
          color,
          fontSize,
          lineHeight: fontSize * 1.08,
          ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
        },
        style,
      ]}
    >
      {character}
    </Animated.Text>
  );
};

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  glow: {
    position: 'absolute',
    width: '150%',
    height: '100%',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  iconFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  wordmarkBlock: {
    marginTop: 14,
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
    letterSpacing: 0.4,
  },
  sweep: {
    position: 'absolute',
    top: -18,
    bottom: -18,
    left: 0,
  },
  tagline: {
    marginTop: 14,
    minHeight: 22,
  },
  track: {
    marginTop: 26,
    height: 2,
    borderRadius: 2,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 2,
  },
  skipHint: {
    position: 'absolute',
    bottom: 52,
  },
});
