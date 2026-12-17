import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Film, Star } from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { Center } from '@/components/ui/center';
import { Icon } from '@/components/ui/icon';
import { Image } from '@/components/ui/image';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { ContentCard } from '@/src/components/ContentCard';
import { BrowseStyleToggle } from '@/src/components/BrowseStyleToggle';
import { EmptyState } from '@/src/components/EmptyState';
import { ErrorState } from '@/src/components/ErrorState';
import { Focusable } from '@/src/components/Focusable';
import { GridSkeleton } from '@/src/components/GridSkeleton';
import { fetchCategoryPage } from '@/src/services/categories';
import { useBrowseStyle } from '@/src/hooks/useBrowseStyle';
import { useDeviceKind } from '@/src/hooks/useDeviceKind';
import { usePalette } from '@/src/hooks/usePalette';
import { getGridColumns, getHorizontalPadding } from '@/src/utils/responsive';
import { TMDBService } from '@/src/services/TMDBService';
import { getReleaseDate, getTitle, type MediaItem } from '@/src/types';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';
import type { RootStackScreenProps } from '@/src/navigation/types';

export const ViewMoreScreen = ({
  route,
  navigation,
}: RootStackScreenProps<'ViewMore'>) => {
  const { title, query } = route.params;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const deviceKind = useDeviceKind();
  const { colors } = usePalette();
  const { style: browseStyle, setStyle: setBrowseStyle } = useBrowseStyle(deviceKind);

  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reachedEnd, setReachedEnd] = useState(false);
  // Page-1 failure gets a full-screen retry; later pages get a footer retry so
  // already-loaded results stay on screen.
  const [error, setError] = useState<unknown>(null);
  const [loadMoreError, setLoadMoreError] = useState<unknown>(null);
  const seenRef = useRef<Set<string>>(new Set());

  const keyOf = (i: MediaItem) => `${i.media_type ?? ''}-${i.id}`;

  const loadPage = useCallback(
    async (nextPage: number) => {
      try {
        const results = await fetchCategoryPage(query, nextPage);
        if (!results.length) {
          setReachedEnd(true);
          return;
        }
        const fresh = results.filter((i) => !seenRef.current.has(keyOf(i)));
        fresh.forEach((i) => seenRef.current.add(keyOf(i)));
        setItems((prev) => [...prev, ...fresh]);
      } catch (err) {
        if (nextPage === 1) setError(err);
        else setLoadMoreError(err);
      }
    },
    [query],
  );

  useEffect(() => {
    loadPage(1).finally(() => setLoading(false));
  }, [loadPage]);

  const retry = useCallback(() => {
    seenRef.current = new Set();
    setItems([]);
    setPage(1);
    setReachedEnd(false);
    setError(null);
    setLoadMoreError(null);
    setLoading(true);
    void loadPage(1).finally(() => setLoading(false));
  }, [loadPage]);

  const onEndReached = useCallback(() => {
    if (loading || loadingMore || reachedEnd || loadMoreError) return;
    setLoadingMore(true);
    const next = page + 1;
    setPage(next);
    loadPage(next).finally(() => setLoadingMore(false));
  }, [loading, loadingMore, reachedEnd, loadMoreError, page, loadPage]);

  const retryMore = useCallback(() => {
    setLoadMoreError(null);
    setLoadingMore(true);
    const next = page + 1;
    setPage(next);
    loadPage(next).finally(() => setLoadingMore(false));
  }, [page, loadPage]);

  const padding = getHorizontalPadding(deviceKind);
  const baseColumns = getGridColumns(deviceKind);
  const columns = browseStyle === 'list' ? 1 : browseStyle === 'rows' ? Math.max(2, baseColumns - 1) : baseColumns;
  const gap = browseStyle === 'list' ? 10 : 12;
  const cardWidth = browseStyle === 'list' ? width - padding * 2 : (width - padding * 2 - gap * (columns - 1)) / columns;

  return (
    <Box className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View style={[styles.header, { paddingHorizontal: padding }]}>
        <Focusable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={12}
          style={[
            styles.backButton,
            {
              borderColor: colors.hairline,
              backgroundColor: colors.surfaceAlt,
            },
          ]}
          focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
        >
          <Icon as={ArrowLeft} size="md" color={colors.text} />
        </Focusable>
        <View style={styles.headerText}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
            {title}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textDim }]}>
            {items.length
              ? `${items.length}${reachedEnd ? '' : '+'} titles`
              : 'Browsing the shelf'}
          </Text>
        </View>
        <BrowseStyleToggle value={browseStyle} onChange={setBrowseStyle} compact />
      </View>

      {loading ? (
        <GridSkeleton rows={5} paddingTop={4} />
      ) : error && !items.length ? (
        <ErrorState
          title="Couldn't load this list"
          error={error}
          onRetry={retry}
          retrying={loading}
        />
      ) : (
        <FlatList
          data={items}
          key={`${browseStyle}-${columns}`}
          numColumns={columns}
          style={{ flex: 1 }}
          keyExtractor={keyOf}
          columnWrapperStyle={columns > 1 ? { gap } : undefined}
          contentContainerStyle={{
            gap,
            paddingHorizontal: padding,
            paddingBottom: insets.bottom + 16,
          }}
          showsVerticalScrollIndicator={false}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          renderItem={({ item }) => {
            if (browseStyle === 'list') {
              const poster = TMDBService.getImageUrl(item.poster_path, 'w185');
              const year = (getReleaseDate(item) ?? '').slice(0, 4);
              const rating = item.vote_average ? item.vote_average.toFixed(1) : null;
              return (
                <Focusable
                  onPress={() => navigation.push('Detail', { item })}
                  style={[styles.listRow, { borderColor: colors.hairline, backgroundColor: colors.surface }]}
                  focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
                >
                  {poster ? (
                    <Image source={{ uri: poster }} alt={getTitle(item)} style={styles.listPoster} />
                  ) : (
                    <View style={[styles.listPoster, { backgroundColor: colors.surfaceAlt }]} />
                  )}
                  <View style={styles.listBody}>
                    <Text numberOfLines={1} style={[styles.listTitle, { color: colors.text }]}>{getTitle(item)}</Text>
                    <Text numberOfLines={1} style={[styles.listMeta, { color: colors.textDim }]}>
                      {(item.media_type === 'tv' ? 'Series' : 'Film')}{year ? ` · ${year}` : ''}
                    </Text>
                    {rating ? (
                      <View style={styles.ratingRow}>
                        <Icon as={Star} size="xs" color={colors.warning} />
                        <Text style={[styles.ratingText, { color: colors.textMuted }]}>{rating}</Text>
                      </View>
                    ) : null}
                  </View>
                </Focusable>
              );
            }
            return (
              <ContentCard
                item={item}
                width={cardWidth}
                onPress={(i) => navigation.push('Detail', { item: i })}
              />
            );
          }}
          ListFooterComponent={
            loadingMore ? (
              <Center className="py-6">
                <Spinner color={colors.brand} />
              </Center>
            ) : loadMoreError ? (
              <ErrorState
                compact
                title="Couldn't load more"
                error={loadMoreError}
                onRetry={retryMore}
                retrying={loadingMore}
              />
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon={Film}
              title="Nothing here yet"
              description="This category has no titles right now. Try another row from Home."
              actionLabel="Try again"
              onAction={retry}
              compact
            />
          }
        />
      )}
    </Box>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
    paddingBottom: 14,
    flexGrow: 0,
    flexShrink: 0,
  },
  backButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 21,
    lineHeight: 27,
    letterSpacing: -0.3,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 1,
    fontSize: 11.5,
    lineHeight: 15,
    letterSpacing: 0.2,
    fontWeight: '500',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  listPoster: {
    width: 58,
    height: 84,
    borderRadius: 10,
  },
  listBody: {
    flex: 1,
    minWidth: 0,
  },
  listTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  listMeta: {
    marginTop: 3,
    fontSize: 11.5,
    lineHeight: 15,
  },
  ratingRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '600',
  },
});
