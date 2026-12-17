import { useRouter } from 'expo-router';
import { Moon, Sunrise } from 'lucide-react-native';
import { Text } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { hues, type } from '../../theme';
import { useNow } from '../../useNow';
import { cardState } from './logic';
import { useJournal } from './useJournal';

export function DebriefCard() {
  const { source, remote, journal } = useJournal();
  const router = useRouter();
  const now = useNow();
  if (source.status !== 'ready' || (!remote.data && !remote.error)) return null;
  const state = cardState(journal, new Date(now));
  if (!state) return null;
  const open = () => router.push('/journal');
  if (state.show === 'evening') {
    return (
      <Card title="Evening debrief" icon={Moon} hue={hues.journal}>
        <Button title="Fill tonight's debrief" kind="ghost" onPress={open} />
      </Card>
    );
  }
  return (
    <Card title="Morning brief" icon={Sunrise} hue={hues.journal} onOpen={open}>
      <Text style={type.body} numberOfLines={8}>
        {state.brief.lines.join('\n')}
      </Text>
    </Card>
  );
}
