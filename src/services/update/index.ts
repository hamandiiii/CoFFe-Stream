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
  try {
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
    const htmlUrl = release.html_url || 'https://github.com/hamandiiii/CoFFe-Stream/releases/latest';
    const landingUrl = 'https://coffe-house-stream.pages.dev/#download';
    const iosUrl = htmlUrl || landingUrl;
    const androidApk = release.assets?.find((asset) => /\.apk$/i.test(asset.name));
    const windowsExe = release.assets?.find((asset) => /\.exe$/i.test(asset.name));

    let url = htmlUrl;
    if (Platform.OS === 'ios') {
      url = iosUrl;
    } else if (Platform.OS === 'android' && androidApk?.browser_download_url) {
      url = androidApk.browser_download_url;
    } else if (Platform.OS === 'windows' && windowsExe?.browser_download_url) {
      url = windowsExe.browser_download_url;
    } else {
      url = htmlUrl || landingUrl;
    }

    if (!url || typeof url !== 'string') return;
    const canOpen = await Linking.canOpenURL(url).catch(() => true);
    if (!canOpen) return;
    await Linking.openURL(url);
  } catch (error) {
    console.warn('[update] failed to open update url', error);
  }
};

export const registerUpdateChecks = (
  onUpdate: (release: UpdateCandidate) => void,
): (() => void) => {
  let disposed = false;
  let lastCheck = 0;

  const check = async (force = false) => {
    if (disposed || (!force && Date.now() - lastCheck < 6 * 60 * 60 * 1000)) return;
    lastCheck = Date.now();
    try {
      const candidate = await getUpdateCandidate();
      if (candidate) onUpdate(candidate);
    } catch {
      // ignore update check failures
    }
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
