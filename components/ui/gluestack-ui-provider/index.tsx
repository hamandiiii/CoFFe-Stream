import React, { useEffect } from 'react';
import { View, ViewProps } from 'react-native';
import { OverlayProvider } from '@gluestack-ui/core/overlay/creator';
import { ToastProvider } from '@gluestack-ui/core/toast/creator';
import { Appearance, ColorSchemeName } from "react-native";

export type ModeType = 'light' | 'dark' | 'system';

export function GluestackUIProvider({
  mode = 'system',
  palette = 'coffee',
  ...props
}: {
  mode?: ModeType;
  palette?: 'classic' | 'coffee';
  children?: React.ReactNode;
  style?: ViewProps['style'];
}) {
  useEffect(() => {
    Appearance.setColorScheme(mode as ColorSchemeName);
  }, [mode]);

  // NativeWind/`react-native-css` resolves CSS variables per element, and
  // only `:root` lives on <html> — which native doesn't have and which the
  // provider div doesn't own. Emitting the palette + forced-mode classes here
  // means the token overrides in global.css (`.coffee`, `.dark`, `.light`)
  // actually reach every descendant on native AND web.
  const className =
    [
      palette === 'coffee' ? 'coffee' : '',
      mode === 'system' ? '' : mode,
    ]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <View
      className={className}
      style={[
        { flex: 1, height: '100%', width: '100%' },
        props.style,
      ]}
    >
      <OverlayProvider>
        <ToastProvider>{props.children}</ToastProvider>
      </OverlayProvider>
    </View>
  );
}
