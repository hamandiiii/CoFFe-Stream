import AsyncStorage from '@react-native-async-storage/async-storage';

const TAG = '[LiveTV]';
// eslint-disable-next-line no-console
const log = (...args: unknown[]) => console.log(TAG, ...args);

const API = 'https://dearbulut.github.io/iptv/api/v1';
const CATALOG_CACHE_KEY = 'flick.liveTv.catalog.v2';
const FAVORITES_KEY = 'flick.liveTv.favorites';
const RECENTS_KEY = 'flick.liveTv.recents';
const HIDDEN_CHANNELS_KEY = 'flick.liveTv.hiddenChannels';
const CATALOG_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_RECENTS = 30;
let hiddenChannelWriteQueue: Promise<void> = Promise.resolve();

export interface LiveChannel {
  id: string;
  name: string;
  logo?: string;
  country: string;
  categories: string[];
  languages: string[];
  quality?: string;
  online: boolean;
  browserPlayable: boolean;
  score: number;
  streamsCount: number;
  // compatibility fields
  eventTitles: string[];
  nowPlaying?: string;
  nextUp?: string;
}

export interface LiveCatalog {
  channels: LiveChannel[];
  countries: { code: string; name: string; count: number }[];
  categories: { id: string; name: string }[];
  fetchedAt: number;
  // compatibility
  epg: { timezone: string; days: any[] };
}

export interface LiveStream {
  url: string;
  headers: Record<string, string>;
  embedUrl: string;
  expiresAt?: string;
}

const ARABIC_CODES = new Set(['ara','arb','acm','apc','ajp','arz','ary','arq','afb','aeb','acw','ayl','apd','ayh','ayn','acx','ssh','pga','shu']);

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : null;

const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const arr = (v: unknown) => Array.isArray(v) ? v : [];
const splitTokens = (v: unknown): string[] => {
  if (Array.isArray(v)) return v.map(str).map((s) => s.trim()).filter(Boolean);
  return str(v).split(';').map((s) => s.trim()).filter(Boolean);
};

const fetchJson = async <T>(url: string, timeoutMs = 30000): Promise<T> => {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    log('GET', url);
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(t);
  }
};

export const friendlyLiveTvError = (error: unknown): string => {
  const raw = (error instanceof Error ? error.message : String(error)).trim();
  const lower = raw.toLowerCase();
  if (!raw) return 'تعذر تحميل القنوات. حاول مرة أخرى.';
  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('aborted')) {
    return 'الاتصال استغرق وقتًا طويلًا. حاول مرة أخرى.';
  }
  if (lower.includes('network') || lower.includes('failed to fetch') || lower.includes('network request failed')) {
    return 'تعذر الاتصال بمصدر القنوات. تحقق من الإنترنت وحاول مرة أخرى.';
  }
  return 'تعذر تحميل القنوات حاليًا. حاول مرة أخرى.';
};

const parseRow = (row: unknown): LiveChannel | null => {
  if (!Array.isArray(row)) return null;
  const id = str(row[0]).trim();
  const name = str(row[1]).trim();
  if (!id || !name) return null;
  const country = str(row[3]).trim().toUpperCase();
  const categories = splitTokens(row[4]).map((s) => s.toLowerCase());
  const languages = splitTokens(row[5]).map((s) => s.toLowerCase());
  const quality = str(row[10]).trim() || undefined;
  const online = row[8] === 1 || row[12] === 'online';
  const browserPlayable = row[11] === 1;
  const streamsCount = Number(row[9] ?? 0) || 0;
  const score = Number(row[7] ?? 0) || 0;
  if (streamsCount <= 0) return null;
  return {
    id,
    name,
    logo: str(row[6]).trim() || undefined,
    country,
    categories,
    languages,
    quality,
    online,
    browserPlayable,
    score,
    streamsCount,
    eventTitles: [],
  };
};

const readCache = async (): Promise<LiveCatalog | null> => {
  try {
    const raw = await AsyncStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const json = JSON.parse(raw) as LiveCatalog;
    if (!json?.fetchedAt || Date.now() - json.fetchedAt > CATALOG_TTL_MS) return null;
    if (!Array.isArray(json.channels) || !json.channels.length) return null;
    return json;
  } catch {
    return null;
  }
};

const writeCache = async (catalog: LiveCatalog) => {
  try { await AsyncStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(catalog)); } catch {}
};

