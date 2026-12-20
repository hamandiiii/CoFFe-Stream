import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bug,
  ChevronRight,
  Captions,
  CheckCircle2,
  Gauge,
  Info,
  Globe,
  Wifi,
  Heart,
  Image as ImageIcon,
  MonitorPlay,
  Ratio,
  Palette,
  Server as ServerIcon,
  HardDrive,
  Play,
  Star,
  Sparkles,
  Minimize2,
  LayoutDashboard,
} from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Box } from '@/components/ui/box';
import { VStack } from '@/components/ui/vstack';
import { HStack } from '@/components/ui/hstack';
import { Heading } from '@/components/ui/heading';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ScrollView } from '@/components/ui/scroll-view';
import { Focusable } from '@/src/components/Focusable';
import { useServers } from '@/src/hooks/useServers';
import { useSubtitleSettings } from '@/src/hooks/useSubtitleSettings';
import {
  getQualityLabel,
  useVideoQuality,
} from '@/src/hooks/useVideoQuality';
import {
  getAspectLabel,
  useVideoAspect,
} from '@/src/hooks/useVideoAspect';
import { getLanguageLabel } from '@/src/constants/languages';
import { getRegionName, useCatalogRegion } from '@/src/hooks/useCatalogRegion';
import { useDnsSettings } from '@/src/hooks/useDnsSettings';
import { useTheme } from '@/src/hooks/useTheme';
import { isDesktopApp, useDesktopStorage } from '@/src/hooks/useDesktopStorage';
import { useFinishedMovies } from '@/src/hooks/useFinishedMovies';
import { usePlayerDebugSettings } from '@/src/hooks/usePlayerDebugSettings';
import { usePlaybackSettings } from '@/src/hooks/usePlaybackSettings';
import {
  getWelcomeLabel,
  useWelcomeSettings,
} from '@/src/hooks/useWelcomeSettings';
import { formatMemoryGb } from '@/src/utils/deviceRecommendations';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';
import type { RootStackParamList } from '@/src/navigation/types';
import { useAppPreferences, type DefaultTab } from '@/src/hooks/useAppPreferences';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const TAB_LABELS: Record<DefaultTab, string> = {
  Home: 'Home',
  New: 'New & Hot',
  LiveTV: 'Live TV',
};

const nextTab = (tab: DefaultTab): DefaultTab => {
  if (tab === 'Home') return 'New';
  if (tab === 'New') return 'LiveTV';
  return 'Home';
};

