import type { ColorSchemeName, TextStyle, ViewStyle } from 'react-native';

/**
 * CoFFe House design tokens - the single source of truth for colour,
 * spacing, radii, type and motion.
 *
 * Both this file and `global.css` MUST stay in sync.
 */

export type ThemeMode = 'dark' | 'light' | 'system';
export type ResolvedMode = 'dark' | 'light';
export type PaletteName = 'classic' | 'coffee';

export interface ColorTokens {
  /** Page background. */
  bg: string;
  /** Deepest surface - the native shell / behind-the-scenes backdrop. */
  bgCanvas: string;
  /** Cards, sheets, raised blocks. */
  surface: string;
  /** Secondary blocks inside a card. */
  surfaceAlt: string;
  /** Pressed / selected block. */
  surfaceHigh: string;
  /** 1px divider that should read as light, not as a border. */
  hairline: string;
  /** Divider for emphasised edges (focused card, sheet seam). */
  hairlineStrong: string;
  text: string;
  textMuted: string;
  textDim: string;
  brand: string;
  brandPress: string;
  brandSoft: string;
  brandContrast: string;
  accent: string;
  accentSoft: string;
  success: string;
  warning: string;
  info: string;
  danger: string;
  /** Full-screen dim above content (modals, sheets). */
  overlay: string;
  /** Tab-bar / header translucent plate colour (sits under the blur). */
  tabBar: string;
  shadow: string;
  skeleton: string;
  skeletonHigh: string;
}

/** Premium charcoal + cinematic crimson + subtle cool blue (default). */
const CLASSIC_DARK: ColorTokens = {
  bg: '#0B0D10',
  bgCanvas: '#07090C',
  surface: '#161A20',
  surfaceAlt: '#1D232B',
  surfaceHigh: '#252C36',
  hairline: 'rgba(255,255,255,0.07)',
  hairlineStrong: 'rgba(198,206,216,0.18)',
  text: '#F5F7FA',
  textMuted: '#A7B0BA',
  textDim: '#7E8894',
  brand: '#D7263D',
  brandPress: '#B81F33',
  brandSoft: 'rgba(215,38,61,0.14)',
  brandContrast: '#FFFFFF',
  accent: '#4DA3FF',
  accentSoft: 'rgba(77,163,255,0.12)',
  success: '#45C486',
  warning: '#E2A84A',
  info: '#4DA3FF',
  danger: '#E05A5A',
  overlay: 'rgba(7,9,12,0.76)',
  tabBar: 'rgba(13,16,20,0.78)',
  shadow: '#000000',
  skeleton: 'rgba(255,255,255,0.05)',
  skeletonHigh: 'rgba(255,255,255,0.11)',
};

const CLASSIC_LIGHT: ColorTokens = {
  bg: '#F5F6F8',
  bgCanvas: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#ECEFF3',
  surfaceHigh: '#E2E7EE',
  hairline: 'rgba(20,24,29,0.10)',
  hairlineStrong: 'rgba(20,24,29,0.16)',
  text: '#14181D',
  textMuted: '#5D6773',
  textDim: '#818C99',
  brand: '#C81E3A',
  brandPress: '#A81830',
  brandSoft: 'rgba(200,30,58,0.10)',
  brandContrast: '#FFFFFF',
  accent: '#2F7FE0',
  accentSoft: 'rgba(47,127,224,0.10)',
  success: '#1F9D62',
  warning: '#B87503',
  info: '#2F7FE0',
  danger: '#D32232',
  overlay: 'rgba(245,246,248,0.82)',
  tabBar: 'rgba(255,255,255,0.84)',
  shadow: '#14181D',
  skeleton: 'rgba(20,24,29,0.06)',
  skeletonHigh: 'rgba(20,24,29,0.12)',
};

/** Warmer charcoal variant (kept for palette compatibility). */
const COFFEE_DARK: ColorTokens = {
  bg: '#100E0D',
  bgCanvas: '#0A0908',
  surface: '#1A1716',
  surfaceAlt: '#23201E',
  surfaceHigh: '#2D2927',
  hairline: 'rgba(255,244,236,0.07)',
  hairlineStrong: 'rgba(215,200,188,0.18)',
  text: '#F6F2EE',
  textMuted: '#B2A79D',
  textDim: '#877D74',
  brand: '#D7263D',
  brandPress: '#B81F33',
  brandSoft: 'rgba(215,38,61,0.14)',
  brandContrast: '#FFFFFF',
  accent: '#6BA7E8',
  accentSoft: 'rgba(107,167,232,0.12)',
  success: '#45C486',
  warning: '#E2A84A',
  info: '#6BA7E8',
  danger: '#E05A5A',
  overlay: 'rgba(10,9,8,0.76)',
  tabBar: 'rgba(20,17,16,0.78)',
  shadow: '#000000',
  skeleton: 'rgba(255,244,236,0.05)',
  skeletonHigh: 'rgba(255,244,236,0.11)',
};