const getCatalog = async ({ refresh = false }: { refresh?: boolean } = {}): Promise<LiveCatalog> => {
  if (!refresh) {
    const cached = await readCache();
    if (cached) {
      log('catalog cache hit', cached.channels.length);
      return cached;
    }
  }
  const [index, countriesList] = await Promise.all([
    fetchJson<any>(`${API}/search.json`, 45000),
    fetchJson<any[]>(`${API}/countries.json`, 20000).catch(() => []),
  ]);
  const rows: unknown[] = Array.isArray(index?.channels) ? index.channels : [];
  const channels = rows.map(parseRow).filter((c): c is LiveChannel => c != null);
  const countryNameByCode = new Map<string, string>();
  for (const c of (Array.isArray(countriesList) ? countriesList : []) as any[]) {
    const code = str((c as any)?.code || (c as any)?.id).toUpperCase();
    const name = str((c as any)?.name || (c as any)?.title);
    if (code && name) countryNameByCode.set(code, name);
  }
  const counts = new Map<string, number>();
  for (const ch of channels) counts.set(ch.country, (counts.get(ch.country) ?? 0) + 1);
  const countries = [...counts.entries()]
    .map(([code, count]) => ({ code, name: countryNameByCode.get(code) || code, count }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const catalog: LiveCatalog = {
    channels,
    countries,
    categories: [],
    fetchedAt: Date.now(),
    epg: { timezone: '', days: [] },
  };
  void writeCache(catalog);
  log('catalog loaded', channels.length);
  return catalog;
};

const getStream = async (channelId: string): Promise<LiveStream> => {
  const detail = await fetchJson<any>(`${API}/channels/${encodeURIComponent(channelId)}.json`, 20000);
  const streams = Array.isArray(detail?.streams) ? detail.streams : [];
  const ranked = [...streams].sort((a, b) => {
    const sa = (a?.browser_playable ? 20 : 0) + ((a?.health?.status === 'online') ? 10 : 0) + (Number(a?.rank) || 0);
    const sb = (b?.browser_playable ? 20 : 0) + ((b?.health?.status === 'online') ? 10 : 0) + (Number(b?.rank) || 0);
    return sb - sa;
  });
  const best = ranked[0];
  const url = str(best?.url).trim();
  if (!url) throw new Error('لا يوجد بث متاح لهذه القناة حاليًا.');
  const headers: Record<string, string> = {};
  const ref = str(best?.referrer).trim();
  const ua = str(best?.user_agent).trim();
  if (ref) headers.Referer = ref;
  if (ua) headers['User-Agent'] = ua;
  return { url, headers, embedUrl: str(detail?.website).trim() || url };
};

const getFavorites = async (): Promise<string[]> => {
  try { const raw = await AsyncStorage.getItem(FAVORITES_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
};
const toggleFavorite = async (id: string): Promise<string[]> => {
  const list = await getFavorites();
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  return next;
};
const getRecents = async (): Promise<string[]> => {
  try { const raw = await AsyncStorage.getItem(RECENTS_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
};
const pushRecent = async (id: string): Promise<string[]> => {
  const list = await getRecents();
  const next = [id, ...list.filter((x) => x !== id)].slice(0, MAX_RECENTS);
  await AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(next));
  return next;
};
const getHiddenChannelIds = async (): Promise<string[]> => {
  try { const raw = await AsyncStorage.getItem(HIDDEN_CHANNELS_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
};
const setChannelVisibility = async (id: string, visible: boolean): Promise<string[]> => {
  let next: string[] = [];
  const op = hiddenChannelWriteQueue.then(async () => {
    const list = await getHiddenChannelIds();
    next = visible ? list.filter((x) => x !== id) : (list.includes(id) ? list : [...list, id]);
    await AsyncStorage.setItem(HIDDEN_CHANNELS_KEY, JSON.stringify(next));
  });
  hiddenChannelWriteQueue = op.catch(() => {});
  await op;
  return next;
};

export const isArabicChannel = (ch: LiveChannel) => ch.languages.some((l) => ARABIC_CODES.has(l) || l === 'ara');
export const isEnglishMovieChannel = (ch: LiveChannel) => ch.languages.includes('eng') && ch.categories.includes('movies');
export const countryLabel = (code: string) => {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code; } catch { return code; }
};

export const DaddyLiveService = {
  getCatalog,
  getStream,
  getFavorites,
  toggleFavorite,
  getRecents,
  pushRecent,
  getHiddenChannelIds,
  setChannelVisibility,
};

// compatibility exports
export const formatEventTime = () => '';
