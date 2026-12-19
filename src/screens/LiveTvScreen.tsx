import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Eye, EyeOff, Globe, Search as SearchIcon, Star, Tv, X } from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { Spinner } from '@/components/ui/spinner';
import { Input, InputField, InputSlot, InputIcon } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { EmptyState } from '@/src/components/EmptyState';
import { ErrorState } from '@/src/components/ErrorState';
import { Focusable } from '@/src/components/Focusable';
import { SkeletonBox, SkeletonLine, SkeletonPill } from '@/src/components/Skeleton';
import { useDeviceKind } from '@/src/hooks/useDeviceKind';
import { usePalette } from '@/src/hooks/usePalette';
import { getHorizontalPadding } from '@/src/utils/responsive';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';
import {
  DaddyLiveService,
  countryLabel,
  friendlyLiveTvError,
  isArabicChannel,
  isEnglishMovieChannel,
  type LiveChannel,
} from '@/src/services/DaddyLiveService';
import type { RootStackParamList } from '@/src/navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Section = 'arabic' | 'english_movies';
type Scope = 'all' | 'favorites' | 'recent' | 'hidden';

const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <Focusable
    onPress={onPress}
    className={`rounded-full px-4 py-2 ${active ? 'border border-primary/40 bg-primary/20' : 'border border-border bg-card'}`}
    focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
  >
    <Text size="sm" className={active ? 'font-semibold text-foreground' : 'text-foreground'}>{label}</Text>
  </Focusable>
);

