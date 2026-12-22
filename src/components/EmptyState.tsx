import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { space, type } from '../theme';
import { Button } from './Button';

type Props = { text: string; action?: { title: string; onPress: () => void; primary?: boolean }; style?: StyleProp<ViewStyle> };

export function EmptyState({ text, action, style }: Props) {
  return (
    <View style={[{ gap: space.m, alignItems: 'flex-start', paddingVertical: space.s }, style]}>
      <Text style={type.caption}>{text}</Text>
      {action ? <Button kind={action.primary ? 'primary' : 'ghost'} title={action.title} onPress={action.onPress} /> : null}
    </View>
  );
}
