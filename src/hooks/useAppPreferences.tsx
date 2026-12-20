import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type DefaultTab = 'Home' | 'New' | 'LiveTV';

export type AppPreferences = {
  autoplayNextEpisode: boolean;
  showRatings: boolean;
  reduceMotion: boolean;
  compactMode: boolean;
  defaultTab: DefaultTab;
};

const STORAGE_KEY = 'flick.appPreferences.v1';

const DEFAULTS: AppPreferences = {
  autoplayNextEpisode: true,
  showRatings: true,
  reduceMotion: false,
  compactMode: false,
  defaultTab: 'Home',
};

type Ctx = AppPreferences & {
  setAutoplayNextEpisode: (v: boolean) => void;
  setShowRatings: (v: boolean) => void;
  setReduceMotion: (v: boolean) => void;
  setCompactMode: (v: boolean) => void;
  setDefaultTab: (v: DefaultTab) => void;
};

const AppPreferencesContext = createContext<Ctx>({
  ...DEFAULTS,
  setAutoplayNextEpisode: () => {},
  setShowRatings: () => {},
  setReduceMotion: () => {},
  setCompactMode: () => {},
  setDefaultTab: () => {},
});

export const AppPreferencesProvider = ({ children }: { children: ReactNode }) => {
  const [prefs, setPrefs] = useState<AppPreferences>(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<AppPreferences>;
        setPrefs((prev) => ({ ...prev, ...parsed }));
      })
      .catch(() => {});
  }, []);

  const update = useCallback((patch: Partial<AppPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      ...prefs,
      setAutoplayNextEpisode: (v) => update({ autoplayNextEpisode: v }),
      setShowRatings: (v) => update({ showRatings: v }),
      setReduceMotion: (v) => update({ reduceMotion: v }),
      setCompactMode: (v) => update({ compactMode: v }),
      setDefaultTab: (v) => update({ defaultTab: v }),
    }),
    [prefs, update],
  );

  return <AppPreferencesContext.Provider value={value}>{children}</AppPreferencesContext.Provider>;
};

export const useAppPreferences = () => useContext(AppPreferencesContext);
