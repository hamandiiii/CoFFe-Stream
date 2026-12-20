import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Star, X } from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Image } from '@/components/ui/image';
import { Text } from '@/components/ui/text';
import { Center } from '@/components/ui/center';
import { VStack } from '@/components/ui/vstack';
import { Icon } from '@/components/ui/icon';
import { Focusable } from '@/src/components/Focusable';
import { TMDBService } from '@/src/services/TMDBService';
import { usePalette } from '@/src/hooks/usePalette';
import { getReleaseDate, getTitle, type MediaItem } from '@/src/types';
import { POSTER_ASPECT_RATIO } from '@/src/utils/responsive';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';
import { useAppPreferences } from '@/src/hooks/useAppPreferences';

interface ContentCardProps {
  item: MediaItem;
  width: number;
  onPress: (item: MediaItem) => void;
  onLongPress?: (item: MediaItem) => void;
  hasTVPreferredFocus?: boolean;
  showTitle?: boolean;
  /** 0..1 progress bar overlay for Continue Watching. */
  progress?: number;
  /** Optional secondary line under the title (e.g. "S1 E3"). */
  caption?: string;
  /**
   * When true, an "X" overlay is rendered in the top-right corner. Tapping it
   * calls `onRequestDelete` (typically the parent row's delete-with-confirm
   * flow). The card's regular `onPress` is suppressed while `selectable`.
   */
  selectable?: boolean;
  onRequestDelete?: (item: MediaItem) => void;
}

const RADIUS = 10;

const ContentCardBase = ({
  item,
  width,
  onPress,
  onLongPress,
  hasTVPreferredFocus,
  showTitle = true,
  progress,
  caption,
  selectable = false,
  onRequestDelete,
}: ContentCardProps) => {
  const { colors } = usePalette();
  const { showRatings } = useAppPreferences();
  const posterUrl = TMDBService.getImageUrl(item.poster_path, 'w300');
  const height = width * POSTER_ASPECT_RATIO;
  // TMDB scores are 0..10; the poster badge shows the familiar 0..100%.
  const ratingPercent =
    item.vote_average != null ? Math.round(item.vote_average * 10) : 0;
  const year = getReleaseDate(item)?.slice(0, 4);
  const progressValue =
    progress != null ? Math.min(1, Math.max(0, progress)) : undefined;

  return (
    <Focusable
      onPress={() => {
        if (selectable) {
          // In selection mode, tapping the card body does nothing so the
          // user can't accidentally play something while trying to prune the
          // row.
          return;
        }
        onPress(item);
      }}
      onLongPress={onLongPress ? () => onLongPress(item) : undefined}
      hasTVPreferredFocus={hasTVPreferredFocus}
      className="rounded-md"
      focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
    >
      <VStack style={{ width }}>
        <Box
          className="overflow-hidden bg-card"
          style={{
            width,
            height,
            borderRadius: RADIUS,
            borderWidth: 1,
            borderColor: colors.hairlineStrong,
            backgroundColor: colors.surface,
          }}
        >
          {posterUrl ? (
            <Image
              source={{ uri: posterUrl }}
              alt={getTitle(item)}
              resizeMode="cover"
              className="h-full w-full"
            />
          ) : (
            <Center className="h-full w-full p-2">
              <Text
                size="xs"
                className="text-center text-muted-foreground"
                numberOfLines={3}
              >
                {getTitle(item)}
              </Text>
            </Center>
          )}

          {year ? (
            <View style={[styles.badge, styles.topLeft]}>
              <Text style={styles.badgeText}>{year}</Text>
            </View>
          ) : null}

          {!selectable && showRatings ? (
            <HStack
              style={[styles.badge, styles.topRight]}
              accessibilityLabel={`Rating ${ratingPercent}%`}
            >
              <Icon as={Star} size="xs" color={colors.brand} />
              <Text style={styles.badgeText}>{ratingPercent}%</Text>
            </HStack>
          ) : null}

          {caption ? (
            <View style={styles.captionBar}>
              <LinearGradient
                colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.82)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <Text numberOfLines={1} style={styles.captionText}>
                {caption}
              </Text>
            </View>
          ) : null}

          {progressValue != null && progressValue > 0 ? (
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: 'rgba(255,255,255,0.28)' },
              ]}
            >
              <View
                style={{
                  height: '100%',
                  width: `${progressValue * 100}%`,
                  backgroundColor: colors.brand,
                }}
              />
            </View>
          ) : null}

          {selectable && onRequestDelete ? (
            <Pressable
              onPress={() => onRequestDelete(item)}
              hitSlop={12}
              accessibilityLabel={`Remove ${getTitle(item)}`}
              style={{ position: 'absolute', top: 4, right: 4, zIndex: 20 }}
            >
              <View
                style={{
                  borderRadius: 999,
                  padding: 6,
                  backgroundColor: 'rgba(0,0,0,0.72)',
                }}
              >
                <Icon as={X} size="xs" color={colors.brand} />
              </View>
            </Pressable>
          ) : null}
        </Box>

        {showTitle ? (
          <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>
            {getTitle(item)}
            {year ? (
              <Text style={[styles.titleYear, { color: colors.textDim }]}>
                {`  ${year}`}
              </Text>
            ) : null}
          </Text>
        ) : null}
      </VStack>
    </Focusable>
  );
};

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    backgroundColor: 'rgba(0,0,0,0.66)',
  },
  topLeft: { left: 5, top: 5 },
  topRight: { right: 5, top: 5 },
  badgeText: {
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.2,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  captionBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 26,
    justifyContent: 'flex-end',
    paddingHorizontal: 7,
    paddingBottom: 5,
  },
  captionText: {
    fontSize: 10.5,
    lineHeight: 13,
    letterSpacing: 0.2,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  progressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    overflow: 'hidden',
  },
  title: {
    marginTop: 7,
    fontSize: 12.5,
    lineHeight: 16,
    letterSpacing: 0.1,
    fontWeight: '600',
  },
  titleYear: {
    fontSize: 11.5,
    fontWeight: '500',
  },
});

export const ContentCard = memo(ContentCardBase);
