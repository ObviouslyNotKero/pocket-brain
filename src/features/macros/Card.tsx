import { useRouter } from 'expo-router';
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { Card, Problem, Waiting } from '../../components/Card';
import { ProgressBar } from '../../components/Charts';
import { Metric } from '../../components/Metric';
import { ymd } from '../../dates';
import { SetupRow } from '../../screens/SetupRow';
import { colors, space, type } from '../../theme';
import { useNow } from '../../useNow';
import { Amount } from './Amount';
import { useMacros } from './data';
import { dayEntries, macroInfo, standing, totalOf } from './logic';

export function MacrosCard({ half, full }: { half?: StyleProp<ViewStyle>; full?: StyleProp<ViewStyle> }) {
  const router = useRouter();
  const now = useNow();
  const { source, remote, pending } = useMacros();
  const { data } = remote;
  const eaten = totalOf(dayEntries(data?.log ?? [], pending, ymd(new Date(now))).map((x) => x.entry));
  const kcal = standing('kcal', eaten.kcal, data?.targets.kcal ?? null);
  const protein = standing('protein_g', eaten.protein_g, data?.targets.protein_g ?? null);

  if (source.status !== 'ready') {
    return (
      <View style={full}>
        <SetupRow source={source} link="macros" label="Food" file="Food sheet" />
        <Waiting count={pending.length} error={pending.find((p) => p.error)?.error} />
      </View>
    );
  }

  return (
    <Card title="Food" style={data ? half : full} onOpen={() => router.push('/food')}>
      {data ? (
        <View style={{ gap: space.s }}>
          <View importantForAccessibility={kcal.share == null ? 'auto' : 'no-hide-descendants'}>
            {kcal.number ? (
              <Metric value={kcal.number} compare={kcal.words} tone={kcal.state === 'over' ? 'danger' : 'default'} />
            ) : (
              <Text style={type.strong}>{kcal.words}</Text>
            )}
          </View>
          {kcal.share == null ? null : <ProgressBar value={kcal.share} label={`${macroInfo.kcal.label}, ${kcal.text}`} hue={kcal.state === 'over' ? colors.danger : colors.accent} />}
          <View style={{ gap: space.xs }}>
            <Text style={type.caption}>{macroInfo.protein_g.label}</Text>
            <Amount value={protein} />
          </View>
        </View>
      ) : remote.error ? null : (
        <Text style={type.caption}>Loading your food log</Text>
      )}
      <Problem subject="your Food sheet" text={remote.error} />
      <Waiting count={pending.length} error={pending.find((p) => p.error)?.error} />
    </Card>
  );
}
