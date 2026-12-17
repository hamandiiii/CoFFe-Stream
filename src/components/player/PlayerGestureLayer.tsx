import { useEffect, useRef, useState } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type PanResponderGestureState,
} from 'react-native';
import { FastForward, Rewind, Sun, Volume2 } from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatTime } from '@/src/components/player/useTVRemote';

type GestureKind = 'volume' | 'brightness' | 'seek';

interface PlayerGestureLayerProps {
  enabled: boolean;
  isLive?: boolean;
  volume: number;
  brightness?: number;
  currentTime: number;
  duration: number;
  onVolumeChange: (value: number) => void;
  onBrightnessChange?: (value: number) => void;
  onSeekTo?: (seconds: number) => void;
  onSeekBy?: (seconds: number) => void;
  onTap: () => void;
  onLongPressStart?: () => void;
  onLongPressEnd?: () => void;
}

interface GestureFeedback {
  kind: GestureKind;
  value: number;
  seekDelta?: number;
}

const MIN_SWIPE_DISTANCE = 12;
const SEEK_SECONDS_PER_PIXEL = 0.08;
const DOUBLE_TAP_MS = 280;

const clamp01 = (value: number): number =>
  Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));

export const PlayerGestureLayer = ({
  enabled,
  isLive = false,
  volume,
  brightness,
  currentTime,
  duration,
  onVolumeChange,
  onBrightnessChange,
  onSeekTo,
  onSeekBy,
  onTap,
  onLongPressStart,
  onLongPressEnd,
}: PlayerGestureLayerProps) => {
  const [feedback, setFeedback] = useState<GestureFeedback | null>(null);
  const viewRef = useRef<View>(null);
  const dimensionsRef = useRef({ left: 0, top: 0, width: 0, height: 0 });
  const propsRef = useRef<PlayerGestureLayerProps>({
    enabled,
    isLive,
    volume,
    brightness,
    currentTime,
    duration,
    onVolumeChange,
    onBrightnessChange,
    onSeekTo,
    onSeekBy,
    onTap,
    onLongPressStart,
    onLongPressEnd,
  });
  const gestureRef = useRef<{
    kind: GestureKind | null;
    startValue: number;
    startTime: number;
  }>({ kind: null, startValue: 0, startTime: 0 });
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTapRef = useRef<{ t: number; x: number } | null>(null);
  const longPressActiveRef = useRef(false);

  propsRef.current = {
    enabled,
    isLive,
    volume,
    brightness,
    currentTime,
    duration,
    onVolumeChange,
    onBrightnessChange,
    onSeekTo,
    onSeekBy,
    onTap,
    onLongPressStart,
    onLongPressEnd,
  };

  const onLayout = (_event: LayoutChangeEvent) => {
    viewRef.current?.measureInWindow((left, top, width, height) => {
      if (width > 0 && height > 0) {
        dimensionsRef.current = { left, top, width, height };
      }
    });
  };

  const gestureKind = (gesture: PanResponderGestureState): GestureKind | null => {
    const current = propsRef.current;
    if (!current.enabled) return null;

    const dx = Math.abs(gesture.dx);
    const dy = Math.abs(gesture.dy);
    if (Math.max(dx, dy) < MIN_SWIPE_DISTANCE) return null;

    const { left, width } = dimensionsRef.current;
    if (width <= 0) return null;
    const x = gesture.x0 - left;

    if (dy > dx * 1.15) {
      if (x < width * 0.35 && current.brightness != null && current.onBrightnessChange) {
        return 'brightness';
      }
      if (x >= width * 0.65) return 'volume';
      return null;
    }

    if (
      dx > dy * 1.15 &&
      x >= width * 0.35 &&
      x < width * 0.65 &&
      !current.isLive &&
      current.onSeekTo
    ) {
      return 'seek';
    }
    return null;
  };

  const showFeedback = (next: GestureFeedback) => {
    setFeedback(next);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setFeedback(null), 650);
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_event, gesture) =>
        gestureKind(gesture) != null,
      onPanResponderGrant: (_event, gesture) => {
        const current = propsRef.current;
        const kind = gestureKind(gesture);
        gestureRef.current = {
          kind,
          startValue:
            kind === 'brightness'
              ? current.brightness ?? 0
              : current.volume,
          startTime: current.currentTime,
        };
      },
      onPanResponderMove: (_event, gesture) => {
        const current = propsRef.current;
        const active = gestureRef.current;
        const { width, height } = dimensionsRef.current;
        if (!active.kind) return;

        if (active.kind === 'volume') {
          const value = clamp01(
            active.startValue - (gesture.dy / Math.max(height, 1)) * 1.5,
          );
          current.onVolumeChange(value);
          showFeedback({ kind: 'volume', value });
          return;
        }

        if (active.kind === 'brightness' && current.onBrightnessChange) {
          const value = clamp01(
            active.startValue - (gesture.dy / Math.max(height, 1)) * 1.5,
          );
          current.onBrightnessChange(value);
          showFeedback({ kind: 'brightness', value });
          return;
        }

        if (active.kind === 'seek' && current.onSeekTo) {
          const seekDelta = gesture.dx * SEEK_SECONDS_PER_PIXEL;
          const target = Math.min(
            Math.max(active.startTime + seekDelta, 0),
            current.duration,
          );
          current.onSeekTo(target);
          showFeedback({ kind: 'seek', value: target, seekDelta });
        }
      },
      onPanResponderRelease: () => {
        gestureRef.current.kind = null;
      },
      onPanResponderTerminate: () => {
        gestureRef.current.kind = null;
      },
      onPanResponderTerminationRequest: () => false,
    }),
  ).current;

  useEffect(
    () => () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    },
    [],
  );

  const handlePress = (event: any) => {
    const current = propsRef.current;
    if (!current.enabled) {
      current.onTap();
      return;
    }
    const now = Date.now();
    const x = event?.nativeEvent?.locationX ?? event?.nativeEvent?.pageX ?? 0;
    const width = dimensionsRef.current.width || 1;
    const last = lastTapRef.current;
    const isDouble = !!last && now - last.t < DOUBLE_TAP_MS && Math.abs(last.x - x) < 80;

    if (isDouble) {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      lastTapRef.current = null;
      if (!current.isLive && current.onSeekBy) {
        const side = x < width * 0.35 ? 'left' : x > width * 0.65 ? 'right' : 'center';
        if (side === 'left') {
          current.onSeekBy(-10);
          showFeedback({ kind: 'seek', value: Math.max(0, current.currentTime - 10), seekDelta: -10 });
          return;
        }
        if (side === 'right') {
          current.onSeekBy(10);
          showFeedback({ kind: 'seek', value: Math.min(current.duration, current.currentTime + 10), seekDelta: 10 });
          return;
        }
      }
      current.onTap();
      return;
    }

    lastTapRef.current = { t: now, x };
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    tapTimerRef.current = setTimeout(() => {
      lastTapRef.current = null;
      propsRef.current.onTap();
    }, DOUBLE_TAP_MS);
  };

  const handleLongPress = () => {
    const current = propsRef.current;
    if (!current.enabled || current.isLive || !current.onLongPressStart) return;
    longPressActiveRef.current = true;
    current.onLongPressStart();
    setFeedback({ kind: 'seek', value: current.currentTime, seekDelta: 0 });
  };

  const handlePressOut = () => {
    if (longPressActiveRef.current) {
      longPressActiveRef.current = false;
      propsRef.current.onLongPressEnd?.();
    }
  };

  const feedbackIcon =
    feedback?.kind === 'brightness'
      ? Sun
      : feedback?.kind === 'seek'
        ? (feedback.seekDelta ?? 0) < 0
          ? Rewind
          : FastForward
        : Volume2;
  const feedbackLabel =
    feedback?.kind === 'seek'
      ? feedback.seekDelta === 0 && longPressActiveRef.current
        ? '2x speed · hold'
        : `${(feedback.seekDelta ?? 0) > 0 ? '+' : ''}${Math.round(
            feedback.seekDelta ?? 0,
          )}s  ·  ${formatTime(feedback.value)}`
      : feedback
        ? `${Math.round(feedback.value * 100)}%`
        : '';
  const progressValue =
    feedback?.kind === 'seek' && duration > 0
      ? clamp01(feedback.value / duration)
      : feedback?.value ?? 0;

  return (
    <View
      ref={viewRef}
      style={StyleSheet.absoluteFill}
      {...panResponder.panHandlers}
      onLayout={onLayout}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={handlePress}
        onLongPress={handleLongPress}
        onPressOut={handlePressOut}
        delayLongPress={350}
        focusable
        hasTVPreferredFocus
        accessibilityRole="button"
        accessibilityLabel="Show playback controls"
      />
      {feedback ? (
        <Box
          pointerEvents="none"
          className="absolute left-1/4 right-1/4 top-1/3 items-center rounded-2xl bg-background/90 px-5 py-4"
        >
          <HStack space="sm" className="items-center">
            <Icon as={feedbackIcon} size="lg" className="text-foreground" />
            <Text size="lg" bold className="text-foreground">
              {feedbackLabel}
            </Text>
          </HStack>
          {feedback.kind !== 'seek' ? (
            <Box className="mt-3 h-1 w-full rounded-full bg-muted-foreground/40">
              <Box
                className="h-1 rounded-full bg-primary"
                style={{ width: `${progressValue * 100}%` }}
              />
            </Box>
          ) : null}
        </Box>
      ) : null}
    </View>
  );
};