const COFFEE_LIGHT: ColorTokens = {
  bg: '#F8F6F4',
  bgCanvas: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F1ECE8',
  surfaceHigh: '#E8E0D9',
  hairline: 'rgba(32,24,18,0.10)',
  hairlineStrong: 'rgba(32,24,18,0.16)',
  text: '#1E1816',
  textMuted: '#6A5F58',
  textDim: '#8D827A',
  brand: '#C81E3A',
  brandPress: '#A81830',
  brandSoft: 'rgba(200,30,58,0.10)',
  brandContrast: '#FFFFFF',
  accent: '#3D7FCF',
  accentSoft: 'rgba(61,127,207,0.10)',
  success: '#1F9D62',
  warning: '#B87503',
  info: '#3D7FCF',
  danger: '#D32232',
  overlay: 'rgba(248,246,244,0.82)',
  tabBar: 'rgba(255,255,255,0.84)',
  shadow: '#1E1816',
  skeleton: 'rgba(32,24,18,0.06)',
  skeletonHigh: 'rgba(32,24,18,0.12)',
};

export const COLOR_SETS: Record<PaletteName, Record<ResolvedMode, ColorTokens>> = {
  classic: { dark: CLASSIC_DARK, light: CLASSIC_LIGHT },
  coffee: { dark: COFFEE_DARK, light: COFFEE_LIGHT },
};

export const resolveMode = (
  mode: ThemeMode,
  scheme: ColorSchemeName,
): ResolvedMode => {
  if (mode === 'system') return scheme === 'light' ? 'light' : 'dark';
  return mode;
};

export const getColors = (
  mode: ResolvedMode,
  palette: PaletteName,
): ColorTokens => COLOR_SETS[palette][mode];

/** 4pt-based spacing scale. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 32,
  pill: 999,
} as const;

type TypeToken = Pick<
  TextStyle,
  'fontSize' | 'lineHeight' | 'letterSpacing' | 'fontWeight'
>;

export const typeScale: Record<
  | 'display'
  | 'h1'
  | 'h2'
  | 'section'
  | 'body'
  | 'bodyStrong'
  | 'caption'
  | 'micro',
  TypeToken
> = {
  display: { fontSize: 34, lineHeight: 40, letterSpacing: -0.8, fontWeight: '800' },
  h1: { fontSize: 26, lineHeight: 32, letterSpacing: -0.4, fontWeight: '700' },
  h2: { fontSize: 20, lineHeight: 26, letterSpacing: -0.2, fontWeight: '700' },
  section: { fontSize: 17, lineHeight: 22, letterSpacing: -0.1, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 21, letterSpacing: 0, fontWeight: '400' },
  bodyStrong: { fontSize: 15, lineHeight: 21, letterSpacing: 0, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, letterSpacing: 0.1, fontWeight: '500' },
  micro: { fontSize: 11, lineHeight: 14, letterSpacing: 0.4, fontWeight: '600' },
};

export const motion = {
  fast: 160,
  base: 220,
  slow: 320,
  slower: 480,
  spring: { damping: 18, stiffness: 180, mass: 0.9 },
} as const;

export const layout = {
  contentMaxWidth: 1440,
  railWidth: 240,
  railCollapsedWidth: 84,
  headerHeight: 56,
  tabBarHeight: 62,
  heroMaxHeight: 720,
  railBreakpoint: 900,
} as const;

export const getShadows = (colors: ColorTokens) => ({
  card: {
    shadowColor: colors.shadow,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  } as ViewStyle,
  float: {
    shadowColor: colors.shadow,
    shadowOpacity: 0.45,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 16 },
    elevation: 16,
  } as ViewStyle,
  brand: {
    shadowColor: colors.brand,
    shadowOpacity: 0.4,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  } as ViewStyle,
});

export type Gradient = readonly [string, string, ...string[]];

export const getGradients = (colors: ColorTokens) => ({
  scrim: [
    'rgba(0,0,0,0)',
    withAlpha(colors.bg, 0.55),
    withAlpha(colors.bg, 0.96),
  ] as Gradient,
  scrimHorizontal: [
    withAlpha(colors.bg, 0.94),
    withAlpha(colors.bg, 0.6),
    'rgba(0,0,0,0)',
  ] as Gradient,
  intro: [
    withAlpha(colors.brand, 0.14),
    colors.bgCanvas,
    colors.bg,
  ] as Gradient,
  brandSheen: [colors.brand, colors.brandPress] as Gradient,
});

export const withAlpha = (hex: string, alpha: number): string => {
  if (!hex.startsWith('#')) return hex;
  const value = hex.slice(1);
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

export interface ThemeTokens {
  mode: ResolvedMode;
  palette: PaletteName;
  colors: ColorTokens;
  gradients: ReturnType<typeof getGradients>;
  shadow: ReturnType<typeof getShadows>;
  spacing: typeof spacing;
  radii: typeof radii;
  type: typeof typeScale;
  motion: typeof motion;
  layout: typeof layout;
}

export const getThemeTokens = (
  mode: ResolvedMode,
  palette: PaletteName,
): ThemeTokens => {
  const colors = getColors(mode, palette);
  return {
    mode,
    palette,
    colors,
    gradients: getGradients(colors),
    shadow: getShadows(colors),
    spacing,
    radii,
    type: typeScale,
    motion,
    layout,
  };
};
