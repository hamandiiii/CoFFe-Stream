import AsyncStorage from '@react-native-async-storage/async-storage';

export type UpdateStorage = {
  lastCheckedAt: number;
  skippedVersion: string;
  lastVersion: string;
};

const KEYS = {
  lastCheckedAt: 'update:lastCheckedAt',
  skippedVersion: 'update:skippedVersion',
  lastVersion: 'update:lastVersion',
} as const;

export const getUpdateStorage = async (): Promise<UpdateStorage> => {
  const values = await AsyncStorage.multiGet([
    KEYS.lastCheckedAt,
    KEYS.skippedVersion,
    KEYS.lastVersion,
  ]);
  const map = new Map(values);
  return {
    lastCheckedAt: Number(map.get(KEYS.lastCheckedAt) || 0),
    skippedVersion: map.get(KEYS.skippedVersion) || '',
    lastVersion: map.get(KEYS.lastVersion) || '',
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
  if (entries.length > 0) await AsyncStorage.multiSet(entries);
};
