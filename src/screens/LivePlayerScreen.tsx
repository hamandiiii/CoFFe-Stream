import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  Platform,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import type { ReactVideoSource } from 'react-native-video';
import Video from '@/src/components/player/VideoPlayer';
import { useKeepAwake } from 'expo-keep-awake';
import { NavigationBar } from 'expo-navigation-bar';
import { ArrowLeft, VideoOff } from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { Center } from '@/components/ui/center';
import { Icon } from '@/components/ui/icon';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { PlayerControls } from '@/src/components/player/PlayerControls';
import { PlayerGestureLayer } from '@/src/components/player/PlayerGestureLayer';
import { LivePlayerChannelDrawer } from '@/src/components/player/LivePlayerChannelDrawer';
import { useControlsVisibility } from '@/src/components/player/useControlsVisibility';
import { useTVRemote } from '@/src/components/player/useTVRemote';
import { useDevicePlaybackLevels } from '@/src/hooks/useDevicePlaybackLevels';
import { usePalette } from '@/src/hooks/usePalette';
import {
  DaddyLiveService,
  friendlyLiveTvError,
  type LiveChannel,
  type LiveStream,
} from '@/src/services/DaddyLiveService';
import { forceLandscape, restoreOrientation } from '@/src/utils/orientation';
import { isTV, isTVLayout, TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';
import { Focusable } from '@/src/components/Focusable';
import type { RootStackScreenProps } from '@/src/navigation/types';

export const LivePlayerScreen = ({
  route,
  navigation,
}: RootStackScreenProps<'LivePlayer'>) => {
  const { channel: initialChannel, channels, stream: initialStream } =
    route.params;
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  useKeepAwake('flick-live-player');
  const { colors } = usePalette();

  const [channel, setChannel] = useState<LiveChannel>(initialChannel);
  const [stream, setStream] = useState<LiveStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [paused, setPaused] = useState(false);
  const [channelsOpen, setChannelsOpen] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const streamRequestRef = useRef(0);
  const {
    volume,
    setVolume,
    brightness,
    onBrightnessChange,
    videoVolume,
  } = useDevicePlaybackLevels();

  const overlayOpen = channelsOpen;
  const { visible, show, toggle } = useControlsVisibility(!paused, overlayOpen);

  useEffect(() => {
    forceLandscape();
    if (Platform.OS === 'android') {
      NavigationBar.setHidden(true);
    }
    return () => {
      restoreOrientation();
      if (Platform.OS === 'android') {
        NavigationBar.setHidden(false);
      }
    };
  }, []);

  const loadStream = useCallback(async (next: LiveChannel) => {
    const requestId = ++streamRequestRef.current;
    setLoading(true);
    setError(null);
    setStream(null);
    setChannel(next);
    setResolvingId(next.id);
    try {
      const resolved = await DaddyLiveService.getStream(next.id);
      if (streamRequestRef.current !== requestId) return;
      setStream(resolved);
      void DaddyLiveService.pushRecent(next.id);
    } catch (e) {
      if (streamRequestRef.current === requestId) {
        setError(friendlyLiveTvError(e));
      }
    } finally {
      if (streamRequestRef.current === requestId) {
        setLoading(false);
        setResolvingId(null);
      }
    }
  }, []);

  useEffect(() => {
    if (initialStream?.url) {
      streamRequestRef.current += 1;
      setChannel(initialChannel);
      setStream(initialStream);
      setLoading(false);
      void DaddyLiveService.pushRecent(initialChannel.id);
    } else {
      void loadStream(initialChannel);
    }
    return () => {
      streamRequestRef.current += 1;
    };
  }, [initialChannel, initialStream, loadStream]);

  const source = useMemo<ReactVideoSource | null>(() => {
    if (!stream?.url) return null;
    return {
      uri: stream.url,
      type: /\.mpd(\?|$)/i.test(stream.url) ? 'mpd' : 'm3u8',
      headers: stream.headers,
    };
  }, [stream]);

  const handleSelectChannel = useCallback(
    (next: LiveChannel) => {
      if (next.id === channel.id) {
        setChannelsOpen(false);
        return;
      }
      setChannelsOpen(false);
      void loadStream(next);
    },
    [channel.id, loadStream],
  );

  useTVRemote({
    onPlayPause: overlayOpen ? undefined : () => setPaused((p) => !p),
    onSelect: undefined,
    onUp: overlayOpen ? undefined : show,
    onDown: overlayOpen ? undefined : show,
  });

  const handleBack = useCallback(() => navigation.goBack(), [navigation]);

  // Android TV Back must leave the live player, never the app.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, [handleBack]);

  return (
    <Box className="flex-1 bg-black">
      <StatusBar hidden />
      {source && !loading ? (
        <Video
          key={channel.id}
          source={source}
          style={
            isTV
              ? StyleSheet.absoluteFill
              : { width: windowWidth, height: windowHeight }
          }
          controls={false}
          resizeMode="contain"
          pointerEvents="none"
          paused={paused}
          volume={videoVolume}
          playInBackground={false}
          ignoreSilentSwitch="ignore"
          onError={() => {
            setStream(null);
            setError('This channel failed to play. Try another one.');
          }}
        />
      ) : null}

      {loading ? (
        <Center style={StyleSheet.absoluteFill} className="bg-black">
          <Spinner size="large" color={colors.brand} />
          <Text className="mt-4 text-muted-foreground">
            Tuning {channel.name}…
          </Text>
        </Center>
      ) : null}

      {error && !loading ? (
        <Center style={StyleSheet.absoluteFill} className="bg-black px-8">
          <Icon as={VideoOff} size="xl" className="mb-4 text-muted-foreground" />
          <Text size="lg" bold className="text-center text-foreground">
            Can’t play this channel
          </Text>
          <Text size="sm" className="mt-2 text-center text-muted-foreground">
            {error}
          </Text>
          <Focusable
            onPress={() => void loadStream(channel)}
            className="mt-5 rounded-full bg-primary px-5 py-3"
            focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
            accessibilityRole="button"
            accessibilityLabel="Retry channel"
          >
            <Text size="sm" bold className="text-primary-foreground">
              Try again
            </Text>
          </Focusable>
        </Center>
      ) : null}

      {visible && !loading && !error ? (
        <PlayerControls
          title={channel.name}
          subtitle={channel.nowPlaying}
          playing={!paused}
          currentTime={0}
          duration={0}
          isLive
          onOverlayPress={toggle}
          onBack={handleBack}
          onTogglePlay={() => setPaused((p) => !p)}
          onSeekBy={() => {}}
          onScrub={() => {}}
          onScrubEnd={() => {}}
          onOpenEpisodes={
            channels.length
              ? () => setChannelsOpen(true)
              : undefined
          }
          volume={volume}
          onVolumeChange={setVolume}
          brightness={brightness}
          onBrightnessChange={
            brightness != null ? onBrightnessChange : undefined
          }
        />
      ) : null}

      {!visible && !overlayOpen && !loading && !error ? (
        <PlayerGestureLayer
          enabled={!isTVLayout}
          isLive
          volume={volume}
          brightness={brightness}
          currentTime={0}
          duration={0}
          onVolumeChange={setVolume}
          onBrightnessChange={
            brightness != null ? onBrightnessChange : undefined
          }
          onTap={show}
        />
      ) : null}

      {error && !loading ? (
        <Focusable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={16}
          className="absolute left-4 top-6 z-10 rounded-full bg-background/40 p-2"
          focusedClassName={`bg-primary/20 ${TV_FOCUS_BORDER_CLASSNAME}`}
        >
          <Icon as={ArrowLeft} size="xl" className="text-foreground" />
        </Focusable>
      ) : null}

      <LivePlayerChannelDrawer
        visible={channelsOpen}
        channels={channels}
        activeChannelId={channel.id}
        resolvingId={resolvingId}
        onSelect={handleSelectChannel}
        onClose={() => setChannelsOpen(false)}
      />
    </Box>
  );
};
