import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { IntroOverlay } from '@/src/components/intro/IntroOverlay';
import { DetailScreen } from '@/src/screens/DetailScreen';
import { PersonScreen } from '@/src/screens/PersonScreen';
import { PlayerScreen } from '@/src/screens/PlayerScreen';
import { LivePlayerScreen } from '@/src/screens/LivePlayerScreen';
import { ViewMoreScreen } from '@/src/screens/ViewMoreScreen';
import { CategoryScreen } from '@/src/screens/CategoryScreen';
import { SubtitleSettingsScreen } from '@/src/screens/SubtitleSettingsScreen';
import { ServerSettingsScreen } from '@/src/screens/ServerSettingsScreen';
import { VideoQualitySettingsScreen } from '@/src/screens/VideoQualitySettingsScreen';
import { VideoAspectSettingsScreen } from '@/src/screens/VideoAspectSettingsScreen';
import { RegionSettingsScreen } from '@/src/screens/RegionSettingsScreen';
import { DnsSettingsScreen } from '@/src/screens/DnsSettingsScreen';
import { ThemeSettingsScreen } from '@/src/screens/ThemeSettingsScreen';
import { StorageSettingsScreen } from '@/src/screens/StorageSettingsScreen';
import { WelcomeSettingsScreen } from '@/src/screens/WelcomeSettingsScreen';
import { PlaybackPerformanceScreen } from '@/src/screens/PlaybackPerformanceScreen';
import { DisclaimerScreen } from '@/src/screens/DisclaimerScreen';
import { CreditsScreen } from '@/src/screens/CreditsScreen';
import { FinishedMoviesScreen } from '@/src/screens/FinishedMoviesScreen';
import { TabNavigator } from './TabNavigator';
import { TVNavigator } from './TVNavigator';
import { useWelcomeSettings } from '@/src/hooks/useWelcomeSettings';
import { usePalette } from '@/src/hooks/usePalette';
import { isTVLayout } from '@/src/utils/tv';
import { isTablet } from '@/src/utils/responsive';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

// Phones are locked to portrait everywhere; only the Player screen may rotate
// to landscape. Tablets, TVs, and Mac Catalyst windows are free to rotate
// (`default`) since they can be resized/oriented arbitrarily.
const flexibleDevice = isTVLayout || isTablet();
const appOrientation = flexibleDevice ? 'default' : 'portrait';
// The player is always landscape, on every form factor.
const playerOrientation = 'landscape';

export const AppNavigator = () => {
  const { mode: welcomeMode, ready: welcomeReady } = useWelcomeSettings();
  const { colors, mode } = usePalette();
  const [introDone, setIntroDone] = useState(false);

  // Screens paint their own background; the navigator theme keeps transition
  // backdrops and the status bar in step with the active palette.
  const navTheme = useMemo(() => {
    const base = mode === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: mode === 'dark',
      colors: {
        ...base.colors,
        background: colors.bg,
        card: colors.bg,
        primary: colors.brand,
        text: colors.text,
        border: colors.hairline,
        notification: colors.brand,
      },
    };
  }, [colors, mode]);

  // One AsyncStorage read gates the first frame so "No intro" never flashes
  // the overlay for a moment on a cold start.
  if (!welcomeReady) {
    return <View style={{ flex: 1, backgroundColor: '#04060C' }} />;
  }

  return (
    <>
      <NavigationContainer ref={navigationRef} theme={navTheme}>
        <Stack.Navigator
          initialRouteName="Main"
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            orientation: appOrientation,
          }}
        >
          <Stack.Screen
            name="Main"
            component={isTVLayout ? TVNavigator : TabNavigator}
            options={{ animation: 'fade' }}
          />
          <Stack.Screen
            name="Detail"
            component={DetailScreen}
            options={{ animation: 'slide_from_bottom' }}
          />
          <Stack.Screen name="Person" component={PersonScreen} />
          <Stack.Screen name="ViewMore" component={ViewMoreScreen} />
          <Stack.Screen name="Category" component={CategoryScreen} />
          <Stack.Screen
            name="SubtitleSettings"
            component={SubtitleSettingsScreen}
          />
          <Stack.Screen name="ServerSettings" component={ServerSettingsScreen} />
          <Stack.Screen
            name="VideoQualitySettings"
            component={VideoQualitySettingsScreen}
          />
          <Stack.Screen
            name="VideoAspectSettings"
            component={VideoAspectSettingsScreen}
          />
          <Stack.Screen name="RegionSettings" component={RegionSettingsScreen} />
          <Stack.Screen name="DnsSettings" component={DnsSettingsScreen} />
          <Stack.Screen name="ThemeSettings" component={ThemeSettingsScreen} />
          <Stack.Screen
            name="WelcomeSettings"
            component={WelcomeSettingsScreen}
          />
          <Stack.Screen
            name="StorageSettings"
            component={StorageSettingsScreen}
          />
          <Stack.Screen
            name="PlaybackPerformance"
            component={PlaybackPerformanceScreen}
          />
          <Stack.Screen name="Disclaimer" component={DisclaimerScreen} />
          <Stack.Screen name="Credits" component={CreditsScreen} />
          <Stack.Screen name="FinishedMovies" component={FinishedMoviesScreen} />
          <Stack.Screen
            name="Player"
            component={PlayerScreen}
            options={{ animation: 'fade', orientation: playerOrientation }}
          />
          <Stack.Screen
            name="LivePlayer"
            component={LivePlayerScreen}
            options={{ animation: 'fade', orientation: playerOrientation }}
          />
        </Stack.Navigator>
      </NavigationContainer>

      {/* Overlay, not a route: the app is already mounted underneath, so the
          reveal is a single crossfade instead of a navigation transition. */}
      {welcomeMode === 'quick' && !introDone ? (
        <IntroOverlay onFinish={() => setIntroDone(true)} />
      ) : null}
    </>
  );
};
