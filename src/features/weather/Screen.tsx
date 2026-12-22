import { Plus, Search, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { IconButton } from '../../components/Button';
import { Problem } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { List, Section } from '../../components/List';
import { Metric } from '../../components/Metric';
import { Screen } from '../../components/Screen';
import { colors, space, touch, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { Age, PlaceRow } from './Card';
import { useWeather } from './data';
import { SkyIcon } from './Icon';
import { Forecast, Place, degrees, differsFromDevice, hourLabel, localClock, maxPlaces, nextHours, parseSearchDetails, searchUrl, skyFor } from './logic';
import { Access, dropPlace, locateMe, openSettings, relocate, savePlace } from './store';

type Hit = { place: Place; where: string };

const limit = `You can save up to ${maxPlaces} places. Remove one to add another.`;

async function search(name: string): Promise<Hit[]> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 10000);
  try {
    const res = await fetch(searchUrl(name), { signal: ctl.signal });
    if (!res.ok) throw new Error(`search said ${res.status}`);
    return parseSearchDetails(await res.json());
  } finally {
    clearTimeout(timer);
  }
}

export function WeatherScreen() {
  const now = new Date(useNow());
  const { state, here, saved, since, remote } = useWeather();
  const f = here?.forecast ?? null;

  return (
    <Screen
      title="Weather"
      refreshing={remote.loading}
      onRefresh={() => {
        relocate(true);
        remote.refresh();
      }}
    >
      {here && f ? <Detail name={here.here.name} f={f} now={now} since={since} /> : null}
      {here && !f ? <EmptyState text={remote.loading ? `Loading the forecast for ${here.here.name}` : `No forecast yet for ${here.here.name}.`} /> : null}
      {!here && state.loaded ? <Locate access={state.access} locating={state.locating} failed={state.failed} /> : null}
      {here && f ? null : <Age since={since} now={now} />}
      <Problem subject="the weather" text={here || saved.length ? remote.error : null} />
      <Section title="Saved places">
        {saved.length === 0 ? (
          <EmptyState text="Cities you add show here and on Today." />
        ) : (
          <List>
            {saved.map(({ place, forecast }) => (
              <View key={place.id} style={[ui.row, { gap: space.s }]}>
                <View style={{ flex: 1 }}>
                  <PlaceRow name={place.name} f={forecast} now={now} />
                </View>
                <IconButton icon={Trash2} label={`Remove ${place.name}`} color={colors.dim} onPress={() => dropPlace(place.id)} />
              </View>
            ))}
          </List>
        )}
        <AddPlace count={saved.length} />
      </Section>
    </Screen>
  );
}

function Detail({ name, f, now, since }: { name: string; f: Forecast; now: Date; since: number | null }) {
  const sky = skyFor(f.code, f.isDay).label;
  const hours = nextHours(f, now);
  const range = [`High ${degrees(f.high)}`, `low ${degrees(f.low)}`, f.rain == null ? null : `rain ${f.rain}%`].filter(Boolean).join(', ');
  return (
    <View>
      <View style={[ui.row, { gap: space.m }]}>
        <Metric size="display" label={name} value={degrees(f.temp)} compare={differsFromDevice(f, now) ? `${sky}, ${localClock(f, now)} there` : sky} style={{ flex: 1 }} />
        <SkyIcon code={f.code} isDay={f.isDay} size={24} color={colors.dim} />
      </View>
      <Text style={[type.caption, { marginTop: space.s, fontVariant: ['tabular-nums'] }]}>{range}</Text>
      <Age since={since} now={now} />
      {hours.length ? (
        <Section title={`Next ${hours.length} hours`}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.m }} contentContainerStyle={{ gap: space.s, paddingHorizontal: space.m }}>
            {hours.map((h, i) => {
              const when = i === 0 ? 'Now' : hourLabel(h);
              const rain = h.rain == null ? '–' : `${h.rain}%`;
              return (
                <View key={h.time} accessible accessibilityLabel={`${when}, ${degrees(h.temp)}, rain ${rain}`} style={{ minWidth: touch, alignItems: 'center', gap: space.xs }}>
                  <Text style={[type.small, i === 0 ? { color: colors.text } : null]}>{when}</Text>
                  <Text style={[type.strong, { fontVariant: ['tabular-nums'] }]}>{degrees(h.temp)}</Text>
                  <Text style={[type.small, { fontVariant: ['tabular-nums'] }]}>{rain}</Text>
                </View>
              );
            })}
          </ScrollView>
        </Section>
      ) : null}
    </View>
  );
}

function Locate({ access, locating, failed }: { access: Access; locating: boolean; failed: boolean }) {
  if (access === 'blocked' || access === 'denied') {
    const blocked = access === 'blocked';
    return <EmptyState text="Location is off. Turn it on in phone settings to see the weather here. Saved places still work." action={{ title: blocked ? 'Open settings' : 'Use my location', onPress: blocked ? openSettings : locateMe, primary: !blocked }} />;
  }
  if (locating) return <EmptyState text="Finding where you are" />;
  return <EmptyState text={failed ? "Couldn't find where you are. Try again." : 'The forecast for where you are shows here.'} action={{ title: 'Use my location', onPress: locateMe, primary: true }} />;
}

function AddPlace({ count }: { count: number }) {
  const [name, setName] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const full = count >= maxPlaces;

  const go = async () => {
    if (!name.trim()) return;
    setBusy(true);
    setNote(null);
    try {
      const found = await search(name);
      setHits(found);
      if (!found.length) setNote('No city found with that name.');
    } catch {
      setHits([]);
      setNote("Search needs a connection. Try again when you're online.");
    } finally {
      setBusy(false);
    }
  };

  const add = async (hit: Hit) => {
    const result = await savePlace(hit.place.name, hit.place.lat, hit.place.lon);
    if (result === 'duplicate') setNote(`${hit.place.name} is already saved.`);
    else if (result === 'full') setNote(limit);
    else {
      setHits([]);
      setName('');
      setNote(null);
    }
  };

  if (full) return <Text style={[type.caption, { marginTop: space.m }]}>{limit}</Text>;

  return (
    <View style={{ marginTop: space.m, gap: space.s }}>
      <Text style={type.label}>Add a city</Text>
      <View style={[ui.row, { gap: space.s }]}>
        <View style={{ flex: 1 }}>
          <Input accessibilityLabel="Search for a city" placeholder="City name" value={name} onChangeText={setName} onSubmitEditing={go} returnKeyType="search" autoCapitalize="words" />
        </View>
        <IconButton icon={Search} label="Search" filled disabled={busy || !name.trim()} onPress={go} />
      </View>
      {note ? <Text style={type.caption}>{note}</Text> : null}
      {hits.length ? (
        <List>
          {hits.map((hit) => (
            <View key={hit.place.id} style={[ui.row, { gap: space.m, minHeight: touch, paddingVertical: space.s }]}>
              <View style={{ flex: 1 }}>
                <Text style={type.strong}>{hit.place.name}</Text>
                {hit.where ? <Text style={type.caption}>{hit.where}</Text> : null}
              </View>
              <IconButton icon={Plus} label={`Add ${hit.place.name}`} color={colors.accent} onPress={() => add(hit)} />
            </View>
          ))}
        </List>
      ) : null}
    </View>
  );
}
