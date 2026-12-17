import { Modal, Pressable, Text, View } from 'react-native';
import { colors, ui } from '../theme';

export type SheetItem = { label: string; onPress: () => void; danger?: boolean };

type Props = { title?: string; items: SheetItem[]; visible: boolean; onClose: () => void };

export function Sheet({ title, items, visible, onClose }: Props) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: '#000a', justifyContent: 'flex-end' }} onPress={onClose}>
        <View style={{ backgroundColor: colors.card, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 12, paddingBottom: 28 }}>
          {title ? <Text style={[ui.dim, { textAlign: 'center', marginBottom: 8 }]}>{title}</Text> : null}
          {items.map((it) => (
            <Pressable
              key={it.label}
              onPress={() => {
                onClose();
                it.onPress();
              }}
              style={({ pressed }) => ({ paddingVertical: 14, paddingHorizontal: 8, borderRadius: 10, backgroundColor: pressed ? colors.raised : 'transparent' })}
            >
              <Text style={[ui.body, it.danger ? { color: colors.danger } : null]}>{it.label}</Text>
            </Pressable>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}
