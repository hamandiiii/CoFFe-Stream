import type { MediaItem } from '@/src/types';

/**
 * Stable identity for a movie or TV show across every feed/shelf.
 * TMDB ids are only unique *within* a media type, so the type is part of the
 * key (movie 12 and TV 12 are different titles).
 */
export const mediaKey = (item: MediaItem): string =>
  `${item.media_type ?? 'movie'}:${item.id}`;

/** First occurrence wins — used to keep one title out of multiple shelves. */
export const dedupeMedia = (items: MediaItem[]): MediaItem[] => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = mediaKey(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
