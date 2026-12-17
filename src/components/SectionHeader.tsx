import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Heading } from '@/components/ui/heading';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { Focusable } from '@/src/components/Focusable';
import { usePalette } from '@/src/hooks/usePalette';
import type { DeviceKind } from '@/src/utils/responsive';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';

interface SectionHeaderProps {
  title: string;
  /** Optional second line under the title (kept short — it's a whisper). */
  subtitle?: string;
  /** Right-hand text action, e.g. "View More". Ignored when `right` is set. */
  actionLabel?: string;
  onAction?: () => void;
  /** Custom right-hand content (selection chips, counters…). Wins over action. */
  right?: ReactNode;
  /** Optional leading slot instead of the accent bar (icon chip, rank…). */
  leading?: ReactNode;
  deviceKind?: DeviceKind;
  /** Horizontal gutter matching the row's scroll padding. */
  paddingHorizontal?: number;
  /** Jump the section up against the previous block (hero, chips…). */
  flush?: boolean;
}

/**
 * One header for every Home shelf.
 *
 * Before this existed, `ContentRow`, `TopTenRow` and `GenreGrid` each carried
 * their own hand-rolled header with slightly different spacing, sizes and
 * hard-coded reds — which read as three unrelated designs stacked vertically.
 */
export const SectionHeader = ({
  title,
  subtitle,
  actionLabel = 'View More',
  onAction,
  right,
  leading,
  deviceKind = 'phone',
  paddingHorizontal = 16,
  flush = false,
}: SectionHeaderProps) => {
  const { colors } = usePalette();
  const isTv = deviceKind === 'tv';

  // TV keeps the original markup and sizing verbatim so D-pad focus order,
  // hit areas and heading scale are untouched by the redesign.
  if (isTv) {
    return (
      <Box className="mb-3">
        <HStack
          className="items-center justify-between"
          style={{ paddingHorizontal }}
        >
          <HStack space="sm" className="items-center">
            {leading ?? (
              <LinearGradient
                colors={[colors.brand, colors.brandPress]}
                style={{ width: 4, height: 24, borderRadius: 999 }}
              />
            )}
            <VStack>
              <Heading size="2xl" className="text-foreground">
                {title}
              </Heading>
              {subtitle ? (
                <Text size="2xs" className="text-muted-foreground">
                  {subtitle}
                </Text>
              ) : null}
            </VStack>
          </HStack>
          <HStack space="sm" className="items-center">
            {right}
            {onAction && !right ? (
              <Focusable
                onPress={onAction}
                className="flex-row items-center gap-1 rounded-md"
                focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
              >
                <Text size="sm" className="text-muted-foreground">
                  {actionLabel}
                </Text>
                <Icon
                  as={ChevronRight}
                  size="sm"
                  className="text-muted-foreground"
                />
              </Focusable>
            ) : null}
          </HStack>
        </HStack>
      </Box>
    );
  }

  return (
    <View
      style={[
        styles.wrap,
        { paddingHorizontal, marginTop: flush ? 0 : 4 },
      ]}
    >
      <View style={styles.left}>
        {leading ?? (
          <LinearGradient
            colors={[colors.brand, colors.brandPress]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.accentBar}
          />
        )}
        <View style={styles.titles}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text
              numberOfLines={1}
              style={[styles.subtitle, { color: colors.textDim }]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {right ??
        (onAction ? (
          <Focusable
            onPress={onAction}
            hitSlop={8}
            accessibilityLabel={`${actionLabel} — ${title}`}
            className="flex-row items-center"
            style={styles.action}
            focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
          >
            <Text style={[styles.actionText, { color: colors.textMuted }]}>
              {actionLabel}
            </Text>
            <Icon as={ChevronRight} size="xs" color={colors.textDim} />
          </Focusable>
        ) : null)}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  accentBar: {
    width: 3,
    height: 18,
    borderRadius: 2,
  },
  titles: {
    flexShrink: 1,
  },
  title: {
    fontSize: 17,
    lineHeight: 21,
    letterSpacing: -0.2,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 1,
    fontSize: 11.5,
    lineHeight: 15,
    letterSpacing: 0.1,
    fontWeight: '500',
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingLeft: 8,
  },
  actionText: {
    fontSize: 12.5,
    lineHeight: 16,
    letterSpacing: 0.1,
    fontWeight: '600',
  },
});
