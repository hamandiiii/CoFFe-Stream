import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutDown } from 'react-native-reanimated';
import { usePalette } from '@/src/hooks/usePalette';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastProps {
  visible: boolean;
  message: string;
  variant?: ToastVariant;
  onHide?: () => void;
  durationMs?: number;
}

export const Toast = ({ visible, message, variant = 'info', onHide, durationMs = 3000 }: ToastProps) => {
  const { colors, radii } = usePalette();

  useEffect(() => {
    if (!visible || !onHide) return;
    const t = setTimeout(onHide, durationMs);
    return () => clearTimeout(t);
  }, [visible, onHide, durationMs]);

  if (!visible) return null;
  const accent = variant === 'success' ? colors.success : variant === 'error' ? colors.danger : colors.accent;

  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Animated.View entering={FadeInUp.duration(180)} exiting={FadeOutDown.duration(180)} style={[styles.toast, { backgroundColor: colors.surfaceAlt, borderColor: colors.hairlineStrong, borderRadius: radii.lg }]}>
        <View style={[styles.dot, { backgroundColor: accent }]} />
        <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600', flexShrink: 1 }}>{message}</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, bottom: 28, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 1, maxWidth: 560 },
  dot: { width: 8, height: 8, borderRadius: 99 },
});
