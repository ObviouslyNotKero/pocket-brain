import { useRouter } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { space, touch, type } from '../../theme';
import { ymd } from '../../dates';
import { useNow } from '../../useNow';
import { weatherOf } from './briefs';
import { cardState } from './logic';
import { useBriefs } from './useBriefs';
import { useJournal } from './useJournal';

export function DebriefCard() {
  const { source, remote, journal } = useJournal();
  const briefs = useBriefs();
  const router = useRouter();
  const now = useNow();
  const journalReady = source.status === 'ready' && (!!remote.data || !!remote.error);
  const briefsReady = briefs.list !== null && (!!briefs.remote.data || !!briefs.remote.error);
  if (!journalReady && !briefsReady) return null;
  const state = cardState(journalReady ? journal : null, new Date(now), briefsReady ? briefs.list : null);
  if (!state) return null;
  const open = () => router.push('/journal');
  const openBrief = () => router.push({ pathname: '/journal', params: { brief: ymd(new Date(now)) } });
  if (state.show === 'evening') {
    return (
      <Card title="Evening debrief">
        <Button title="Write tonight's debrief" kind="ghost" onPress={open} />
      </Card>
    );
  }
  const weather = weatherOf(state.brief.brief);
  if (weather) {
    const [first, ...rest] = weather.lines;
    return (
      <Card title="Morning brief">
        {first ? (
          <Text selectable style={type.strong}>
            {first.text}
          </Text>
        ) : null}
        {rest.map((line, i) => (
          <Text key={i} selectable style={[type.caption, { marginTop: space.xs }]}>
            {line.text}
          </Text>
        ))}
        <Pressable accessibilityRole="link" onPress={openBrief} style={({ pressed }) => ({ minHeight: touch, justifyContent: 'center', marginTop: space.xs, opacity: pressed ? 0.7 : 1 })}>
          <Text style={type.link}>Full brief in Journal</Text>
        </Pressable>
      </Card>
    );
  }
  return (
    <Card title="Morning brief" onOpen={openBrief}>
      <Text style={type.body} numberOfLines={8}>
        {state.brief.lines.join('\n')}
      </Text>
    </Card>
  );
}
