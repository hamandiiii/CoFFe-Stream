import { StyleSheet, View } from 'react-native';
import { usePalette } from '@/src/hooks/usePalette';

interface ProgressBarProps {
  /** 0..1 */
  progress: number;
  height?: number;
}

export const ProgressBar = ({ progress, height = 4 }: ProgressBarProps) => {
  const { colors } = usePalette();
  const clamped = Math.max(0, Math.min(1, progress || 0));
  return (
    <View style={[styles.track, { height, backgroundColor: colors.hairlineStrong }]}>
      <View style={{ width: `${clamped * 100}%`, height: '100%', backgroundColor: colors.brand, borderRadius: 999 }} />
    </View>
  );
};

const styles = StyleSheet.create({
  track: { width: '100%', borderRadius: 999, overflow: 'hidden' },
});
