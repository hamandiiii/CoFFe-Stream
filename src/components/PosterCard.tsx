import { ContentCard } from '@/src/components/ContentCard';
import type { MediaItem } from '@/src/types';

interface PosterCardProps {
  item: MediaItem;
  width: number;
  onPress: (item: MediaItem) => void;
  onLongPress?: (item: MediaItem) => void;
  hasTVPreferredFocus?: boolean;
  showTitle?: boolean;
  progress?: number;
  caption?: string;
  selectable?: boolean;
  onRequestDelete?: (item: MediaItem) => void;
}

/**
 * Poster card alias (2:3) used by the redesign system.
 * Keeps existing ContentCard behavior/data contract intact.
 */
export const PosterCard = (props: PosterCardProps) => <ContentCard {...props} />;
