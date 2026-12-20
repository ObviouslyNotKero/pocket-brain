import { ChevronRight } from 'lucide-react-native';
import { Children, Fragment, isValidElement, ReactNode } from 'react';
import { Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { colors, space, stroke, touch, type, ui } from '../theme';

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: stroke.hair, backgroundColor: colors.hairline }, style]} />;
}

type SectionProps = { title: string; action?: ReactNode; children?: ReactNode; style?: StyleProp<ViewStyle> };

export function Section({ title, action, children, style }: SectionProps) {
  return (
    <View style={[{ marginTop: space.xl }, style]}>
      <View style={[ui.between, { gap: space.m, minHeight: action ? touch : undefined, marginBottom: space.s }]}>
        <Text accessibilityRole="header" style={[type.heading, { flexShrink: 1 }]}>
          {title}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

export function List({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={style}>
      {rows.map((row, i) => (
        <Fragment key={row.key ?? i}>
          {i > 0 ? <Divider /> : null}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

type RowProps = {
  label: string;
  detail?: string;
  value?: string;
  accessory?: ReactNode;
  leading?: ReactNode;
  tone?: 'default' | 'danger';
  onPress?: () => void;
  onLongPress?: () => void;
  chevron?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

export function ListRow({ label, detail, value, accessory, leading, tone = 'default', onPress, onLongPress, chevron = true, accessibilityLabel, accessibilityHint }: RowProps) {
  const tappable = !!(onPress || onLongPress);
  return (
    <Pressable
      accessibilityRole={tappable ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? [label, detail, value].filter(Boolean).join(', ')}
      accessibilityHint={accessibilityHint}
      disabled={!tappable}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [ui.row, { minHeight: touch, paddingVertical: space.s, gap: space.m, opacity: pressed ? 0.7 : 1 }]}
    >
      {leading}
      <View style={{ flex: 1 }}>
        <Text style={[type.strong, tone === 'danger' ? { color: colors.danger } : null]}>{label}</Text>
        {detail ? <Text style={type.caption}>{detail}</Text> : null}
      </View>
      {value ? <Text style={[type.body, { color: colors.dim, fontVariant: ['tabular-nums'], flexShrink: 1, textAlign: 'right' }]}>{value}</Text> : null}
      {accessory}
      {onPress && chevron ? <ChevronRight size={20} color={colors.dim} /> : null}
    </Pressable>
  );
}
