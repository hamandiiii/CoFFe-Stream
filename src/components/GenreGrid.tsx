import { useMemo, useState } from 'react';
import { ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Baby,
  Clapperboard,
  Coffee,
  Compass,
  Drama,
  Ghost,
  Heart,
  Landmark,
  Laugh,
  Music,
  Rocket,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Tv,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { Focusable } from '@/src/components/Focusable';
import {
  CategoriesOverlay,
  type CategoriesOverlayEntry,
} from '@/src/components/CategoriesOverlay';
import {
  CATEGORY_CATALOG,
  supportsScope,
  type BrowseScope,
  type CategoryDefinition,
} from '@/src/config/categoriesCatalog';
import type { DeviceKind } from '@/src/utils/responsive';
import { getHorizontalPadding } from '@/src/utils/responsive';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';

interface GenreGridProps {
  deviceKind: DeviceKind;
  onSelect: (scope: BrowseScope, category?: CategoryDefinition) => void;
}

const SCOPES: { key: BrowseScope; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'series', label: 'Series' },
  { key: 'films', label: 'Films' },
];

const ICON_BY_NAME: Record<string, LucideIcon> = {
  action: Swords,
  'action & adventure': Swords,
  adventure: Compass,
  animation: Sparkles,
  comedy: Laugh,
  crime: Shield,
  documentaries: Landmark,
  documentary: Landmark,
  drama: Drama,
  family: Users,
  fantasy: Sparkles,
  history: Landmark,
  horror: Ghost,
  kids: Baby,
  music: Music,
  mystery: Skull,
  reality: Tv,
  romance: Heart,
  'sci-fi': Rocket,
  'science fiction': Rocket,
  'sci-fi & fantasy': Rocket,
  thrillers: Skull,
  thriller: Skull,
  war: Swords,
  westerns: Landmark,
  western: Landmark,
};

const iconFor = (name: string): LucideIcon =>
  ICON_BY_NAME[name.trim().toLowerCase()] ?? Clapperboard;

const scopeName = (scope: BrowseScope): string =>
  scope === 'series' ? 'All Series' : scope === 'films' ? 'All Films' : 'Everything';

export const GenreGrid = ({ deviceKind, onSelect }: GenreGridProps) => {
  const padding = getHorizontalPadding(deviceKind);
  const [scope, setScope] = useState<BrowseScope>('all');
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const entries = useMemo<CategoriesOverlayEntry[]>(
    () => [
      { id: `all-${scope}`, name: scopeName(scope), icon: Sparkles },
      ...CATEGORY_CATALOG.filter((category) => supportsScope(category, scope)).map(
        (category) => ({
          id: category.id,
          name: category.name,
          icon: iconFor(category.name),
          category,
        }),
      ),
    ],
    [scope],
  );

  const handleSelect = (
    nextScope: BrowseScope,
    category?: CategoryDefinition,
  ) => {
    setCategoriesOpen(false);
    onSelect(nextScope, category);
  };

  return (
    <Box className="mb-6">
      <HStack
        className="mb-3 items-center justify-between"
        style={{ paddingHorizontal: padding }}
      >
        <HStack space="sm" className="items-center">
          <LinearGradient
            colors={['#D32F2F', '#7A1414']}
            style={{
              width: 32,
              height: 32,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 12,
            }}
          >
            <Icon as={Coffee} size="sm" className="text-primary-foreground" />
          </LinearGradient>
          <VStack>
            <Heading size="md" bold className="text-foreground">
              Categories
            </Heading>
            <Text size="2xs" className="text-muted-foreground">
              Pick your mood, brewed your way
            </Text>
          </VStack>
        </HStack>
      </HStack>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: padding,
          gap: 8,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        {SCOPES.map((option) => {
          const active = scope === option.key;
          return (
            <Focusable
              key={option.key}
              onPress={() => setScope(option.key)}
              className={`rounded-full border px-4 py-2 ${
                active
                  ? 'border-white/70 bg-white/15'
                  : 'border-white/35 bg-black/30'
              }`}
              focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
            >
              <Text
                size="sm"
                bold={active}
                className={active ? 'text-foreground' : 'text-muted-foreground'}
              >
                {option.label}
              </Text>
            </Focusable>
          );
        })}
        <Focusable
          onPress={() => setCategoriesOpen(true)}
          accessibilityLabel="Open all categories"
          className="rounded-full border border-white/70 bg-white/15 px-4 py-2"
          focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
        >
          <Text size="sm" bold className="text-foreground">
            Categories
          </Text>
        </Focusable>
      </ScrollView>

      <CategoriesOverlay
        visible={categoriesOpen}
        entries={entries}
        deviceKind={deviceKind}
        scope={scope}
        onScopeChange={setScope}
        onClose={() => setCategoriesOpen(false)}
        onSelect={handleSelect}
      />
    </Box>
  );
};
