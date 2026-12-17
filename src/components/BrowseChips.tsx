import { StyleSheet } from 'react-native';
import { Globe } from 'lucide-react-native';
import { ScrollView } from '@/components/ui/scroll-view';
import { Box } from '@/components/ui/box';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Focusable } from '@/src/components/Focusable';
import { buildBrowseChips } from '@/src/config/homeFeed';
import { getRegionName, useCatalogRegion } from '@/src/hooks/useCatalogRegion';
import { usePalette } from '@/src/hooks/usePalette';
import type { CategoryQuery } from '@/src/services/categories';
import type { DeviceKind } from '@/src/utils/responsive';
import { getHorizontalPadding } from '@/src/utils/responsive';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';

interface BrowseChipsProps {
  deviceKind: DeviceKind;
  onSelect: (title: string, query: CategoryQuery) => void;
  onRegionPress: () => void;
}

export const BrowseChips = ({
  deviceKind,
  onSelect,
  onRegionPress,
}: BrowseChipsProps) => {
  const { colors } = usePalette();
  const padding = getHorizontalPadding(deviceKind);
  const { region } = useCatalogRegion();
  const chips = buildBrowseChips(region);

  return (
    <Box style={{ marginBottom: 18 }}>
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
        <Focusable
          onPress={onRegionPress}
          accessibilityLabel={`Change region — currently ${getRegionName(region)}`}
          style={[
            styles.chip,
            styles.regionChip,
            {
              borderColor: colors.hairlineStrong,
              backgroundColor: colors.surfaceAlt,
            },
          ]}
          focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
        >
          <Icon as={Globe} size="xs" color={colors.brand} />
          <Text style={[styles.label, { color: colors.text }]}>
            {getRegionName(region)}
          </Text>
        </Focusable>
        {chips.map((chip) => (
          <Focusable
            key={chip.label}
            onPress={() => onSelect(chip.label, chip.query)}
            style={[
              styles.chip,
              { borderColor: colors.hairline, backgroundColor: 'transparent' },
            ]}
            focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
          >
            <Text style={[styles.label, { color: colors.textMuted }]}>
              {chip.label}
            </Text>
          </Focusable>
        ))}
      </ScrollView>
    </Box>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  regionChip: {
    paddingLeft: 11,
  },
  label: {
    fontSize: 12.5,
    lineHeight: 16,
    letterSpacing: 0.1,
    fontWeight: '600',
  },
});
