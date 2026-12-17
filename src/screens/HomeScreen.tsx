import { useEffect, useState, type RefObject } from 'react';
import { useWindowDimensions } from 'react-native';
import { RefreshControl } from 'react-native';
import Animated, {
  clamp,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box } from '@/components/ui/box';
import { AppHeader } from '@/src/components/AppHeader';
import { HeroCarousel } from '@/src/components/HeroCarousel';
import { ContentRow } from '@/src/components/ContentRow';
import { CatalogRow } from '@/src/components/CatalogRow';
import { BrowseChips } from '@/src/components/BrowseChips';
import { GenreGrid } from '@/src/components/GenreGrid';
import { HomeSkeleton } from '@/src/components/HomeSkeleton';
import { ErrorState } from '@/src/components/ErrorState';
import { HomeScreenTV } from '@/src/components/tv/HomeScreenTV';
import type { TVSideNavHandle } from '@/src/components/tv/TVSideNav';
import { useHomeData } from '@/src/hooks/useHomeData';
import { useMyList } from '@/src/hooks/useMyList';
import { useContinueWatching } from '@/src/hooks/useContinueWatching';
import { useDeviceKind } from '@/src/hooks/useDeviceKind';
import { usePalette } from '@/src/hooks/usePalette';
import type {
  BrowseScope,
  CategoryDefinition,
} from '@/src/config/categoriesCatalog';
import { getReleaseDate, getTitle, type MediaItem } from '@/src/types';
import { getComingSoon } from '@/src/utils/comingSoon';
import { mediaKey } from '@/src/utils/mediaKey';
import type { RootStackParamList } from '@/src/navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** Scroll distance (px) over which the sticky AppHeader fades from fully
 * transparent (over the hero) to a solid backdrop. */
const HEADER_FADE_DISTANCE = 140;

interface HomeScreenProps {
  /**
   * TV-only: ref to the sidebar rail, forwarded down to `HomeScreenTV`'s
   * hero so it can hand D-pad focus back to the sidebar on a dead-end
   * "Left" press. Undefined on phone/tablet (`TabNavigator` renders
   * `HomeScreen` with no props).
   */
  sidebarRef?: RefObject<TVSideNavHandle | null>;
}

