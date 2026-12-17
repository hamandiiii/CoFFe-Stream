import { StyleSheet, type StyleProp } from 'react-native';

/**
 * gluestack's `.web.tsx` components render raw DOM elements (`<div>`, `<span>`,
 * `<h1>`...). React DOM rejects React Native style *arrays*
 * (`style={[styles.a, styles.b]}`) with
 * `TypeError: Indexed property setter is not supported`, which crashes the
 * whole web bundle on the first render.
 *
 * Flattening alone is not enough: React Native style objects are not valid CSS.
 * `paddingHorizontal` is not a CSS property, and `lineHeight: 16` is treated by
 * React DOM as the *unitless* CSS value `16` (16x the font size) instead of
 * `16px`. This module flattens and translates RN style objects into CSS-safe
 * ones so a single StyleSheet can drive native and web identically.
 */

/** Numeric RN values that must stay unitless in CSS. */
const UNITLESS = new Set([
  'flex',
  'flexGrow',
  'flexShrink',
  'fontWeight',
  'lineClamp',
  'opacity',
  'order',
  'zIndex',
  'aspectRatio',
]);

/** RN-only keys with no CSS counterpart. */
const DROPPED = new Set([
  'includeFontPadding',
  'textAlignVertical',
  'resizeMode',
  'elevation',
  'shadowColor',
  'shadowOffset',
  'shadowOpacity',
  'shadowRadius',
  'textShadowColor',
  'textShadowOffset',
  'textShadowRadius',
]);

/** RN shorthand -> longhand CSS equivalents. */
const EXPANSIONS: Record<string, string[]> = {
  paddingHorizontal: ['paddingLeft', 'paddingRight'],
  paddingVertical: ['paddingTop', 'paddingBottom'],
  marginHorizontal: ['marginLeft', 'marginRight'],
  marginVertical: ['marginTop', 'marginBottom'],
  paddingStart: ['paddingInlineStart'],
  paddingEnd: ['paddingInlineEnd'],
  marginStart: ['marginInlineStart'],
  marginEnd: ['marginInlineEnd'],
  borderStartWidth: ['borderInlineStartWidth'],
  borderEndWidth: ['borderInlineEndWidth'],
};

const px = (value: number) => `${value}px`;

const transformToCss = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value;
  if (!Array.isArray(value)) return undefined;
  const parts: string[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;
    for (const [key, raw] of Object.entries(entry as Record<string, unknown>)) {
      if (raw == null) continue;
      const unitless = key === 'scale' || key === 'scaleX' || key === 'scaleY';
      const cssValue =
        unitless || typeof raw !== 'number' ? String(raw) : px(raw);
      parts.push(`${key}(${cssValue})`);
    }
  }
  return parts.length > 0 ? parts.join(' ') : undefined;
};

const shadowToCss = (flat: Record<string, unknown>): string | undefined => {
  const color = flat.shadowColor;
  const radius = flat.shadowRadius;
  if (typeof color !== 'string' || typeof radius !== 'number') return undefined;
  const offset = (flat.shadowOffset ?? {}) as { width?: number; height?: number };
  const x = typeof offset.width === 'number' ? offset.width : 0;
  const y = typeof offset.height === 'number' ? offset.height : 0;
  return `${x}px ${y}px ${radius}px ${color}`;
};

const textShadowToCss = (flat: Record<string, unknown>): string | undefined => {
  const color = flat.textShadowColor;
  if (typeof color !== 'string') return undefined;
  const offset = (flat.textShadowOffset ?? {}) as {
    width?: number;
    height?: number;
  };
  const radius =
    typeof flat.textShadowRadius === 'number' ? flat.textShadowRadius : 0;
  const x = typeof offset.width === 'number' ? offset.width : 0;
  const y = typeof offset.height === 'number' ? offset.height : 0;
  return `${x}px ${y}px ${radius}px ${color}`;
};

export const flattenWebStyle = (style: StyleProp<unknown>): object | undefined => {
  if (!style) return undefined;

  const flat = StyleSheet.flatten(style as never) as Record<string, unknown>;
  if (!flat) return undefined;

  const out: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(flat)) {
    if (value == null || DROPPED.has(key)) continue;

    if (key === 'transform') {
      const transform = transformToCss(value);
      if (transform) out.transform = transform;
      continue;
    }
    if (key === 'fontVariant') {
      out.fontVariant = Array.isArray(value) ? value.join(' ') : value;
      continue;
    }
    if (key === 'textAlign') {
      // RN allows 'justify' on both platforms; CSS accepts it too.
      out.textAlign = value;
      continue;
    }

    const aliases = EXPANSIONS[key];
    if (aliases) {
      for (const alias of aliases) {
        out[alias] = typeof value === 'number' ? px(value) : value;
      }
      continue;
    }

    out[key] = typeof value === 'number' && !UNITLESS.has(key) ? px(value) : value;
  }

  const shadow = shadowToCss(flat);
  if (shadow) out.boxShadow = shadow;
  const textShadow = textShadowToCss(flat);
  if (textShadow) out.textShadow = textShadow;

  return out;
};
