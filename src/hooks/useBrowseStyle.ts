import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import type { DeviceKind } from '@/src/utils/responsive';

export type BrowseStyle = 'rows' | 'mosaic' | 'list';

export const BROWSE_STYLE_OPTIONS: Array<{
  key: BrowseStyle;
  label: string;
}> = [
  { key: 'rows', label: 'Cinematic' },
  { key: 'mosaic', label: 'Wall' },
  { key: 'list', label: 'Compact' },
];

const storageKey = (deviceKind: DeviceKind) => `browse-style:${deviceKind}`;

export const useBrowseStyle = (deviceKind: DeviceKind) => {
  const [style, setStyleState] = useState<BrowseStyle>('mosaic');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(storageKey(deviceKind)).then((value) => {
      if (!alive) return;
      if (value === 'rows' || value === 'mosaic' || value === 'list') {
        setStyleState(value);
      }
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [deviceKind]);

  const setStyle = useCallback(
    (next: BrowseStyle) => {
      setStyleState(next);
      void AsyncStorage.setItem(storageKey(deviceKind), next);
    },
    [deviceKind],
  );

  return { style, setStyle, loaded };
};
