import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { AppNavigator } from '@/src/navigation/AppNavigator';
import { SubtitleSettingsProvider } from '@/src/hooks/useSubtitleSettings';
import { ContinueWatchingProvider } from '@/src/hooks/useContinueWatching';
import { FinishedMoviesProvider } from '@/src/hooks/useFinishedMovies';
import { ServersProvider } from '@/src/hooks/useServers';
import { MyListProvider } from '@/src/hooks/useMyList';
import { CatalogRegionProvider } from '@/src/hooks/useCatalogRegion';
import { DnsSettingsProvider } from '@/src/hooks/useDnsSettings';
import { ThemeProvider, useTheme } from '@/src/hooks/useTheme';
import { HomeDataProvider } from '@/src/hooks/useHomeData';
import { VideoQualityProvider } from '@/src/hooks/useVideoQuality';
import { VideoAspectProvider } from '@/src/hooks/useVideoAspect';
import { PlayerDebugSettingsProvider } from '@/src/hooks/usePlayerDebugSettings';
import { PlaybackSettingsProvider } from '@/src/hooks/usePlaybackSettings';
import { WelcomeSettingsProvider } from '@/src/hooks/useWelcomeSettings';
import { PlayerPreferencesProvider } from '@/src/hooks/usePlayerPreferences';
import { AppPreferencesProvider } from '@/src/hooks/useAppPreferences';
import { DownloadsProvider } from '@/src/hooks/useDownloads';
import { DownloadResolverHost } from '@/src/components/DownloadResolverHost';
import { lockPortrait } from '@/src/utils/orientation';
import { bootstrapDownloadPermissions } from '@/src/utils/downloadPermissions';
import { bootstrapReleaseReminders } from '@/src/services/ReleaseReminderService';
import { UpdateModal } from '@/src/components/UpdateModal';
import {
  installUpdate,
  registerUpdateChecks,
  skipUpdate,
  type UpdateCandidate,
} from '@/src/services/update';
import '@/global.css';

// Inner component so it can read the theme context provided above.
function AppInner() {
  const { mode, palette } = useTheme();
  const gluestackMode = mode === 'system' ? 'system' : mode;
  const [updateRelease, setUpdateRelease] = useState<UpdateCandidate | null>(null);
  useEffect(() => {
    lockPortrait();
    void bootstrapDownloadPermissions();
    void bootstrapReleaseReminders();
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js');
    }
    return registerUpdateChecks(setUpdateRelease);
  }, []);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <GluestackUIProvider mode={gluestackMode} palette={palette}>
          <ServersProvider>
            <MyListProvider>
              <CatalogRegionProvider>
                <DnsSettingsProvider>
                  <HomeDataProvider>
                    <SubtitleSettingsProvider>
                      <PlayerPreferencesProvider>
                        <AppPreferencesProvider>
                          <VideoQualityProvider>
                            <VideoAspectProvider>
                              <PlayerDebugSettingsProvider>
                                <PlaybackSettingsProvider>
                                  <FinishedMoviesProvider>
                                    <ContinueWatchingProvider>
                                      <DownloadsProvider>
                                        <WelcomeSettingsProvider>
                                          <StatusBar style="light" />
                                          <AppNavigator />
                                          <DownloadResolverHost />
                                          <UpdateModal
                                            release={updateRelease}
                                            onSkip={(release) => {
                                              setUpdateRelease(null);
                                              void skipUpdate(release.version);
                                            }}
                                            onUpdate={(release) => {
                                              setUpdateRelease(null);
                                              void installUpdate(release);
                                            }}
                                          />
                                        </WelcomeSettingsProvider>
                                      </DownloadsProvider>
                                    </ContinueWatchingProvider>
                                  </FinishedMoviesProvider>
                                </PlaybackSettingsProvider>
                              </PlayerDebugSettingsProvider>
                            </VideoAspectProvider>
                          </VideoQualityProvider>
                        </AppPreferencesProvider>
                      </PlayerPreferencesProvider>
                    </SubtitleSettingsProvider>
                  </HomeDataProvider>
                </DnsSettingsProvider>
              </CatalogRegionProvider>
            </MyListProvider>
          </ServersProvider>
        </GluestackUIProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  );
}
