import { Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, type LucideIcon } from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { Focusable } from '@/src/components/Focusable';
import type {
  BrowseScope,
  CategoryDefinition,
} from '@/src/config/categoriesCatalog';
import {
  getGridColumns,
  getHorizontalPadding,
  type DeviceKind,
} from '@/src/utils/responsive';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';

export interface CategoriesOverlayEntry {
  id: string;
  name: string;
  icon: LucideIcon;
  category?: CategoryDefinition;
}

interface CategoriesOverlayProps {
  visible: boolean;
  entries: CategoriesOverlayEntry[];
  deviceKind: DeviceKind;
  scope: BrowseScope;
  onScopeChange: (scope: BrowseScope) => void;
  onClose: () => void;
  onSelect: (scope: BrowseScope, category?: CategoryDefinition) => void;
}

const SCOPES: { key: BrowseScope; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'series', label: 'Series' },
  { key: 'films', label: 'Films' },
];

/**
 * Full-screen, glassmorphic category picker. Rendered through a native Modal
 * so it covers the whole app (including the sticky header and tab bar) on
 * every platform instead of being clipped by the Home ScrollView.
 */
export const CategoriesOverlay = ({
  visible,
  entries,
  deviceKind,
  scope,
  onScopeChange,
  onClose,
  onSelect,
}: CategoriesOverlayProps) => {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const padding = getHorizontalPadding(deviceKind);
  const columns = getGridColumns(deviceKind);
  const gap = deviceKind === 'tv' ? 18 : 12;
  const cardWidth = Math.max(
    110,
    Math.floor((width - padding * 2 - gap * (columns - 1)) / columns),
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <BlurView
          intensity={92}
          tint="dark"
          style={[StyleSheet.absoluteFill, styles.glass]}
        />

        <View
          style={[
            StyleSheet.absoluteFill,
            {
              paddingTop: insets.top + (deviceKind === 'tv' ? 40 : 20),
              paddingBottom: insets.bottom + 16,
              paddingHorizontal: padding,
            },
          ]}
        >
          <VStack space="lg" className="flex-1">
            <HStack className="items-center justify-between">
              <VStack>
                <Heading
                  size={deviceKind === 'phone' ? 'xl' : '2xl'}
                  bold
                  className="text-foreground"
                >
                  Categories
                </Heading>
                <Text size="sm" className="text-muted-foreground">
                  Pick your mood, brewed your way
                </Text>
              </VStack>
              <HStack space="xs">
                {SCOPES.map((option) => {
                  const active = option.key === scope;
                  return (
                    <Focusable
                      key={option.key}
                      onPress={() => onScopeChange(option.key)}
                      accessibilityLabel={`Show ${option.label} categories`}
                      className={`rounded-full border px-4 py-2 ${
                        active
                          ? 'border-white/60 bg-primary/30'
                          : 'border-white/25 bg-white/10'
                      }`}
                      focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
                    >
                      <Text
                        size="sm"
                        bold={active}
                        className={active ? 'text-foreground' : 'text-white/80'}
                      >
                        {option.label}
                      </Text>
                    </Focusable>
                  );
                })}
              </HStack>
            </HStack>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                flexGrow: 1,
                paddingBottom: 24,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap,
                }}
              >
                {entries.map((entry) => (
                  <Focusable
                    key={entry.id}
                    onPress={() => onSelect(scope, entry.category)}
                    accessibilityLabel={entry.name}
                    style={{ width: cardWidth }}
                    className="rounded-2xl border border-white/15 bg-white/10 px-4 py-4"
                    focusedClassName={`border-white/70 bg-primary/25 ${TV_FOCUS_BORDER_CLASSNAME}`}
                  >
                    <HStack space="sm" className="items-center">
                      <Box
                        className="rounded-xl border border-white/15 bg-primary/25 items-center justify-center"
                        style={{
                          width: deviceKind === 'tv' ? 48 : 36,
                          height: deviceKind === 'tv' ? 48 : 36,
                        }}
                      >
                        <Icon
                          as={entry.icon}
                          size={deviceKind === 'tv' ? 'lg' : 'sm'}
                          className="text-foreground"
                        />
                      </Box>
                      <Text
                        size={deviceKind === 'tv' ? 'md' : 'sm'}
                        bold
                        className="flex-1 text-foreground"
                        numberOfLines={2}
                      >
                        {entry.name}
                      </Text>
                    </HStack>
                  </Focusable>
                ))}
              </View>
            </ScrollView>

            <HStack className="justify-center">
              <Focusable
                onPress={onClose}
                accessibilityLabel="Close categories"
                hasTVPreferredFocus
                className="w-14 items-center justify-center rounded-full border border-white/40 bg-black/50 py-3"
                focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
              >
                <Icon as={X} className="text-white" />
              </Focusable>
            </HStack>
          </VStack>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  glass: {
    backgroundColor: 'rgba(9, 6, 6, 0.66)',
  },
});
