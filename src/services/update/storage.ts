import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReleaseInfo } from './github';

export type UpdateStorage = {
  lastCheckedAt: number;
  skippedVersion: string;
  lastVersion: string;
  cachedRelease: ReleaseInfo | null;
};

const KEYS = {
  lastCheckedAt: 'update:lastCheckedAt',
  skippedVersion: 'update:skippedVersion',
  lastVersion: 'update:lastVersion',
  cachedRelease: 'update:cachedRelease',
} as const;

export const getUpdateStorage = async (): Promise<UpdateStorage> => {
  const values = await AsyncStorage.multiGet([
    KEYS.lastCheckedAt,
    KEYS.skippedVersion,
    KEYS.lastVersion,
    KEYS.cachedRelease,
  ]);
  const map = new Map(values);
  let cachedRelease: ReleaseInfo | null = null;
  try {
    const serialized = map.get(KEYS.cachedRelease);
    if (serialized) cachedRelease = JSON.parse(serialized) as ReleaseInfo;
  } catch {
    await AsyncStorage.removeItem(KEYS.cachedRelease);
  }
  return {
    lastCheckedAt: Number(map.get(KEYS.lastCheckedAt) || 0),
    skippedVersion: map.get(KEYS.skippedVersion) || '',
    lastVersion: map.get(KEYS.lastVersion) || '',
    cachedRelease,
  };
};

export const setUpdateStorage = async (
  values: Partial<UpdateStorage>,
): Promise<void> => {
  const entries: [string, string][] = [];
  if (values.lastCheckedAt !== undefined) {
    entries.push([KEYS.lastCheckedAt, String(values.lastCheckedAt)]);
  }
  if (values.skippedVersion !== undefined) {
    entries.push([KEYS.skippedVersion, values.skippedVersion]);
  }
  if (values.lastVersion !== undefined) {
    entries.push([KEYS.lastVersion, values.lastVersion]);
  }
  if (values.cachedRelease !== undefined) {
    entries.push([KEYS.cachedRelease, JSON.stringify(values.cachedRelease)]);
  }
  if (entries.length > 0) await AsyncStorage.multiSet(entries);
};