export const LiveTvScreen = () => {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const deviceKind = useDeviceKind();
  const { colors } = usePalette();
  const padding = getHorizontalPadding(deviceKind);

  const [section, setSection] = useState<Section>('arabic');
  const [scope, setScope] = useState<Scope>('all');
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState<string | null>(null);
  const [channels, setChannels] = useState<LiveChannel[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const [recents, setRecents] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const load = useCallback(async (refresh = false) => {
    try {
      setError(null);
      const [catalog, favIds, recentIds, hiddenChannelIds] = await Promise.all([
        DaddyLiveService.getCatalog({ refresh }),
        DaddyLiveService.getFavorites(),
        DaddyLiveService.getRecents(),
        DaddyLiveService.getHiddenChannelIds(),
      ]);
      setChannels(catalog.channels);
      setFavorites(new Set(favIds));
      setRecents(recentIds);
      setHiddenIds(new Set(hiddenChannelIds));
    } catch (e) {
      setError(friendlyLiveTvError(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(false); }, [load]));
  useEffect(() => { setCountry(null); }, [section]);

  const sectionChannels = useMemo(() => {
    const base = channels.filter((c) => (section === 'arabic' ? isArabicChannel(c) : isEnglishMovieChannel(c)));
    return base.sort((a, b) => Number(b.online) - Number(a.online) || (b.score - a.score) || a.name.localeCompare(b.name));
  }, [channels, section]);

  const countries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of sectionChannels) counts.set(c.country, (counts.get(c.country) ?? 0) + 1);
    return [...counts.entries()]
      .map(([code, count]) => ({ code, name: countryLabel(code), count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [sectionChannels]);

  const filteredChannels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sectionChannels.filter((channel) => {
      const hidden = hiddenIds.has(channel.id);
      if (scope === 'hidden' ? !hidden : hidden) return false;
      if (scope === 'favorites' && !favorites.has(channel.id)) return false;
      if (scope === 'recent' && !recents.includes(channel.id)) return false;
      if (country && channel.country !== country) return false;
      if (!q) return true;
      return `${channel.name} ${channel.country} ${channel.categories.join(' ')}`.toLowerCase().includes(q);
    });
  }, [sectionChannels, hiddenIds, scope, favorites, recents, country, query]);

  const orderedChannels = useMemo(() => {
    if (scope !== 'recent') return filteredChannels;
    const byId = new Map(filteredChannels.map((c) => [c.id, c]));
    return recents.map((id) => byId.get(id)).filter((c): c is LiveChannel => c != null);
  }, [filteredChannels, recents, scope]);

  const visibleChannels = useMemo(() => sectionChannels.filter((c) => !hiddenIds.has(c.id)), [sectionChannels, hiddenIds]);
  const hiddenCount = sectionChannels.filter((c) => hiddenIds.has(c.id)).length;

  const playChannel = useCallback(async (channel: LiveChannel) => {
    if (resolvingId || hiddenIds.has(channel.id)) return;
    setResolvingId(channel.id);
    setError(null);
    try {
      const stream = await DaddyLiveService.getStream(channel.id);
      const recentIds = await DaddyLiveService.pushRecent(channel.id);
      setRecents(recentIds);
      navigation.navigate('LivePlayer', { channel, channels: visibleChannels, stream });
    } catch (e) {
      setError(friendlyLiveTvError(e));
    } finally {
      setResolvingId(null);
    }
  }, [hiddenIds, navigation, resolvingId, visibleChannels]);

  const onToggleFavorite = useCallback(async (channelId: string) => {
    setFavorites(new Set(await DaddyLiveService.toggleFavorite(channelId)));
  }, []);
  const onToggleVisibility = useCallback(async (channelId: string, visible: boolean) => {
    try { setHiddenIds(new Set(await DaddyLiveService.setChannelVisibility(channelId, visible))); }
    catch (e) { setError(friendlyLiveTvError(e)); }
  }, []);

  const resetFilters = () => { setQuery(''); setCountry(null); setScope('all'); };
  const hasActiveFilters = query.trim().length > 0 || country != null || scope !== 'all';

  const numColumns = deviceKind === 'desktop' ? 2 : 1;

  const renderChannel = useCallback(({ item }: { item: LiveChannel }) => {
    const resolving = item.id === resolvingId;
    const starred = favorites.has(item.id);
    const hidden = hiddenIds.has(item.id);
    return (
      <Box style={{ flex: 1, paddingHorizontal: numColumns > 1 ? 6 : 0 }}>
        <Focusable
          onPress={hidden ? undefined : () => void playChannel(item)}
          className="mb-3 rounded-xl border border-border bg-card px-4 py-3"
          focusedClassName={`bg-primary/10 ${TV_FOCUS_BORDER_CLASSNAME}`}
        >
          <HStack className="items-center justify-between" style={{ minWidth: 0 }}>
            <HStack className="mr-3 items-center" space="md" style={{ flex: 1, minWidth: 0 }}>
              <Box style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.hairlineStrong, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Text size="xs" bold className="text-foreground">{item.country || 'TV'}</Text>
              </Box>
              <VStack style={{ flex: 1, minWidth: 0 }}>
                <HStack className="items-center" space="sm" style={{ minWidth: 0 }}>
                  <Text size="md" bold className="text-foreground" numberOfLines={1} style={{ flexShrink: 1 }}>{item.name}</Text>
                  {item.online ? <Box style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: colors.brandSoft, borderWidth: 1, borderColor: colors.hairlineStrong, flexShrink: 0 }}><Text size="xs" className="text-primary">LIVE</Text></Box> : null}
                </HStack>
                <Text size="sm" className="text-muted-foreground" numberOfLines={1}>
                  {countryLabel(item.country)}{item.quality ? ` • ${item.quality}` : ''}{item.categories.length ? ` • ${item.categories.slice(0,2).join(', ')}` : ''}
                </Text>
              </VStack>
            </HStack>
            <HStack space="sm" className="items-center" style={{ flexShrink: 0 }}>
              {resolving ? <Spinner size="small" color={colors.brand} /> : null}
              <Focusable onPress={() => void onToggleVisibility(item.id, hidden)} accessibilityRole="button" accessibilityLabel={hidden ? `Show ${item.name}` : `Hide ${item.name}`} className="rounded-full p-2" focusedClassName={`bg-primary/20 ${TV_FOCUS_BORDER_CLASSNAME}`}>
                <Icon as={hidden ? Eye : EyeOff} size="md" className={hidden ? 'text-primary' : 'text-muted-foreground'} />
              </Focusable>
              <Focusable onPress={() => void onToggleFavorite(item.id)} accessibilityRole="button" accessibilityLabel={starred ? `Remove ${item.name} from favorites` : `Add ${item.name} to favorites`} className="rounded-full p-2" focusedClassName={`bg-primary/20 ${TV_FOCUS_BORDER_CLASSNAME}`}>
                <Icon as={Star} size="md" className={starred ? 'text-primary' : 'text-muted-foreground'} />
              </Focusable>
            </HStack>
          </HStack>
        </Focusable>
      </Box>
    );
  }, [colors, favorites, hiddenIds, numColumns, onToggleFavorite, onToggleVisibility, playChannel, resolvingId]);

  if (loading) {
    return (
      <Box className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
        <Box style={{ paddingHorizontal: padding }} className="pb-3 pt-2">
          <SkeletonLine width={132} height={28} />
          <HStack space="sm" className="mt-4"><SkeletonPill width={110} height={36} /><SkeletonPill width={140} height={36} /></HStack>
          <SkeletonBox width="100%" height={44} radius={10} style={{ marginTop: 12 }} />
        </Box>
        <VStack space="sm" style={{ paddingHorizontal: padding }}>{Array.from({ length: 8 }).map((_, i) => <SkeletonBox key={i} width="100%" height={72} radius={14} />)}</VStack>
      </Box>
    );
  }

  if (error && !channels.length) {
    return (
      <Box className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
        <ErrorState title="تعذر تحميل Live TV" description={error} onRetry={() => { setLoading(true); void load(true); }} retrying={loading} />
      </Box>
    );
  }

  return (
    <Box className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <Box style={{ paddingHorizontal: padding }} className="pb-3 pt-2">
        <Heading size="xl" bold className="text-foreground">Live TV</Heading>
        <Text size="sm" className="mt-1 text-muted-foreground">قنوات عربية + أفلام إنجليزية — مرتبة حسب الدولة</Text>

        <HStack space="sm" className="mt-4">
          <Chip label="عربي" active={section === 'arabic'} onPress={() => setSection('arabic')} />
          <Chip label="English Movies" active={section === 'english_movies'} onPress={() => setSection('english_movies')} />
        </HStack>

        <Box className="mt-4">
          <Text size="xs" className="mb-2 text-muted-foreground">بحث القنوات / Search channels</Text>
          <Input>
            <InputSlot className="pl-3"><InputIcon as={SearchIcon} className="text-muted-foreground" /></InputSlot>
            <InputField placeholder={section === 'arabic' ? 'ابحث عن قناة عربية...' : 'Search English movie channels...'} value={query} onChangeText={setQuery} />
            {query.length > 0 ? <InputSlot className="pr-3" onPress={() => setQuery('')}><InputIcon as={X} className="text-muted-foreground" /></InputSlot> : null}
          </Input>
        </Box>

        <Box className="mt-3">
          <Text size="xs" className="mb-2 text-muted-foreground">عرض</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, flexDirection: 'row' }}>
            <Chip label="All" active={scope === 'all'} onPress={() => setScope('all')} />
            <Chip label="Favorites" active={scope === 'favorites'} onPress={() => setScope('favorites')} />
            <Chip label="Recent" active={scope === 'recent'} onPress={() => setScope('recent')} />
            <Chip label={`Hidden${hiddenCount ? ` (${hiddenCount})` : ''}`} active={scope === 'hidden'} onPress={() => setScope('hidden')} />
          </ScrollView>
        </Box>
      </Box>

      <Box className="mb-3">
        <HStack className="items-center justify-between mb-2" style={{ paddingHorizontal: padding }}>
          <HStack space="xs" className="items-center"><Icon as={Globe} size="xs" className="text-muted-foreground" /><Text size="xs" className="text-muted-foreground">الدولة / Country</Text></HStack>
          {country ? <Focusable onPress={() => setCountry(null)} className="rounded-full px-2 py-1" focusedClassName={TV_FOCUS_BORDER_CLASSNAME}><Text size="xs" className="text-primary">Clear</Text></Focusable> : null}
        </HStack>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: padding, gap: 8, flexDirection: 'row' }}>
          <Chip label="All countries" active={country == null} onPress={() => setCountry(null)} />
          {countries.map((c) => (
            <Chip key={c.code} label={`${c.name} (${c.count})`} active={country === c.code} onPress={() => setCountry(c.code)} />
          ))}
        </ScrollView>
      </Box>

      <HStack className="items-center justify-between pb-2" style={{ paddingHorizontal: padding }}>
        <Text size="xs" className="text-muted-foreground">{orderedChannels.length} {orderedChannels.length === 1 ? 'channel' : 'channels'}</Text>
        {hasActiveFilters ? <Focusable onPress={resetFilters} className="rounded-full px-2 py-1" focusedClassName={TV_FOCUS_BORDER_CLASSNAME}><Text size="xs" className="text-primary">Reset filters</Text></Focusable> : null}
      </HStack>

      {error ? <Text size="sm" className="px-4 pb-2 text-muted-foreground">{error}</Text> : null}

      <FlatList
        key={`live-cols-${numColumns}`}
        data={orderedChannels}
        keyExtractor={(item) => item.id}
        renderItem={renderChannel}
        numColumns={numColumns}
        columnWrapperStyle={numColumns > 1 ? { paddingHorizontal: 0 } : undefined}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: padding, paddingBottom: insets.bottom + 24 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(true); }} tintColor={colors.brand} />}
        ListEmptyComponent={
          <EmptyState
            icon={Tv}
            title={hasActiveFilters ? 'لا توجد قنوات مطابقة' : 'لا توجد قنوات متاحة'}
            description={hasActiveFilters ? 'جرّب تغيير الدولة أو البحث أو الفلاتر.' : 'تحقق من الاتصال ثم أعد المحاولة.'}
            actionLabel={hasActiveFilters ? 'Reset filters' : 'Try again'}
            onAction={hasActiveFilters ? resetFilters : () => { setRefreshing(true); void load(true); }}
            actionDisabled={refreshing}
            compact
          />
        }
      />
    </Box>
  );
};
