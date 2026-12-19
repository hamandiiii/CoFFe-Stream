import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { usePalette } from '@/src/hooks/usePalette';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}

export const BottomSheet = ({ visible, onClose, children }: BottomSheetProps) => {
  const { colors, radii } = usePalette();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.hairlineStrong, borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl }]}>
          <View style={[styles.handle, { backgroundColor: colors.hairlineStrong }]} />
          {children}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopWidth: 1, borderLeftWidth: 1, borderRightWidth: 1, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 24, maxHeight: '85%' },
  handle: { width: 42, height: 4, borderRadius: 99, alignSelf: 'center', marginBottom: 14 },
});