export const SettingsScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const { activeServer } = useServers();
  const { entries: finishedMovies } = useFinishedMovies();
  const { scraperDebugEnabled, setScraperDebugEnabled } =
    usePlayerDebugSettings();
  const { forwardBufferSeconds, effectiveForwardBufferSeconds, deviceTotalMemory } =
    usePlaybackSettings();
  const { settings: subtitleSettings } = useSubtitleSettings();
  const { preference: videoQuality } = useVideoQuality();
  const { aspect: videoAspect } = useVideoAspect();
  const subtitleLangLabel = getLanguageLabel(subtitleSettings.defaultLanguage);
  const videoQualityLabel = getQualityLabel(videoQuality);
  const videoAspectLabel = getAspectLabel(videoAspect);
  const { region } = useCatalogRegion();
  const regionName = getRegionName(region);
  const { preset: dnsPreset } = useDnsSettings();
  const dnsLabel = dnsPreset === 'system' ? 'System default' : dnsPreset;
  const { mode: themeMode, palette: themePalette } = useTheme();
  const themeLabel = `${themeMode} – ${themePalette}`;
  const desktop = isDesktopApp();
  const { info: desktopStorage } = useDesktopStorage();
  const { mode: welcomeMode } = useWelcomeSettings();
  const {
    autoplayNextEpisode,
    setAutoplayNextEpisode,
    showRatings,
    setShowRatings,
    reduceMotion,
    setReduceMotion,
    compactMode,
    setCompactMode,
    defaultTab,
    setDefaultTab,
  } = useAppPreferences();

  return (
    <Box className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <Heading size="2xl" bold className="mb-6 mt-4 px-4 text-foreground">
        Settings
      </Heading>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <VStack space="sm" className="px-4">
          <MenuRow
            icon={ServerIcon}
            label="Playback server"
            value={activeServer.name}
            onPress={() => navigation.navigate('ServerSettings')}
          />
          <MenuRow
            icon={Globe}
            label="Catalog region"
            value={regionName}
            onPress={() => navigation.navigate('RegionSettings')}
          />
          <MenuRow
            icon={Wifi}
            label="Speed server / DNS"
            value={dnsLabel}
            onPress={() => navigation.navigate('DnsSettings')}
          />
          <MenuRow
            icon={Palette}
            label="Theme"
            value={themeLabel}
            onPress={() => navigation.navigate('ThemeSettings')}
          />
          {desktop ? (
            <MenuRow
              icon={HardDrive}
              label="Storage location"
              value={desktopStorage?.dir ?? 'Choose a download folder'}
              onPress={() => navigation.navigate('StorageSettings')}
            />
          ) : null}
          <MenuRow
            icon={ImageIcon}
            label="App intro"
            value={getWelcomeLabel(welcomeMode)}
            onPress={() => navigation.navigate('WelcomeSettings')}
          />
          <MenuRow
            icon={MonitorPlay}
            label="Video quality"
            value={`Preferred: ${videoQualityLabel}`}
            onPress={() => navigation.navigate('VideoQualitySettings')}
          />
          <MenuRow
            icon={Ratio}
            label="Video aspect"
            value={videoAspectLabel}
            onPress={() => navigation.navigate('VideoAspectSettings')}
          />
          <MenuRow
            icon={Captions}
            label="Subtitles"
            value={`Default: ${subtitleLangLabel}`}
            onPress={() => navigation.navigate('SubtitleSettings')}
          />
          <MenuRow
            icon={Gauge}
            label="Buffering"
            value={`${effectiveForwardBufferSeconds}s${forwardBufferSeconds == null ? ' • Auto' : ''} • ${formatMemoryGb(deviceTotalMemory)} RAM`}
            onPress={() => navigation.navigate('PlaybackPerformance')}
          />
          <MenuRow
            icon={CheckCircle2}
            label="Finished movies"
            value={`${finishedMovies.length} completed`}
            onPress={() => navigation.navigate('FinishedMovies')}
          />
          <MenuRow
            icon={Info}
            label="Disclaimer"
            value="About content sources & third-party servers"
            onPress={() => navigation.navigate('Disclaimer')}
          />
          <MenuRow
            icon={Heart}
            label="Credits"
            value="Attributions for TMDB, Wyzie & more"
            onPress={() => navigation.navigate('Credits')}
          />

          <GlassSection title="Personalization" subtitle="Liquid glass quick settings">
            <GlassSwitchRow
              icon={Play}
              label="Autoplay next episode"
              hint="Automatically play the next episode when one finishes"
              value={autoplayNextEpisode}
              onToggle={setAutoplayNextEpisode}
            />
            <GlassSwitchRow
              icon={Star}
              label="Show ratings"
              hint="Display movie and show ratings on cards"
              value={showRatings}
              onToggle={setShowRatings}
            />
            <GlassSwitchRow
              icon={Sparkles}
              label="Reduce motion"
              hint="Use calmer transitions and less animation"
              value={reduceMotion}
              onToggle={setReduceMotion}
            />
            <GlassSwitchRow
              icon={Minimize2}
              label="Compact mode"
              hint="Tighter spacing for a denser layout"
              value={compactMode}
              onToggle={setCompactMode}
            />
            <GlassValueRow
              icon={LayoutDashboard}
              label="Default tab"
              hint="Choose where the app opens"
              value={TAB_LABELS[defaultTab]}
              onPress={() => setDefaultTab(nextTab(defaultTab))}
            />
          </GlassSection>

          <SwitchRow
            icon={Bug}
            label="Debug video player"
            hint="Show the stream-finder webpage, never time out, and play video directly in it instead of handing off to the built-in player, 3rd party players may have ads"
            value={scraperDebugEnabled}
            onToggle={setScraperDebugEnabled}
          />
        </VStack>
      </ScrollView>
    </Box>
  );
};

const MenuRow = ({
  icon,
  label,
  value,
  onPress,
}: {
  icon: typeof ServerIcon;
  label: string;
  value?: string;
  onPress: () => void;
}) => (
  <Focusable
    onPress={onPress}
    className="rounded-lg"
    focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
  >
    <HStack className="items-center rounded-lg bg-card px-4 py-4">
      <Icon as={icon} className="text-foreground" />
      <VStack className="ml-3 flex-1">
        <Text className="text-foreground">{label}</Text>
        {value ? (
          <Text size="xs" className="text-muted-foreground">
            {value}
          </Text>
        ) : null}
      </VStack>
      <Icon as={ChevronRight} className="text-muted-foreground" />
    </HStack>
  </Focusable>
);

