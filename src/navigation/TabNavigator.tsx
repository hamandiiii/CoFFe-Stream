import {
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import {
  Download as DownloadIcon,
  Home as HomeIcon,
  Radio as LiveIcon,
  Sparkles as NewIcon,
  Search as SearchIcon,
  Settings as SettingsIcon,
} from 'lucide-react-native';
import { HomeScreen } from '@/src/screens/HomeScreen';
import { SearchScreen } from '@/src/screens/SearchScreen';
import { NewScreen } from '@/src/screens/NewScreen';
import { SettingsScreen } from '@/src/screens/SettingsScreen';
import { DownloadsScreen } from '@/src/screens/DownloadsScreen';
import { LiveTvScreen } from '@/src/screens/LiveTvScreen';
import { GlassTabBar } from '@/src/components/nav/GlassTabBar';
import { LIVE_TV_CONFIG } from '@/src/config/env';
import { useAppPreferences } from '@/src/hooks/useAppPreferences';

export type MainTabParamList = {
  Home: undefined;
  Search: undefined;
  New: undefined;
  Live: undefined;
  Downloads: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export const TabNavigator = () => {
  const { defaultTab } = useAppPreferences();
  const initialRouteName =
    defaultTab === 'New' ? 'New' : defaultTab === 'LiveTV' && LIVE_TV_CONFIG.enabled ? 'Live' : 'Home';

  return (
    <Tab.Navigator
      initialRouteName={initialRouteName}
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        // Colours and layout live in GlassTabBar (token-driven).
        sceneStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <HomeIcon color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Search"
        component={SearchScreen}
        options={{
          title: 'Search',
          tabBarIcon: ({ color, size }) => (
            <SearchIcon color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="New"
        component={NewScreen}
        options={{
          title: 'New',
          tabBarIcon: ({ color, size }) => (
            <NewIcon color={color} size={size} />
          ),
        }}
      />
      {LIVE_TV_CONFIG.enabled ? (
        <Tab.Screen
          name="Live"
          component={LiveTvScreen}
          options={{
            title: 'Live',
            tabBarIcon: ({ color, size }) => (
              <LiveIcon color={color} size={size} />
            ),
          }}
        />
      ) : null}
      <Tab.Screen
        name="Downloads"
        component={DownloadsScreen}
        options={{
          title: 'Downloads',
          tabBarIcon: ({ color, size }) => (
            <DownloadIcon color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <SettingsIcon color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};
