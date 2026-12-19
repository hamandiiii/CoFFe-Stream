import { useEffect, useState } from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarClock, Check, Play, Plus, Star } from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { VStack } from '@/components/ui/vstack';
import { HStack } from '@/components/ui/hstack';
import { Heading } from '@/components/ui/heading';
import { Image } from '@/components/ui/image';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { Focusable } from '@/src/components/Focusable';
import { TMDBService, pickTrailerKey } from '@/src/services/TMDBService';
import { useTitleLogo } from '@/src/hooks/useTitleLogo';
import { usePalette } from '@/src/hooks/usePalette';
import { getReleaseDate, getTitle, isMovie, type MediaItem } from '@/src/types';
import { TrailerWebView } from '@/src/components/TrailerWebView';
import type { DeviceKind } from '@/src/utils/responsive';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';

interface HeroBannerProps {
  item: MediaItem;
  deviceKind: DeviceKind;
  height: number;
  inMyList: boolean;
  onPlay: (item: MediaItem) => void;
  onToggleList: (item: MediaItem) => void;
  onPress: (item: MediaItem) => void;
  /**
   * When set, replaces the Play focusable with a non-interactive
   * "Coming {date}" stand-in. Used for unreleased titles that TMDB
   * still surfaces in Trending / Popular rows.
   */
  comingSoonLabel?: string;
}

const HERO_GRADIENT = [
  'rgba(0,0,0,0)',
  'rgba(0,0,0,0.18)',
  'rgba(0,0,0,0.58)',
  'rgba(0,0,0,0.86)',
  'rgba(0,0,0,0.97)',
] as const;

/**
 * Hero copy is always light-on-artwork — the hero is a dark cinematic block in
 * every palette, so binding the text to `foreground` made it black-on-black in
 * light mode. Only the brand accents come from the palette.
 */
const ON_MEDIA = '#FFFFFF';
const ON_MEDIA_MUTED = 'rgba(255,255,255,0.82)';

