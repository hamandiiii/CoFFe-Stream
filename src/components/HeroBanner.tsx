import { useEffect, useState } from 'react';
import { ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CalendarClock,
  Check,
  Play,
  Plus,
  Star,
} from 'lucide-react-native';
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
  'rgba(0,0,0,0.15)',
  'rgba(0,0,0,0.55)',
  'rgba(0,0,0,0.88)',
  'rgba(0,0,0,0.98)',
] as const;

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
        start={{ x: 0, y: 0.28 }}
        end={{ x: 0, y: 1 }}
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '72%',
        }}
      />

      <VStack
        space="sm"
        style={{
          padding,
          paddingBottom: padding + 24,
          maxWidth: deviceKind === 'phone' ? undefined : 720,
        }}
        className="absolute bottom-0 left-0 right-0 items-start"
      >
        {logoUrl ? (
          <Image
            source={{ uri: logoUrl }}
            alt={getTitle(item)}
            resizeMode="contain"
            className="h-20 w-64"
            style={{ alignSelf: 'flex-start' }}
          />
        ) : (
          <Heading
            size={deviceKind === 'phone' ? '2xl' : '4xl'}
            bold
            className="text-left text-foreground"
            numberOfLines={2}
          >
            {getTitle(item)}
          </Heading>
        )}

        <HStack space="sm" className="items-center">
          {year ? (
            <Text size="sm" className="font-medium text-foreground">
              {year}
            </Text>
          ) : null}
          <HStack className="items-center gap-1 rounded-full bg-black/60 px-2 py-0.5">
            <Icon as={Star} size="xs" className="text-primary" />
            <Text size="xs" className="font-semibold text-foreground">
              {ratingPercent}%
            </Text>
          </HStack>
        </HStack>

        <Text
          size="sm"
          className="text-left text-muted-foreground"
          numberOfLines={3}
        >
          {item.overview}
        </Text>

        <HStack space="md" className="mt-2 items-center">
          {comingSoonLabel ? (
            // Non-interactive stand-in: nothing to play yet. Keeps the row
            // visually balanced with the Play button it replaces.
            <Box className="min-w-40 items-center justify-center rounded-full border border-white/30 bg-black/50 px-6 py-3">
              <HStack space="sm" className="items-center justify-center">
                <Icon as={CalendarClock} className="text-white" />
                <Text className="font-semibold text-white">
                  {comingSoonLabel}
                </Text>
              </HStack>
            </Box>
          ) : (
            <Focusable
              onPress={() => onPlay(item)}
              hasTVPreferredFocus
              className="min-w-40 items-center justify-center rounded-full bg-white px-6 py-3"
              focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
            >
              <HStack space="sm" className="items-center justify-center">
                <Icon as={Play} className="text-black" />
                <Text className="font-semibold text-black">Play</Text>
              </HStack>
            </Focusable>
          )}
          <Focusable
            onPress={() => onToggleList(item)}
            className="w-14 items-center justify-center rounded-full border border-white/40 bg-black/50 px-3 py-3"
            focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
          >
            <Icon
              as={inMyList ? Check : Plus}
              className="text-white"
            />
          </Focusable>
        </HStack>
      </VStack>
    </Box>
  );
};
