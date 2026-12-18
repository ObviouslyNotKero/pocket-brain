import { CalendarDays } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AppState, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card, Problem } from '../../components/Card';
import { Tag } from '../../components/Tiles';
import { useRemote } from '../../lib/remote';
import { useApp } from '../../state';
import { colors, hues, radius, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { fetchToday } from './fetch';
import { CalEvent, clock, dayKey, eventKey, nextLabel, phase, split } from './logic';

const limit = 6;

function useToday(): number {
  const ticked = useNow(30000);
  const [resumed, setResumed] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setResumed(Date.now());
    });
    return () => sub.remove();
  }, []);
  return Math.max(ticked, resumed);
}

const Dot = ({ color }: { color: string | null }) => (
  <View style={{ width: 8, height: 8, borderRadius: radius.pill, backgroundColor: color ?? colors.dim }} />
);

function Row({ e, now, soon }: { e: CalEvent; now: number; soon: string | null }) {
  const p = phase(e, now);
  const live = p === 'now';
  const { fontScale } = useWindowDimensions();
  return (
    <View style={[ui.row, { gap: space.m, minHeight: 48, paddingVertical: space.xs }]}>
      <Text style={[type.dim, { width: 72 * Math.max(1, fontScale), fontVariant: ['tabular-nums'] }, live ? { color: colors.accent } : null]}>{clock(e.start)}</Text>
      <Dot color={p === 'done' ? colors.bar : e.color} />
      <View style={{ flex: 1 }}>
        <Text style={[type.strong, p === 'done' ? { color: colors.dim } : null]} numberOfLines={2}>
          {e.title}
        </Text>
        {e.location ? (
          <Text style={type.dim} numberOfLines={1}>
            {e.location}
          </Text>
        ) : null}
      </View>
      {live ? <Tag text="Now" /> : soon ? <Text style={type.label}>{soon}</Text> : null}
    </View>
  );
}

export function CalendarCard() {
  const { account, settings, access, signIn, allow, setSettings } = useApp();
  const now = useToday();
  const [expanded, setExpanded] = useState(false);
  const ready = !!account && settings.calendar && access.calendar;
  const day = dayKey(new Date(now));
  const { data, error } = useRemote<CalEvent[]>(ready ? `calendar.${day}` : null, () => fetchToday(new Date(now)));

  const connect = async () => {
    if (!account) await signIn();
    if (!(await allow('calendar'))) return;
    setSettings({ ...settings, calendar: true });
  };

  if (!ready) {
    const text = !account ? "Sign in with Google to see today's events." : !access.calendar ? "Allow Google access to see today's events." : "Turn on your calendar to see today's events.";
    const title = !account ? 'Sign in' : !access.calendar ? 'Allow access' : 'Show my calendar';
    return (
      <Card title="Calendar" icon={CalendarDays} hue={hues.calendar}>
        <Text style={[type.dim, { marginBottom: space.m }]}>{text}</Text>
        <Button title={title} kind="ghost" onPress={connect} />
      </Card>
    );
  }

  const events = data ?? [];
  const { allDay, timed, over } = split(events, now, limit, expanded);
  const soon = nextLabel(events, now);

  return (
    <Card title="Calendar" icon={CalendarDays} hue={hues.calendar}>
      {data == null && !error ? <Text style={type.dim}>Loading your calendar.</Text> : null}
      {data != null && events.length === 0 ? <Text style={type.dim}>Nothing on your calendar today.</Text> : null}
      {allDay.length > 0 ? (
        <View style={[ui.wrap, { marginBottom: timed.length > 0 ? space.s : 0 }]}>
          {allDay.map((e) => (
            <View key={eventKey(e)} style={[ui.row, { gap: space.s, backgroundColor: colors.raised, borderRadius: radius.pill, paddingHorizontal: space.m, minHeight: 32, maxWidth: '100%' }]}>
              <Dot color={e.color} />
              <Text style={[type.label, { color: colors.text, flexShrink: 1 }]} numberOfLines={1}>
                {e.title}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {timed.map((e) => (
        <Row key={eventKey(e)} e={e} now={now} soon={soon?.key === eventKey(e) ? soon.text : null} />
      ))}
      {over > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => setExpanded(!expanded)} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
          <Text style={type.link}>{expanded ? 'Show less' : `Show all (${over} more)`}</Text>
        </Pressable>
      ) : null}
      <Problem text={error} />
    </Card>
  );
}
