import { useRef, useState, type ReactNode } from 'react';
import {
  type GestureResponderEvent,
  type LayoutChangeEvent,
  PanResponder,
  View,
} from 'react-native';
import { Box } from '@/components/ui/box';
import { Text } from '@/components/ui/text';
import { formatTime } from '@/src/components/player/useTVRemote';

export interface ProgressChapter {
  start: number; // seconds
  title?: string;
}

interface ProgressBarProps {
  progress: number; // 0..1
  duration: number;
  /** Buffered fraction 0..1 shown behind the played fill. */
  buffered?: number;
  chapters?: ProgressChapter[];
  /** Optional thumbnail/preview element shown above the scrub bubble. */
  renderPreview?: (time: number) => ReactNode;
  onScrub: (value: number) => void;
  onScrubEnd: (value: number) => void;
}

/**
 * Scrubber with time preview, buffered range, optional chapter markers and
 * optional thumbnail preview renderer.
 */
export const ProgressBar = ({
  progress,
  duration,
  buffered = 0,
  chapters = [],
  renderPreview,
  onScrub,
  onScrubEnd,
}: ProgressBarProps) => {
  const [width, setWidth] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [dragValue, setDragValue] = useState(0);

  const trackRef = useRef<View>(null);
  const metricsRef = useRef({ left: 0, width: 0 });
  const onScrubRef = useRef(onScrub);
  const onScrubEndRef = useRef(onScrubEnd);
  onScrubRef.current = onScrub;
  onScrubEndRef.current = onScrubEnd;

  const clamp = (v: number) => Math.min(1, Math.max(0, v));

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt: GestureResponderEvent) => {
        trackRef.current?.measureInWindow((x, _y, w) => {
          if (w > 0) {
            metricsRef.current = { left: x, width: w };
            setWidth(w);
          }
          const { left, width: barW } = metricsRef.current;
          const v =
            barW > 0
              ? Math.min(1, Math.max(0, (evt.nativeEvent.pageX - left) / barW))
              : 0;
          setDragging(true);
          setDragValue(v);
          onScrubRef.current(v);
        });
      },
      onPanResponderMove: (evt: GestureResponderEvent) => {
        const { left, width: barW } = metricsRef.current;
        if (barW <= 0) return;
        const v = Math.min(
          1,
          Math.max(0, (evt.nativeEvent.pageX - left) / barW),
        );
        setDragValue(v);
        onScrubRef.current(v);
      },
      onPanResponderRelease: (evt: GestureResponderEvent) => {
        const { left, width: barW } = metricsRef.current;
        const v =
          barW > 0
            ? Math.min(1, Math.max(0, (evt.nativeEvent.pageX - left) / barW))
            : 0;
        setDragging(false);
        onScrubEndRef.current(v);
      },
      onPanResponderTerminate: (evt: GestureResponderEvent) => {
        const { left, width: barW } = metricsRef.current;
        const v =
          barW > 0
            ? Math.min(1, Math.max(0, (evt.nativeEvent.pageX - left) / barW))
            : 0;
        setDragging(false);
        onScrubEndRef.current(v);
      },
    }),
  ).current;

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) {
      metricsRef.current = { ...metricsRef.current, width: w };
      setWidth(w);
    }
    trackRef.current?.measureInWindow((x, _y, measuredW) => {
      if (measuredW > 0) {
        metricsRef.current = { left: x, width: measuredW };
        setWidth(measuredW);
      }
    });
  };

  const value = dragging ? dragValue : clamp(progress);
  const bufferedValue = clamp(buffered);
  const previewLeft = Math.min(
    Math.max(0, value * width - 36),
    Math.max(0, width - 72),
  );
  const previewTime = value * duration;

  return (
    <View
      ref={trackRef}
      {...panResponder.panHandlers}
      onLayout={onLayout}
      hitSlop={{ top: 16, bottom: 16 }}
      style={{ paddingVertical: 16 }}
      collapsable={false}
    >
      {dragging && duration > 0 ? (
        <Box
          pointerEvents="none"
          className="absolute -top-16 z-10 items-center"
          style={{ left: previewLeft, width: 72 }}
        >
          {renderPreview ? (
            <Box className="mb-1 overflow-hidden rounded-md border border-outline-700 bg-background/95">
              {renderPreview(previewTime)}
            </Box>
          ) : null}
          <Box className="rounded-md bg-card px-2 py-1">
            <Text size="xs" className="text-foreground">
              {formatTime(previewTime)}
            </Text>
          </Box>
        </Box>
      ) : null}
      <Box className="h-1 w-full rounded-full bg-muted-foreground/40">
        <Box
          className="absolute h-1 rounded-full bg-muted-foreground/60"
          style={{ width: bufferedValue * width }}
          pointerEvents="none"
        />
        <Box
          className="h-1 rounded-full bg-primary"
          style={{ width: value * width }}
          pointerEvents="none"
        />
        {chapters.map((c, idx) => {
          if (!duration || c.start <= 0 || c.start >= duration) return null;
          const left = (c.start / duration) * width;
          return (
            <Box
              key={`${c.start}-${idx}`}
              pointerEvents="none"
              className="absolute top-0 h-1 w-[2px] bg-background/80"
              style={{ left: Math.max(0, left - 1) }}
            />
          );
        })}
        <Box
          className="absolute h-3.5 w-3.5 rounded-full bg-primary"
          style={{ left: Math.max(0, value * width - 7), top: -5 }}
          pointerEvents="none"
        />
      </Box>
    </View>
  );
};
