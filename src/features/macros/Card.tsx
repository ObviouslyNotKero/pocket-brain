import { useRouter } from 'expo-router';
import { Apple } from 'lucide-react-native';
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { Card, Problem, Waiting } from '../../components/Card';
import { ymd } from '../../dates';
import { ConnectPrompt } from '../../source';
import { hues, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { Amount, AmountBar } from './Amount';
import { useMacros } from './data';
import { dayEntries, macroInfo, standing, totalOf } from './logic';

export function MacrosCard({ style }: { style?: StyleProp<ViewStyle> }) {
  const router = useRouter();
  const now = useNow();
  const { source, remote, pending } = useMacros();
  const { data } = remote;
  const eaten = totalOf(dayEntries(data?.log ?? [], pending, ymd(new Date(now))).map((x) => x.entry));
  const kcal = standing('kcal', eaten.kcal, data?.targets.kcal ?? null);
  const protein = standing('protein_g', eaten.protein_g, data?.targets.protein_g ?? null);

  return (
    <Card title="Food" icon={Apple} hue={hues.food} style={style} onOpen={() => router.push('/food')}>
      {source.status !== 'ready' ? (
        <ConnectPrompt source={source} link="macros" what="see what is left today" />
      ) : data ? (
        <View style={{ gap: space.s }}>
          <View aria-hidden={kcal.share != null}>
            <Amount value={kcal} big />
          </View>
          <AmountBar macro="kcal" value={kcal} />
          <View style={[ui.between, { flexWrap: 'wrap', columnGap: space.m }]}>
            <Text style={type.dim}>{macroInfo.protein_g.label}</Text>
            <Amount value={protein} />
          </View>
        </View>
      ) : remote.error ? null : (
        <Text style={type.dim}>Loading your food log</Text>
      )}
      <Problem text={remote.error} />
      <Waiting count={pending.length} error={pending.find((p) => p.error)?.error} />
    </Card>
  );
}
