import { useEffect, useState } from 'react';
import { AppState, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Problem } from '../../components/Card';
import { ListRow, Section } from '../../components/List';
import { useRemote } from '../../lib/remote';
import { useApp } from '../../state';
import { colors, space, touch, type, ui } from '../../theme';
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

function Row({ e, now, soon }: { e: CalEvent; now: number; soon: string | null }) {
  const p = phase(e, now);
  const live = p === 'now';
  const { fontScale } = useWindowDimensions();
  return (
    <View style={[ui.row, { gap: space.m, minHeight: touch, paddingVertical: space.xs }]}>
      <Text style={[type.caption, { width: 72 * Math.max(1, fontScale), fontVariant: ['tabular-nums'] }, live ? { color: colors.accent } : null]}>{e.allDay ? 'All day' : clock(e.start)}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[type.strong, p === 'done' ? { color: colors.dim } : null]} numberOfLines={2}>
          {e.title}
        </Text>
        {e.location ? (
          <Text style={type.caption} numberOfLines={1}>
            {e.location}
          </Text>
        ) : null}
      </View>
      {live ? <Text style={[type.label, { color: colors.accent }]}>Now</Text> : soon ? <Text style={type.label}>{soon}</Text> : null}
    </View>
  );
}

export function useCalendarReady() {
  const { account, settings, access } = useApp();
  return !!account && settings.calendar && access.calendar;
}

export function CalendarSetup() {
  const { account, settings, access, signIn, allow, setSettings } = useApp();
  const connect = async () => {
    if (!account) await signIn();
    if (!(await allow('calendar'))) return;
    setSettings({ ...settings, calendar: true });
  };
  const detail = !account ? "Sign in with Google to see today's events" : !access.calendar ? "Allow Google access to see today's events" : "Turn it on to see today's events";
  return <ListRow label="Calendar" detail={detail} onPress={connect} chevron={false} />;
}

export function CalendarCard() {
  const ready = useCalendarReady();
  const now = useToday();
  const [expanded, setExpanded] = useState(false);
  const day = dayKey(new Date(now));
  const { data, error } = useRemote<CalEvent[]>(ready ? `calendar.${day}` : null, () => fetchToday(new Date(now)));

  if (!ready) return null;

  const events = data ?? [];
  const { allDay, timed, over } = split(events, now, limit, expanded);
  const soon = nextLabel(events, now);

  return (
    <Section title="Calendar">
      {data == null && !error ? <Text style={type.caption}>Loading your calendar</Text> : null}
      {data != null && events.length === 0 ? <Text style={type.caption}>Nothing on your calendar today.</Text> : null}
      {[...allDay, ...timed].map((e) => (
        <Row key={eventKey(e)} e={e} now={now} soon={soon?.key === eventKey(e) ? soon.text : null} />
      ))}
      {over > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => setExpanded(!expanded)} style={({ pressed }) => ({ minHeight: touch, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
          <Text style={type.link}>{expanded ? 'Show less' : `Show ${over} more`}</Text>
        </Pressable>
      ) : null}
      <Problem subject="your calendar" text={error} />
    </Section>
  );
}
