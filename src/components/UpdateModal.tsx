import { Modal, Platform, Pressable, Text, View } from 'react-native';
import { usePalette } from '@/src/hooks/usePalette';
import type { UpdateCandidate } from '@/src/services/update';

type Props = {
  release: UpdateCandidate | null;
  onSkip: (release: UpdateCandidate) => void;
  onUpdate: (release: UpdateCandidate) => void;
};

export function UpdateModal({ release, onSkip, onUpdate }: Props) {
  const { colors, radii } = usePalette();
  if (!release) return null;
  const points = (release.body || '')
    .split(/\n+/)
    .map((line) => line.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 6);

  return (
    <Modal transparent animationType="fade" visible>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.overlay, padding: 20 }}>
        <View style={{ width: '100%', maxWidth: 480, borderRadius: radii.xl, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hairlineStrong, padding: 22 }}>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800', marginBottom: 8 }}>
            Update available: v{release.version}
          </Text>
          {points.map((point, index) => (
            <Text key={`${point}-${index}`} style={{ color: colors.textMuted, marginBottom: 6 }}>
              • {point}
            </Text>
          ))}
          {!points.length ? (
            <Text style={{ color: colors.textMuted, marginBottom: 12 }}>
              A new version of CoFFe House is available.
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <Pressable
              onPress={() => onSkip(release)}
              style={{ flex: 1, minHeight: 46, borderRadius: radii.md, borderWidth: 1, borderColor: colors.hairlineStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt }}
            >
              <Text style={{ color: colors.text, fontWeight: '700' }}>Later</Text>
            </Pressable>
            <Pressable
              onPress={() => onUpdate(release)}
              style={{ flex: 1, minHeight: 46, borderRadius: radii.md, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: colors.brandContrast, fontWeight: '800' }}>
                {Platform.OS === 'ios' ? 'Open update' : 'Update now'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
