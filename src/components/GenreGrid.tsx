import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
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
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Focusable } from '@/src/components/Focusable';
import { SectionHeader } from '@/src/components/SectionHeader';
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
import { usePalette } from '@/src/hooks/usePalette';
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
  const { colors } = usePalette();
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
    <Box className="mb-7">
      <SectionHeader
        title="Categories"
        subtitle="Pick your mood, brewed your way"
        deviceKind={deviceKind}
        paddingHorizontal={padding}
        leading={
          <LinearGradient
            colors={[colors.brand, colors.brandPress]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconChip}
          >
            <Icon as={Coffee} size="sm" color={colors.brandContrast} />
          </LinearGradient>
        }
      />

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
              style={[
                styles.chip,
                {
                  borderColor: active ? colors.brand : colors.hairline,
                  backgroundColor: active ? colors.brandSoft : colors.surfaceAlt,
                },
              ]}
              focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
            >
              <Text
                style={[
                  styles.chipLabel,
                  {
                    color: active ? colors.brand : colors.textMuted,
                    fontWeight: active ? '700' : '500',
                  },
                ]}
              >
                {option.label}
              </Text>
            </Focusable>
          );
        })}
        <Focusable
          onPress={() => setCategoriesOpen(true)}
          accessibilityLabel="Open all categories"
          style={[
            styles.chip,
            styles.chipIconRow,
            {
              borderColor: colors.hairlineStrong,
              backgroundColor: colors.surfaceAlt,
            },
          ]}
          focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
        >
          <Icon as={Sparkles} size="xs" color={colors.brand} />
          <Text style={[styles.chipLabel, { color: colors.text }]}>
            All categories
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

const styles = StyleSheet.create({
  iconChip: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipLabel: {
    fontSize: 13,
    lineHeight: 17,
    letterSpacing: 0.1,
  },
});
