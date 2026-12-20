import { useRouter } from 'expo-router';
import { Moon, Sunrise } from 'lucide-react-native';
import { Text } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { hues, space, type } from '../../theme';
import { useNow } from '../../useNow';
import { WeatherCard } from './BriefCards';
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
  if (state.show === 'evening') {
    return (
      <Card title="Evening debrief" icon={Moon} hue={hues.journal}>
        <Button title="Fill tonight's debrief" kind="ghost" onPress={open} />
      </Card>
    );
  }
  const weather = weatherOf(state.brief.brief);
  if (weather) {
    const link = (
      <Text accessibilityRole="link" onPress={open} style={[type.link, { marginTop: space.m, paddingVertical: space.s }]}>
        Full brief in Journal
      </Text>
    );
    return <WeatherCard section={weather} footer={link} />;
  }
  return (
    <Card title="Morning brief" icon={Sunrise} hue={hues.journal} onOpen={open}>
      <Text style={type.body} numberOfLines={8}>
        {state.brief.lines.join('\n')}
      </Text>
    </Card>
  );
}
