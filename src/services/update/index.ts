import { AppState, Platform, type AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchLatestRelease, type ReleaseInfo } from './github';
import { getUpdateStorage, setUpdateStorage } from './storage';
import { compareVersions } from './version';
import { getInstalledAppVersion } from '@/src/utils/appVersion';

export type UpdateCandidate = ReleaseInfo & { version: string };

export const getUpdateCandidate = async (): Promise<UpdateCandidate | null> => {
  const release = await fetchLatestRelease();
  if (!release) return null;

  const storage = await getUpdateStorage();
  const version = release.tag_name.replace(/^v/i, '');
  if (storage.skippedVersion === version) return null;
  if (compareVersions(version, getInstalledAppVersion()) <= 0) return null;
  return { ...release, version };
};

export const skipUpdate = async (version: string): Promise<void> => {
  await setUpdateStorage({ skippedVersion: version });
};

export const installUpdate = async (release: UpdateCandidate): Promise<void> => {
  if (Platform.OS === 'web') {
    const registration = 'serviceWorker' in navigator
      ? await navigator.serviceWorker.getRegistration()
      : undefined;
    if (registration?.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      await setUpdateStorage({ lastVersion: release.version });
      await AsyncStorage.removeItem('update:cache');
      setTimeout(() => window.location.reload(), 100);
      return;
    }
  }

  const { Linking } = await import('react-native');
  const ipa = release.assets?.find((asset) => /\.ipa$/i.test(asset.name));
  const url = Platform.OS === 'ios' && ipa
    ? ipa.browser_download_url
    : release.html_url || 'https://github.com/hamandiiii/CoFFe-Stream/releases/latest';
  await Linking.openURL(url);
};

export const registerUpdateChecks = (
  onUpdate: (release: UpdateCandidate) => void,
): (() => void) => {
  let disposed = false;
  let lastCheck = 0;

  const check = async (force = false) => {
    if (disposed || (!force && Date.now() - lastCheck < 6 * 60 * 60 * 1000)) return;
    lastCheck = Date.now();
    const candidate = await getUpdateCandidate();
    if (candidate) onUpdate(candidate);
  };

  void check(true);
  const appSubscription = AppState.addEventListener(
    'change',
    (state: AppStateStatus) => {
      if (state === 'active') void check(false);
    },
  );

  const visibilityHandler = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      void check(false);
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', visibilityHandler);
  }

  return () => {
    disposed = true;
    appSubscription.remove();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', visibilityHandler);
    }
  };
};
