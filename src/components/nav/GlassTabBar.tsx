import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { CommonActions } from '@react-navigation/native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { usePalette } from '@/src/hooks/usePalette';

/**
 * Floating glass tab bar.
 *
 * Replaces React Navigation's built-in `BottomTabBar` so the active tab gets
 * a sliding pill, labels are always visible, and the bar reads as a raised
 * surface instead of a flat strip glued to the screen edge.
 *
 * The bar stays in the layout flow (not absolutely positioned): tab screens
 * keep their existing bottom padding and nothing has to be re-padded.
 */
export const GlassTabBar = ({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) => {
  const { colors, radii, type, motion, mode } = usePalette();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const [rowWidth, setRowWidth] = useState(0);
  const count = state.routes.length;
  const itemWidth = count > 0 ? rowWidth / count : 0;

  // Six tabs on a narrow phone leave ~58px per item: shrink the label instead
  // of truncating "Downloads" into an ellipsis, and drop labels entirely on
  // the smallest screens where the icons alone read better.
  const itemWidthForLabel = count > 0 ? (width - 40) / count : 0;
  const showLabels = itemWidthForLabel >= 52;
  const labelSize = itemWidthForLabel >= 68 ? 10 : 9;

  const active = useSharedValue(state.index);

  useEffect(() => {
    active.value = withSpring(state.index, motion.spring);
  }, [active, motion.spring, state.index]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: active.value * itemWidth }],
  }));

  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: insets.bottom > 0 ? insets.bottom : 8,
        // Desktop windows are far wider than a thumb can reach: keep the bar
        // a comfortable pill instead of stretching it edge to edge.
        width: '100%',
        maxWidth: 640,
        alignSelf: 'center',
      }}
    >
      <View
        style={[
          styles.bar,
          {
            borderRadius: radii.xl,
            borderColor: colors.hairline,
            backgroundColor: colors.tabBar,
          },
        ]}
      >
        <BlurView
          intensity={Platform.OS === 'android' ? 40 : 60}
          tint={mode === 'dark' ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        <View
          style={styles.row}
          onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
        >
          {itemWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.indicator, indicatorStyle, { width: itemWidth }]}
            >
              <View
                style={[
                  styles.indicatorPill,
                  {
                    borderRadius: radii.lg,
                    backgroundColor: colors.brandSoft,
                    borderColor: colors.hairline,
                  },
                ]}
              >
                <View
                  style={{
                    width: 18,
                    height: 2.5,
                    borderRadius: 2,
                    backgroundColor: colors.brand,
                  }}
                />
              </View>
            </Animated.View>
          ) : null}

          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;
            const color = isFocused ? colors.brand : colors.textDim;
            const label =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : options.title ?? route.name;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.dispatch({
                  ...CommonActions.navigate(route),
                  target: state.key,
                });
              }
            };

            const onLongPress = () => {
              navigation.emit({ type: 'tabLongPress', target: route.key });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                testID={options.tabBarButtonTestID}
                onPress={onPress}
                onLongPress={onLongPress}
                style={styles.item}
              >
                <View style={styles.iconSlot}>
                  {options.tabBarIcon?.({
                    focused: isFocused,
                    color,
                    size: 22,
                  })}
                </View>
                {showLabels ? (
                  <Animated.Text
                    numberOfLines={1}
                    style={[
                      styles.label,
                      type.micro,
                      {
                        color,
                        fontSize: labelSize,
                        lineHeight: labelSize + 3,
                        fontWeight: isFocused ? '700' : '500',
                      },
                    ]}
                  >
                    {label}
                  </Animated.Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingVertical: 4,
  },
  indicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 0,
  },
  indicatorPill: {
    flex: 1,
    marginHorizontal: 3,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    paddingTop: 3,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 3,
    minHeight: 50,
  },
  iconSlot: {
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
    includeFontPadding: false,
  },
});
