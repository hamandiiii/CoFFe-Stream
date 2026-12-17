import { StyleSheet, View } from 'react-native';
import { Grid2x2, LayoutList, Rows3 } from 'lucide-react-native';
import { Focusable } from '@/src/components/Focusable';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { usePalette } from '@/src/hooks/usePalette';
import { BROWSE_STYLE_OPTIONS, type BrowseStyle } from '@/src/hooks/useBrowseStyle';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';

const ICONS = {
  rows: Rows3,
  mosaic: Grid2x2,
  list: LayoutList,
} as const;

interface BrowseStyleToggleProps {
  value: BrowseStyle;
  onChange: (next: BrowseStyle) => void;
  compact?: boolean;
}

export const BrowseStyleToggle = ({
  value,
  onChange,
  compact = false,
}: BrowseStyleToggleProps) => {
  const { colors } = usePalette();
  return (
    <View style={[styles.wrap, { borderColor: colors.hairline, backgroundColor: colors.surfaceAlt }]}>
      {BROWSE_STYLE_OPTIONS.map((opt) => {
        const active = opt.key === value;
        const IconCmp = ICONS[opt.key];
        return (
          <Focusable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            accessibilityRole="button"
            accessibilityLabel={`${opt.label} view`}
            accessibilityState={{ selected: active }}
            style={[
              styles.item,
              compact ? styles.itemCompact : null,
              {
                backgroundColor: active ? colors.brandSoft : 'transparent',
                borderColor: active ? colors.hairlineStrong : 'transparent',
              },
            ]}
            focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
          >
            <Icon as={IconCmp} size="xs" color={active ? colors.brand : colors.textDim} />
            {!compact ? (
              <Text style={[styles.label, { color: active ? colors.text : colors.textDim }]}>
                {opt.label}
              </Text>
            ) : null}
          </Focusable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  itemCompact: {
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
  },
});
