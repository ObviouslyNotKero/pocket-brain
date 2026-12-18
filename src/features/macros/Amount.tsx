import { CircleCheck, TriangleAlert } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { ProgressBar } from '../../components/Charts';
import { colors, hues, space, type, ui } from '../../theme';
import { Macro, macroInfo, Standing } from './logic';

export const standingHue = (value: Standing) => (value.state === 'over' ? colors.danger : hues.food);

export function StandingIcon({ value, size = 16 }: { value: Standing; size?: number }) {
  if (value.state === 'over') return <TriangleAlert size={size} color={colors.danger} strokeWidth={2.5} />;
  if (value.state === 'reached') return <CircleCheck size={size} color={colors.accent} strokeWidth={2.5} />;
  return null;
}

export function Amount({ value, big }: { value: Standing; big?: boolean }) {
  const color = value.state === 'over' ? { color: colors.danger } : null;
  return (
    <View style={[ui.row, { flexShrink: 1, gap: 6 }]}>
      <StandingIcon value={value} size={big ? 20 : 16} />
      {value.number ? (
        <Text style={[big ? type.num : type.strong, { flexShrink: 1, fontVariant: ['tabular-nums'] }, color]}>
          {`${value.number} `}
          <Text style={[type.dim, color]}>{value.words}</Text>
        </Text>
      ) : (
        <Text style={[big ? type.h2 : type.dim, { flexShrink: 1 }]}>{value.words}</Text>
      )}
    </View>
  );
}

export function AmountBar({ macro, value }: { macro: Macro; value: Standing }) {
  if (value.share == null) return null;
  return <ProgressBar value={value.share} label={`${macroInfo[macro].label}, ${value.text}`} hue={standingHue(value)} />;
}

export function MacroRow({ macro, value }: { macro: Macro; value: Standing }) {
  return (
    <View style={{ gap: space.s }}>
      <View aria-hidden={value.share != null} style={[ui.between, { flexWrap: 'wrap', columnGap: space.m }]}>
        <Text style={type.strong}>{macroInfo[macro].label}</Text>
        <Amount value={value} />
      </View>
      <AmountBar macro={macro} value={value} />
    </View>
  );
}
