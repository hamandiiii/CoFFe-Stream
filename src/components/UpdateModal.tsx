import { Linking, Modal, Platform, Pressable, Text, View } from 'react-native';
import type { UpdateCandidate } from '@/src/services/update';

type Props = {
  release: UpdateCandidate | null;
  onSkip: (release: UpdateCandidate) => void;
  onUpdate: (release: UpdateCandidate) => void;
};

export function UpdateModal({ release, onSkip, onUpdate }: Props) {
  if (!release) return null;
  const points = (release.body || '')
    .split(/\n+/)
    .map((line) => line.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 6);

  return (
    <Modal transparent animationType="fade" visible>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,.72)', padding: 20 }}>
        <View style={{ width: '100%', maxWidth: 480, borderRadius: 20, backgroundColor: '#17130f', borderWidth: 1, borderColor: '#3a3028', padding: 22 }}>
          <Text style={{ color: '#f4eadc', fontSize: 22, fontWeight: '800', marginBottom: 8 }}>
            الإصدار الجديد: v{release.version}
          </Text>
          {points.map((point, index) => (
            <Text key={`${point}-${index}`} style={{ color: '#c9c2ba', marginBottom: 6 }}>
              • {point}
            </Text>
          ))}
          {!points.length ? (
            <Text style={{ color: '#c9c2ba', marginBottom: 12 }}>يتوفر تحديث جديد يحسن التطبيق ويضيف تحسينات.</Text>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <Pressable onPress={() => onSkip(release)} style={{ flex: 1, minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: '#59483d', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#e2d8cc', fontWeight: '700' }}>لاحقًا</Text>
            </Pressable>
            <Pressable onPress={() => onUpdate(release)} style={{ flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: '#b23a24', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '800' }}>{Platform.OS === 'ios' ? 'عرض التحديث' : 'تحديث الآن'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
