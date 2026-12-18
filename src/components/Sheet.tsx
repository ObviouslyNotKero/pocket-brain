import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space, type } from '../theme';

export type SheetItem = { label: string; onPress: () => void; danger?: boolean };

type Props = { title?: string; items: SheetItem[]; visible: boolean; onClose: () => void };

export function Sheet({ title, items, visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, paddingTop: insets.top + space.xxxl, justifyContent: 'flex-end' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close menu" style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} onPress={onClose} />
        <ScrollView
          style={{ flexGrow: 0, flexShrink: 1, backgroundColor: colors.card, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, borderWidth: 1, borderBottomWidth: 0, borderColor: colors.edge }}
          contentContainerStyle={{ padding: space.m, paddingBottom: insets.bottom + space.l }}
        >
          {title ? <Text style={[type.dim, { textAlign: 'center', marginVertical: space.s }]}>{title}</Text> : null}
          {items.map((it) => (
            <Pressable
              key={it.label}
              accessibilityRole="button"
              onPress={() => {
                onClose();
                it.onPress();
              }}
              style={({ pressed }) => ({ minHeight: 52, justifyContent: 'center', paddingHorizontal: space.m, borderRadius: radius.tile, backgroundColor: pressed ? colors.raised : 'transparent' })}
            >
              <Text style={[type.body, it.danger ? { color: colors.danger } : null]}>{it.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}
