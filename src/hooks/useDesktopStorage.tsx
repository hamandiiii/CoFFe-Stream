import { useCallback, useEffect, useRef, useState } from 'react';

import type {
  DesktopCompatCleanupResult,
  DesktopStorageInfo,
  DesktopStorageSpace,
} from '@/src/types/desktop';

/**
 * True only inside the Windows desktop shell (Electron). Native builds and a
 * plain browser both return false, so desktop-only UI stays hidden.
 */
export const isDesktopApp = (): boolean =>
  typeof window !== 'undefined' && window.coffeDesktop?.isDesktop === true;

export interface UseDesktopStorage {
  /** False on iOS/Android/browser — hide the settings entry entirely. */
  isDesktop: boolean;
  info: DesktopStorageInfo | null;
  busy: boolean;
  error: string | null;
  /** Opens the native folder picker. */
  choose(): Promise<void>;
  /** Applies a typed-in path. */
  applyPath(dir: string): Promise<boolean>;
  /** Restores the platform default (Downloads\CoFFe House). */
  reset(): Promise<void>;
  /** Opens the folder in Explorer. */
  openFolder(): Promise<void>;
  /** Re-reads the current value from the shell. */
  refresh(): Promise<void>;
  /** Free space + downloads/compat usage for the storage screen. */
  space: DesktopStorageSpace | null;
  refreshSpace(): Promise<void>;
  /** Cleans stale files under `<storage>/compat` only. */
  cleanupCompat(
    scope?: 'transcode' | 'relay' | 'all',
    dryRun?: boolean,
  ): Promise<DesktopCompatCleanupResult | null>;
  /** Closing the window hides the app to the notification area. */
  closeToTray: boolean;
  /** Persists the close-to-tray preference in the shell. */
  setCloseToTray(value: boolean): Promise<void>;
}

/**
 * Desktop storage/download folder, backed by the Electron bridge.
 *
 * The shell persists the choice in `userData/desktop-settings.json` and routes
 * every download into that folder, so this hook is a thin view over it.
 */
export const useDesktopStorage = (): UseDesktopStorage => {
  const isDesktop = isDesktopApp();
  const [info, setInfo] = useState<DesktopStorageInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [space, setSpace] = useState<DesktopStorageSpace | null>(null);
  const [closeToTray, setCloseToTrayState] = useState(true);
  const lastSpaceRefreshRef = useRef(0);

  const refresh = useCallback(async () => {
    const bridge = typeof window !== 'undefined' ? window.coffeDesktop : undefined;
    if (!bridge) return;
    try {
      setInfo(await bridge.getStorage());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const refreshSpace = useCallback(async () => {
    const bridge = typeof window !== 'undefined' ? window.coffeDesktop : undefined;
    if (!bridge?.getStorageSpace) return;
    lastSpaceRefreshRef.current = Date.now();
    try {
      setSpace(await bridge.getStorageSpace());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    const bridge = typeof window !== 'undefined' ? window.coffeDesktop : undefined;
    if (!bridge) return;
    void refresh();
    void refreshSpace();
    const offStorage = bridge.onStorageChanged((next) => {
      setInfo(next);
      setError(null);
      void refreshSpace();
    });
    const offSpace = bridge.onStorageSpaceChanged?.((next) => {
      setSpace(next);
      setError(null);
      lastSpaceRefreshRef.current = Date.now();
    });
    const offProgress = bridge.onDownloadProgress?.((progress) => {
      if (
        (progress.status === 'completed' ||
          progress.status === 'failed' ||
          progress.status === 'cancelled') &&
        Date.now() - lastSpaceRefreshRef.current > 1000
      ) {
        void refreshSpace();
      }
    });
    return () => {
      offStorage();
      offSpace?.();
      offProgress?.();
    };
  }, [refresh, refreshSpace]);

  useEffect(() => {
    const bridge = typeof window !== 'undefined' ? window.coffeDesktop : undefined;
    if (!bridge?.getPreferences) return;
    let active = true;
    void bridge
      .getPreferences()
      .then((prefs) => {
        if (active) setCloseToTrayState(prefs.closeToTray !== false);
      })
      .catch(() => {
        /* keep the default */
      });
    const off = bridge.onPreferencesChanged?.((prefs) => {
      setCloseToTrayState(prefs.closeToTray !== false);
    });
    return () => {
      active = false;
      off?.();
    };
  }, []);

  const choose = useCallback(async () => {
    const bridge = typeof window !== 'undefined' ? window.coffeDesktop : undefined;
    if (!bridge) return;
    setBusy(true);
    setError(null);
    try {
      const result = await bridge.chooseStorage();
      if (!result.canceled) {
        setInfo({ dir: result.dir, defaultDir: result.defaultDir });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const applyPath = useCallback(async (dir: string) => {
    const bridge = typeof window !== 'undefined' ? window.coffeDesktop : undefined;
    if (!bridge || !dir.trim()) return false;
    setBusy(true);
    setError(null);
    try {
      const result = await bridge.setStorage(dir.trim());
      setInfo({ dir: result.dir, defaultDir: result.defaultDir });
      // The shell falls back to the previous folder when a path is invalid.
      return result.dir.toLowerCase() === dir.trim().toLowerCase();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const reset = useCallback(async () => {
    const bridge = typeof window !== 'undefined' ? window.coffeDesktop : undefined;
    if (!bridge) return;
    setBusy(true);
    setError(null);
    try {
      const result = await bridge.resetStorage();
      setInfo({ dir: result.dir, defaultDir: result.defaultDir });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const openFolder = useCallback(async () => {
    const bridge = typeof window !== 'undefined' ? window.coffeDesktop : undefined;
    if (!bridge) return;
    try {
      const result = await bridge.openStorage();
      if (!result.ok) {
        setError(result.error || 'Could not open the folder.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const cleanupCompat = useCallback(
    async (scope: 'transcode' | 'relay' | 'all' = 'all', dryRun = false) => {
      const bridge = typeof window !== 'undefined' ? window.coffeDesktop : undefined;
      if (!bridge?.compatCleanup) return null;
      setBusy(true);
      setError(null);
      try {
        const result = await bridge.compatCleanup({ scope, dryRun });
        if (!result.ok && result.errors.length) {
          setError(result.errors[0]);
        }
        await refreshSpace();
        return result;
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        return null;
      } finally {
        setBusy(false);
      }
    },
    [refreshSpace],
  );

  const setCloseToTray = useCallback(async (value: boolean) => {
    const bridge = typeof window !== 'undefined' ? window.coffeDesktop : undefined;
    if (!bridge?.setPreferences) return;
    // Optimistic: the switch should not lag behind the tap.
    setCloseToTrayState(value);
    try {
      const prefs = await bridge.setPreferences({ closeToTray: value });
      setCloseToTrayState(prefs.closeToTray !== false);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setCloseToTrayState(!value);
    }
  }, []);

  return {
    isDesktop,
    info,
    busy,
    error,
    choose,
    applyPath,
    reset,
    openFolder,
    refresh,
    space,
    refreshSpace,
    cleanupCompat,
    closeToTray,
    setCloseToTray,
  };
};
