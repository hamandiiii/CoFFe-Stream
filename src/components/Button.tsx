import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Focusable } from '@/src/components/Focusable';
import { usePalette } from '@/src/hooks/usePalette';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';

type Variant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  accessibilityLabel?: string;
}

export const Button = ({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon,
  accessibilityLabel,
}: ButtonProps) => {
  const { colors, radii, type } = usePalette();
  const isDisabled = disabled || loading;

  const bg =
    variant === 'primary' ? colors.brand : variant === 'secondary' ? 'transparent' : 'transparent';
  const borderColor = variant === 'secondary' ? colors.hairlineStrong : 'transparent';
  const textColor = variant === 'primary' ? colors.brandContrast : colors.text;

  return (
    <Focusable
      onPress={isDisabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      className="rounded-xl"
      focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
      style={[
        styles.base,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderRadius: radii.md,
          opacity: isDisabled ? 0.55 : 1,
        },
      ]}
    >
      <View style={styles.inner}>
        {loading ? <ActivityIndicator color={textColor} /> : icon}
        <Text style={[type.bodyStrong, { color: textColor }]}>{label}</Text>
      </View>
    </Focusable>
  );
};

const styles = StyleSheet.create({
  base: { minHeight: 46, paddingHorizontal: 18, justifyContent: 'center' },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