const SwitchRow = ({
  icon,
  label,
  hint,
  value,
  onToggle,
}: {
  icon: typeof ServerIcon;
  label: string;
  hint?: string;
  value: boolean;
  onToggle: (next: boolean) => void;
}) => (
  <Focusable
    onPress={() => onToggle(!value)}
    className="rounded-lg"
    focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
  >
    <HStack className="items-center rounded-lg bg-card px-4 py-4">
      <Icon as={icon} className="text-foreground" />
      <VStack className="ml-3 flex-1">
        <Text className="text-foreground">{label}</Text>
        {hint ? (
          <Text size="xs" className="text-muted-foreground">
            {hint}
          </Text>
        ) : null}
      </VStack>
      <Box
        className={`h-7 w-12 justify-center rounded-full p-0.5 ${
          value ? 'bg-primary' : 'bg-background'
        }`}
      >
        <Box
          className={`h-6 w-6 rounded-full bg-foreground ${
            value ? 'ml-5' : 'ml-0'
          }`}
        />
      </Box>
    </HStack>
  </Focusable>
);

const GlassSection = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) => (
  <Box className="overflow-hidden rounded-2xl border border-outline-100/30" style={{ marginTop: 8 }}>
    <BlurView intensity={28} tint="dark" style={{ overflow: 'hidden', borderRadius: 16 }}>
      <LinearGradient
        colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.04)', 'rgba(120,180,255,0.08)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ padding: 14 }}
      >
        <VStack space="xs">
          <HStack className="items-center justify-between px-1 pb-1">
            <VStack>
              <Text className="text-foreground" style={{ fontSize: 16, fontWeight: '800' }}>{title}</Text>
              {subtitle ? (
                <Text size="xs" className="text-muted-foreground">{subtitle}</Text>
              ) : null}
            </VStack>
            <Box style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
              <Text size="xs" style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '700' }}>GLASS</Text>
            </Box>
          </HStack>
          <VStack space="sm">{children}</VStack>
        </VStack>
      </LinearGradient>
    </BlurView>
  </Box>
);

const GlassSwitchRow = ({
  icon,
  label,
  hint,
  value,
  onToggle,
}: {
  icon: typeof ServerIcon;
  label: string;
  hint?: string;
  value: boolean;
  onToggle: (next: boolean) => void;
}) => (
  <Focusable onPress={() => onToggle(!value)} className="rounded-xl" focusedClassName={TV_FOCUS_BORDER_CLASSNAME}>
    <HStack
      className="items-center rounded-xl px-4 py-4"
      style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' }}
    >
      <Box style={{ width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.10)' }}>
        <Icon as={icon} className="text-foreground" size="sm" />
      </Box>
      <VStack className="ml-3 flex-1">
        <Text className="text-foreground" style={{ fontWeight: '600' }}>{label}</Text>
        {hint ? <Text size="xs" className="text-muted-foreground">{hint}</Text> : null}
      </VStack>
      <Box
        style={{
          height: 30,
          width: 52,
          borderRadius: 999,
          padding: 3,
          backgroundColor: value ? 'rgba(215,38,61,0.85)' : 'rgba(255,255,255,0.14)',
          borderWidth: 1,
          borderColor: value ? 'rgba(255,120,140,0.45)' : 'rgba(255,255,255,0.16)',
        }}
      >
        <Box
          style={{
            height: 22,
            width: 22,
            borderRadius: 999,
            backgroundColor: '#fff',
            marginLeft: value ? 22 : 0,
            shadowColor: '#000',
            shadowOpacity: 0.25,
            shadowRadius: 4,
            shadowOffset: { width: 0, height: 2 },
          }}
        />
      </Box>
    </HStack>
  </Focusable>
);

const GlassValueRow = ({
  icon,
  label,
  hint,
  value,
  onPress,
}: {
  icon: typeof ServerIcon;
  label: string;
  hint?: string;
  value: string;
  onPress: () => void;
}) => (
  <Focusable onPress={onPress} className="rounded-xl" focusedClassName={TV_FOCUS_BORDER_CLASSNAME}>
    <HStack
      className="items-center rounded-xl px-4 py-4"
      style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' }}
    >
      <Box style={{ width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.10)' }}>
        <Icon as={icon} className="text-foreground" size="sm" />
      </Box>
      <VStack className="ml-3 flex-1">
        <Text className="text-foreground" style={{ fontWeight: '600' }}>{label}</Text>
        {hint ? <Text size="xs" className="text-muted-foreground">{hint}</Text> : null}
      </VStack>
      <HStack className="items-center" space="xs">
        <Text className="text-foreground" style={{ fontWeight: '700' }}>{value}</Text>
        <Icon as={ChevronRight} className="text-muted-foreground" />
      </HStack>
    </HStack>
  </Focusable>
);