export const HomeScreen = ({ sidebarRef }: HomeScreenProps = {}) => {
  const navigation = useNavigation<Nav>();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const deviceKind = useDeviceKind();
  const { colors } = usePalette();
  const { hero, rows, loading, error, refreshing, refresh, prefetch } =
    useHomeData();
  const { items: myList, isInList, toggle } = useMyList();
  const { entries: continueWatching, remove: removeContinue } =
    useContinueWatching();

  // Row-scoped selection mode: long-pressing a card in "Continue Watching"
  // only affects that row (and same for "My List"). Users tap "Done" in the
  // header to exit selection mode without deleting anything.
  const [cwSelecting, setCwSelecting] = useState(false);
  const [myListSelecting, setMyListSelecting] = useState(false);

  // Normally the boot intro warms the first home wave. When the welcome
  // intro is disabled the app starts on Main directly, so Home must warm it
  // itself. `prefetch` is idempotent and no-ops when the intro already did
  // the work.
  useEffect(() => {
    void prefetch();
  }, [prefetch]);

  // Drives the sticky AppHeader's fade-in backdrop + logo shrink as the hero
  // scrolls out of view — see AppHeader's `progress` prop.
  const headerProgress = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    headerProgress.value = clamp(
      event.contentOffset.y / HEADER_FADE_DISTANCE,
      0,
      1,
    );
  });

  const openDetail = (item: MediaItem) => navigation.navigate('Detail', { item });

  const openCategory = (scope: BrowseScope, category?: CategoryDefinition) =>
    navigation.navigate('Category', { scope, categoryId: category?.id });

  const play = (item: MediaItem, resumeFrom?: number) =>
    navigation.navigate('Player', {
      item,
      title: getTitle(item),
      resumeFrom,
    });

  const playContinue = (item: MediaItem) => {
    const entry = continueWatching.find(
      (e) =>
        e.item.id === item.id &&
        (e.item.media_type ?? 'movie') === (item.media_type ?? 'movie'),
    );
    // For TV, hand the Player the latest watched season/episode so it resumes
    // that exact episode. For movies, `entry.season`/`entry.episode` are
    // undefined and Player treats it as a movie source.
    navigation.navigate('Player', {
      item,
      title: getTitle(item),
      season: entry?.season,
      episode: entry?.episode,
      subtitle:
        entry?.season != null && entry?.episode != null
          ? `S${entry.season} E${entry.episode}`
          : undefined,
      resumeFrom: entry?.position,
    });
  };

  if (loading) {
    return <HomeSkeleton />;
  }

  if (error && !rows.length) {
    return (
      <Box className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
        <ErrorState
          title="Couldn't load the catalog"
          error={error}
          onRetry={refresh}
          retrying={refreshing}
        />
      </Box>
    );
  }

  const isLandscape = width > height;
  // Portrait keeps the original tall cinematic hero; landscape (tablets, and
  // free-rotating devices) caps it against width so the hero can't swallow
  // the whole viewport and push every row below the fold. Desktop windows are
  // wide enough that even 0.52×width is taller than a screen, so it gets a
  // hard cap that keeps the first shelf visible without scrolling.
  const isDesktop = deviceKind === 'desktop';
  const landscapeHero = Math.min(height * 0.78, width * 0.52);
  const heroHeight = isLandscape
    ? isDesktop
      ? Math.min(landscapeHero, 620)
      : landscapeHero
    : height * 0.6;
  const continueItems = continueWatching.map((e) => e.item);
  const findContinueEntry = (item: MediaItem) =>
    continueWatching.find(
      (e) =>
        e.item.id === item.id &&
        (e.item.media_type ?? 'movie') === (item.media_type ?? 'movie'),
    );
  const continueProgress = (item: MediaItem) => {
    const entry = findContinueEntry(item);
    if (!entry || entry.duration <= 0) return undefined;
    return entry.position / entry.duration;
  };
  const continueCaption = (item: MediaItem) => {
    if ((item.media_type ?? 'movie') !== 'tv') return undefined;
    const entry = findContinueEntry(item);
    if (!entry || entry.season == null || entry.episode == null) return undefined;
    return `S${entry.season} E${entry.episode}`;
  };

  // The hero, "Continue Watching" and "My List" own their titles: keep those
  // out of the catalog shelves so the same item is never shown twice on Home.
  const reservedKeys = new Set<string>([
    ...hero.map(mediaKey),
    ...continueItems.map(mediaKey),
    ...myList.map(mediaKey),
  ]);
  const visibleRows = rows
    .map((row) => ({
      ...row,
      data: row.data.filter((item) => !reservedKeys.has(mediaKey(item))),
    }))
    .filter((row) => row.data.length > 0);

  // Trending / Popular endpoints only return `MediaItem` (no TMDB `status`)
  // so we detect "coming soon" purely from the release/first-air date here.
  // The Detail screen re-checks with `status` once details are fetched.
  const getHeroComingSoonLabel = (item: MediaItem): string | undefined => {
    const c = getComingSoon({ releaseDate: getReleaseDate(item) });
    return c.comingSoon ? c.label : undefined;
  };

  if (deviceKind === 'tv') {
    return (
      <HomeScreenTV
        hero={hero}
        rows={visibleRows}
        continueItems={continueItems}
        myList={myList}
        isInList={isInList}
        onPlay={(item) => play(item)}
        onToggleList={toggle}
        onPress={openDetail}
        getComingSoonLabel={getHeroComingSoonLabel}
        onPlayContinue={playContinue}
        getContinueProgress={continueProgress}
        getContinueCaption={continueCaption}
        onRemoveContinue={removeContinue}
        cwSelecting={cwSelecting}
        setCwSelecting={setCwSelecting}
        myListSelecting={myListSelecting}
        setMyListSelecting={setMyListSelecting}
        onViewMore={(row) =>
          navigation.navigate('ViewMore', { title: row.title, query: row.query })
        }
        onSelectCategory={openCategory}
        sidebarRef={sidebarRef}
      />
    );
  }

  return (
    <Box className="flex-1 bg-background">
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.brand}
            colors={[colors.brand]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <Box className="relative">
          <HeroCarousel
            items={hero}
            deviceKind={deviceKind}
            height={heroHeight}
            width={width}
            isInList={isInList}
            onPlay={(item) => play(item)}
            onToggleList={toggle}
            onPress={openDetail}
            getComingSoonLabel={getHeroComingSoonLabel}
          />
        </Box>

        {/* Order matters: what the viewer was already watching comes before
            anything that is merely browsable. */}
        <Box style={{ marginTop: 20 }}>
          {continueItems.length > 0 && (
            <ContentRow
              title="Continue Watching"
              subtitle="Pick up where you left off"
              data={continueItems}
              deviceKind={deviceKind}
              screenWidth={width}
              onItemPress={playContinue}
              getProgress={continueProgress}
              getCaption={continueCaption}
              selectionEnabled={cwSelecting}
              onEnterSelection={() => setCwSelecting(true)}
              onExitSelection={() => setCwSelecting(false)}
              onConfirmDelete={(item) => removeContinue(item)}
              confirmTitle="Remove from Continue Watching?"
            />
          )}

          {myList.length > 0 && (
            <ContentRow
              title="My List"
              subtitle="Saved for later"
              data={myList}
              deviceKind={deviceKind}
              screenWidth={width}
              onItemPress={openDetail}
              selectionEnabled={myListSelecting}
              onEnterSelection={() => setMyListSelecting(true)}
              onExitSelection={() => setMyListSelecting(false)}
              onConfirmDelete={(item) => toggle(item)}
              confirmTitle="Remove from My List?"
            />
          )}

          <BrowseChips
            deviceKind={deviceKind}
            onSelect={(title, query) =>
              navigation.navigate('ViewMore', { title, query })
            }
            onRegionPress={() => navigation.navigate('RegionSettings')}
          />

          <GenreGrid deviceKind={deviceKind} onSelect={openCategory} />

          {visibleRows.map((row) => (
            <CatalogRow
              key={row.id}
              row={row}
              deviceKind={deviceKind}
              screenWidth={width}
              onItemPress={openDetail}
              onViewMore={() =>
                navigation.navigate('ViewMore', {
                  title: row.title,
                  query: row.query,
                })
              }
            />
          ))}
        </Box>
        <Box style={{ height: insets.bottom + 16 }} />
      </Animated.ScrollView>

      <Box className="absolute left-0 right-0 top-0" pointerEvents="box-none">
        <AppHeader
          paddingHorizontal={16}
          progress={headerProgress}
          topInset={insets.top}
        />
      </Box>
    </Box>
  );
};
