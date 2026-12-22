import { CircleCheck, TriangleAlert } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { ProgressBar } from '../../components/Charts';
import { Metric } from '../../components/Metric';
import { colors, space, type, ui } from '../../theme';
import { Macro, macroInfo, Standing } from './logic';

export const standingHue = (value: Standing) => (value.state === 'over' ? colors.danger : colors.dim);

export function StandingIcon({ value, size = 16 }: { value: Standing; size?: number }) {
  if (value.state === 'over') return <TriangleAlert size={size} color={colors.danger} strokeWidth={2.5} />;
  if (value.state === 'reached') return <CircleCheck size={size} color={colors.accent} strokeWidth={2.5} />;
  return null;
}

export function Amount({ value, big }: { value: Standing; big?: boolean }) {
  const icon = <StandingIcon value={value} size={big ? 20 : 16} />;
  if (value.number) return <Metric size={big ? 'metric' : 'inline'} value={value.number} unit={value.words} tone={value.state === 'over' ? 'danger' : 'default'} icon={icon} />;
  return (
    <View style={[ui.row, { flexShrink: 1, gap: space.s }]}>
      {icon}
      <Text style={[big ? type.heading : type.caption, { flexShrink: 1 }]}>{value.words}</Text>
    </View>
  );
}

export function AmountBar({ macro, value, height }: { macro: Macro; value: Standing; height?: number }) {
  if (value.share == null) return null;
  return <ProgressBar value={value.share} label={`${macroInfo[macro].label}, ${value.text}`} hue={standingHue(value)} height={height} />;
}

export function MacroRow({ macro, value }: { macro: Macro; value: Standing }) {
  return (
    <View style={{ gap: space.s }}>
      <View aria-hidden={value.share != null} style={[ui.between, { flexWrap: 'wrap', columnGap: space.m }]}>
        <Text style={type.body}>{macroInfo[macro].label}</Text>
        <Amount value={value} />
      </View>
      <AmountBar macro={macro} value={value} height={space.xs} />
    </View>
  );
}
