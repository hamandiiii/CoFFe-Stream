import type { ColorSchemeName, TextStyle, ViewStyle } from 'react-native';

/**
 * CoFFe House design tokens — the single source of truth for colour,
 * spacing, radii, type and motion.
 *
 * Why a JS module on top of `global.css`:
 *  - `className` colours come from the CSS custom properties in global.css
 *    (compiled / resolved by NativeWind).
 *  - Inline styles, Reanimated worklets, gradients, BlurView tints and
 *    `StyleSheet` blocks can't read CSS variables, so they read these
 *    tokens instead.
 *
 * Both layers MUST stay in sync. When a colour changes, change it here
 * first, then mirror the rgb triplet in global.css.
 */

export type ThemeMode = 'dark' | 'light' | 'system';
export type ResolvedMode = 'dark' | 'light';
export type PaletteName = 'classic' | 'coffee';

export interface ColorTokens {
  /** Page background. */
  bg: string;
  /** Deepest surface — the native shell / behind-the-scenes backdrop. */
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

/** Cool, cinematic blue-black base — the app's default identity. */
const CLASSIC_DARK: ColorTokens = {
  bg: '#070A12',
  bgCanvas: '#04060C',
  surface: '#0E1420',
  surfaceAlt: '#151C2B',
  surfaceHigh: '#1C2537',
  hairline: 'rgba(255,255,255,0.08)',
  hairlineStrong: 'rgba(255,255,255,0.14)',
  text: '#F7F8FB',
  textMuted: '#9AA3B5',
  textDim: '#6B7688',
  brand: '#F1263C',
  brandPress: '#C81E31',
  brandSoft: 'rgba(241,38,60,0.14)',
  brandContrast: '#FFFFFF',
  accent: '#5B8DEF',
  accentSoft: 'rgba(91,141,239,0.16)',
  success: '#3FBF7F',
  warning: '#F5A524',
  info: '#5B8DEF',
  danger: '#F1263C',
  overlay: 'rgba(6,9,16,0.72)',
  tabBar: 'rgba(10,14,24,0.72)',
  shadow: '#000000',
  skeleton: 'rgba(255,255,255,0.06)',
  skeletonHigh: 'rgba(255,255,255,0.12)',
};

const CLASSIC_LIGHT: ColorTokens = {
  bg: '#F7F8FB',
  bgCanvas: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#EFF2F7',
  surfaceHigh: '#E4E9F1',
  hairline: 'rgba(14,20,32,0.10)',
  hairlineStrong: 'rgba(14,20,32,0.16)',
  text: '#0E1420',
  textMuted: '#5B6474',
  textDim: '#8A93A3',
  brand: '#E11D2E',
  brandPress: '#B3121F',
  brandSoft: 'rgba(225,29,46,0.10)',
  brandContrast: '#FFFFFF',
  accent: '#3B6FD4',
  accentSoft: 'rgba(59,111,212,0.12)',
  success: '#1F9D62',
  warning: '#B87503',
  info: '#3B6FD4',
  danger: '#D32232',
  overlay: 'rgba(247,248,251,0.80)',
  tabBar: 'rgba(255,255,255,0.82)',
  shadow: '#0E1420',
  skeleton: 'rgba(14,20,32,0.06)',
  skeletonHigh: 'rgba(14,20,32,0.12)',
};

/** Warm espresso & crema over the dark base. */
const COFFEE_DARK: ColorTokens = {
  bg: '#0C0907',
  bgCanvas: '#070504',
  surface: '#16100C',
  surfaceAlt: '#201812',
  surfaceHigh: '#2A2018',
  hairline: 'rgba(255,240,225,0.08)',
  hairlineStrong: 'rgba(255,240,225,0.14)',
  text: '#F6EFE6',
  textMuted: '#B9A493',
  textDim: '#8A7767',
  brand: '#F1263C',
  brandPress: '#C81E31',
  brandSoft: 'rgba(241,38,60,0.16)',
  brandContrast: '#FFFFFF',
  accent: '#D9A46A',
  accentSoft: 'rgba(217,164,106,0.16)',
  success: '#4FBF87',
  warning: '#F2B24C',
  info: '#8FA8E0',
  danger: '#F1263C',
  overlay: 'rgba(10,7,5,0.74)',
  tabBar: 'rgba(16,11,8,0.74)',
  shadow: '#000000',
  skeleton: 'rgba(255,240,225,0.06)',
  skeletonHigh: 'rgba(255,240,225,0.12)',
};

const COFFEE_LIGHT: ColorTokens = {
  bg: '#FAF6F1',
  bgCanvas: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F2E9DE',
  surfaceHigh: '#E9DCCC',
  hairline: 'rgba(32,24,18,0.10)',
  hairlineStrong: 'rgba(32,24,18,0.16)',
  text: '#201812',
  textMuted: '#6E5B4A',
  textDim: '#94816F',
  brand: '#D01C2C',
  brandPress: '#A8121F',
  brandSoft: 'rgba(208,28,44,0.10)',
  brandContrast: '#FFFFFF',
  accent: '#A9713A',
  accentSoft: 'rgba(169,113,58,0.14)',
  success: '#1F8A57',
  warning: '#9C6205',
  info: '#3B6FD4',
  danger: '#C11F2E',
  overlay: 'rgba(250,246,241,0.82)',
  tabBar: 'rgba(255,255,255,0.84)',
  shadow: '#201812',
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

/** Layout ceilings so desktop windows don't stretch content edge to edge. */
export const layout = {
  contentMaxWidth: 1440,
  railWidth: 240,
  railCollapsedWidth: 84,
  headerHeight: 56,
  tabBarHeight: 62,
  heroMaxHeight: 720,
  /** Width at which the shell switches to a side rail (iPad landscape / desktop). */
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

/**
 * Directional scrims are derived from the palette background so a card's
 * caption always melts into the page instead of hard-cutting to black.
 */
export const getGradients = (colors: ColorTokens) => ({
  /** Bottom-up scrim over artwork (hero, poster captions). */
  scrim: [
    'rgba(0,0,0,0)',
    withAlpha(colors.bg, 0.55),
    withAlpha(colors.bg, 0.96),
  ] as Gradient,
  /** Left-to-right scrim for split heroes and wide banners. */
  scrimHorizontal: [
    withAlpha(colors.bg, 0.94),
    withAlpha(colors.bg, 0.6),
    'rgba(0,0,0,0)',
  ] as Gradient,
  /** Intro / splash backdrop. */
  intro: [
    withAlpha(colors.brand, 0.14),
    colors.bgCanvas,
    colors.bg,
  ] as Gradient,
  /** Brand sheen used on primary buttons and active pills. */
  brandSheen: [colors.brand, colors.brandPress] as Gradient,
});

/**
 * `rgba()` from a hex token. Only #rrggbb is supported — every token above
 * is a hex triplet, so this is a cheap and predictable conversion.
 */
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
