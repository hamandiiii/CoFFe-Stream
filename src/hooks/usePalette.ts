import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useTheme } from '@/src/hooks/useTheme';
import {
  getThemeTokens,
  resolveMode,
  type ThemeTokens,
} from '@/src/theme/tokens';

/**
 * Resolved design tokens for the current theme settings.
 *
 * `useTheme()` stores the user's intent (`mode` + `palette`); this hook adds
 * the operating-system colour scheme and hands back a flat token object that
 * any component can read for inline styles, gradients, blur tints and
 * Reanimated worklets.
 */
export const usePalette = (): ThemeTokens => {
  const { mode, palette } = useTheme();
  const scheme = useColorScheme();

  return useMemo(
    () => getThemeTokens(resolveMode(mode, scheme), palette),
    [mode, palette, scheme],
  );
};

export type { ThemeTokens };