export const HeroBanner = ({
  item,
  deviceKind,
  height,
  inMyList,
  onPlay,
  onToggleList,
  onPress,
  comingSoonLabel,
}: HeroBannerProps) => {
  const { colors } = usePalette();
  const backdrop = TMDBService.getImageUrl(
    item.backdrop_path ?? item.poster_path,
    'w780',
  );
  const logoPath = useTitleLogo(item);
  const logoUrl = TMDBService.getImageUrl(logoPath, 'w780');
  const padding = deviceKind === 'phone' ? 20 : 40;
  const year = getReleaseDate(item)?.slice(0, 4);
  const ratingPercent =
    item.vote_average != null ? Math.round(item.vote_average * 10) : 0;

  // Netflix-style muted trailer preview on the hero. Fetched lazily per hero
  // item; falls back to the static backdrop if no YouTube trailer exists.
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    const fetcher = isMovie(item)
      ? TMDBService.getMovieVideos(item.id)
      : TMDBService.getTVShowVideos(item.id);
    fetcher
      .then((v) => {
        if (!cancelled) setTrailerKey(pickTrailerKey(v));
      })
      .catch(() => {
        if (!cancelled) setTrailerKey(null);
      });
    return () => {
      cancelled = true;
    };
  }, [item.id, item.media_type]);

  return (
    <Box style={{ height }} className="w-full">
      {trailerKey ? (
        <TrailerWebView youtubeKey={trailerKey} preview paused={false} />
      ) : (
        <ImageBackground
          source={{ uri: backdrop }}
          resizeMode="cover"
          style={{ flex: 1, justifyContent: 'flex-end' }}
        />
      )}

      {/* Bottom-heavy scrim: keeps title, metadata and buttons legible without
          hiding the artwork. Sits above both the still and the trailer. */}
      <LinearGradient
        colors={[...HERO_GRADIENT]}
        start={{ x: 0, y: 0.2 }}
        end={{ x: 0, y: 1 }}
        pointerEvents="none"
        style={styles.scrim}
      />

      <VStack
        space="sm"
        style={{
          padding,
          paddingBottom: padding + 22,
          maxWidth: deviceKind === 'phone' ? undefined : 680,
        }}
        className="absolute bottom-0 left-0 right-0 items-start"
      >
        <HStack style={styles.eyebrow} className="items-center">
          <View style={[styles.eyebrowDot, { backgroundColor: colors.brand }]} />
          <Text style={styles.eyebrowText}>
            {isMovie(item) ? 'FILM' : 'SERIES'}
          </Text>
        </HStack>

        {logoUrl ? (
          <Image
            source={{ uri: logoUrl }}
            alt={getTitle(item)}
            resizeMode="contain"
            style={{ height: 76, width: 256, alignSelf: 'flex-start' }}
          />
        ) : (
          <Heading
            size={deviceKind === 'phone' ? '2xl' : '4xl'}
            bold
            className="text-left"
            style={{ color: ON_MEDIA }}
            numberOfLines={2}
          >
            {getTitle(item)}
          </Heading>
        )}

        <HStack space="sm" className="items-center">
          {year ? <Text style={styles.metaStrong}>{year}</Text> : null}
          <HStack style={styles.ratingPill} className="items-center">
            <Icon as={Star} size="xs" color={colors.brand} />
            <Text style={styles.ratingText}>{ratingPercent}%</Text>
          </HStack>
        </HStack>

        <Text
          size="sm"
          style={{ color: ON_MEDIA_MUTED, lineHeight: 19 }}
          numberOfLines={3}
        >
          {item.overview}
        </Text>

        <HStack space="md" className="items-center" style={styles.actions}>
          {comingSoonLabel ? (
            // Non-interactive stand-in: nothing to play yet. Keeps the row
            // visually balanced with the Play button it replaces.
            <Box style={styles.comingSoon}>
              <HStack space="sm" className="items-center justify-center">
                <Icon as={CalendarClock} size="sm" color={ON_MEDIA} />
                <Text style={styles.comingSoonText}>{comingSoonLabel}</Text>
              </HStack>
            </Box>
          ) : (
            <Focusable
              onPress={() => onPlay(item)}
              hasTVPreferredFocus
              style={[styles.playButton, { backgroundColor: colors.brand }]}
              focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
            >
              <HStack space="sm" className="items-center justify-center">
                <Icon as={Play} size="sm" color={colors.brandContrast} />
                <Text style={[styles.playText, { color: colors.brandContrast }]}>Play</Text>
              </HStack>
            </Focusable>
          )}
          <Focusable
            onPress={() => onToggleList(item)}
            accessibilityLabel={
              inMyList ? 'Remove from My List' : 'Add to My List'
            }
            style={[styles.listButton, { borderColor: 'rgba(255,255,255,0.28)', backgroundColor: 'rgba(20,24,29,0.28)' }]}
            focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
          >
            <Icon as={inMyList ? Check : Plus} size="sm" color={ON_MEDIA} />
          </Focusable>
        </HStack>
      </VStack>
    </Box>
  );
};

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '76%',
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.34)',
    backgroundColor: 'rgba(0,0,0,0.34)',
  },
  eyebrowDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  eyebrowText: {
    fontSize: 9.5,
    lineHeight: 12,
    letterSpacing: 1.6,
    fontWeight: '700',
    color: ON_MEDIA,
  },
  metaStrong: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
    color: ON_MEDIA,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  ratingText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    color: ON_MEDIA,
  },
  actions: {
    marginTop: 10,
  },
  playButton: {
    minWidth: 148,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: ON_MEDIA,
  },
  playText: {
    fontSize: 14.5,
    lineHeight: 19,
    letterSpacing: 0.2,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  listButton: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.48)',
    backgroundColor: 'rgba(0,0,0,0.46)',
  },
  comingSoon: {
    minWidth: 148,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.34)',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  comingSoonText: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '600',
    color: ON_MEDIA,
  },
});
