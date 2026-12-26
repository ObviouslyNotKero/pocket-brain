import { Circle, CircleDot, Trash2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { IconButton } from '../../components/Button';
import { Problem } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { List, ListRow, Section } from '../../components/List';
import { Screen } from '../../components/Screen';
import { colors, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { Age, PlaceRow } from './Card';
import { useWeather } from './data';
import { degrees, differsFromDevice, Forecast, localClock, mainPlace, maxPlaces, parseSearchDetails, Place, searchUrl } from './logic';
import { Access, choosePlace, dropPlace, locateMe, openSettings, relocate, savePlace } from './store';
import { Range } from './strip';
import { WeatherStrip } from './WeatherStrip';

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
  const own = here ? { ...here, id: 'here' } : null;
  const cities = saved.map((r) => ({ ...r, id: r.place.id }));
  const main = mainPlace(own, cities, state.chosen);
  const f = main?.forecast ?? null;

  return (
    <Screen
      title="Weather"
      refreshing={remote.loading}
      onRefresh={() => {
        relocate(true);
        remote.refresh();
      }}
    >
      {main && f ? <Detail name={main.place.name} f={f} now={now} range={state.range} /> : null}
      {main && !f ? <EmptyState text={remote.loading ? `Loading the forecast for ${main.place.name}` : `No forecast yet for ${main.place.name}.`} /> : null}
      {!here && state.loaded ? <Locate access={state.access} locating={state.locating} failed={state.failed} /> : null}
      <Age since={since} now={now} />
      <Problem subject="the weather" text={main ? remote.error : null} />
      <Section title="Places">
        {main ? (
          <View accessibilityRole="radiogroup">
            <List>
              {own ? <Choice key="here" name={`${own.place.name}, where you are`} f={own.forecast} now={now} on={main === own} onPress={() => choosePlace('here')} /> : null}
              {cities.map((c) => (
                <View key={c.id} style={[ui.row, { gap: space.s }]}>
                  <View style={{ flex: 1 }}>
                    <Choice name={c.place.name} f={c.forecast} now={now} on={main === c} onPress={() => choosePlace(c.id)} />
                  </View>
                  <IconButton icon={Trash2} label={`Remove ${c.place.name}`} color={colors.dim} onPress={() => dropPlace(c.id)} />
                </View>
              ))}
            </List>
          </View>
        ) : (
          <EmptyState text="Cities you add show here and on Today." />
        )}
        <AddPlace count={saved.length} />
      </Section>
    </Screen>
  );
}

function Choice({ name, f, now, on, onPress }: { name: string; f: Forecast | null; now: Date; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityLabel={f ? `${name}, ${degrees(f.temp)}` : name} accessibilityState={{ checked: on }} onPress={onPress} style={({ pressed }) => [ui.row, { gap: space.m, opacity: pressed ? 0.7 : 1 }]}>
      {on ? <CircleDot size={20} color={colors.accent} /> : <Circle size={20} color={colors.faint} />}
      <View style={{ flex: 1 }}>
        <PlaceRow name={name} f={f} now={now} />
      </View>
    </Pressable>
  );
}

const rangeWords: Record<Range, string> = { short: 'Next 7 hours', medium: 'Next 15 hours', long: 'Next 2 days' };

function Detail({ name, f, now, range }: { name: string; f: Forecast; now: Date; range: Range }) {
  const words = [`High ${degrees(f.high)}`, `low ${degrees(f.low)}`, f.rain == null ? null : `${f.rain}% chance of ${f.low != null && f.low <= 2 ? 'rain or snow' : 'rain'}`].filter(Boolean).join(', ');
  return (
    <View style={{ gap: space.s }}>
      <Text style={type.heading}>{name}</Text>
      <Text style={[type.caption, { fontVariant: ['tabular-nums'] }]}>{differsFromDevice(f, now) ? `${words}. ${localClock(f, now)} there.` : words}</Text>
      <WeatherStrip f={f} now={now} range={range} height={200} />
      <Text style={type.caption}>{`${rangeWords[range]}. Tap the graph to change.`}</Text>
      <Text style={type.caption}>Marks at the top are rain or snow. More rows at the bottom mean more wind.</Text>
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
  const [note, setNote] = useState<string | null>(null);
  const full = count >= maxPlaces;

  useEffect(() => {
    const wanted = name.trim();
    if (wanted.length < 2) return;
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const found = await search(wanted);
        if (!live) return;
        setHits(found);
        setNote(found.length ? null : 'No city found with that name.');
      } catch {
        if (!live) return;
        setHits([]);
        setNote("Search needs a connection. Try again when you're online.");
      }
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [name]);

  const typeName = (text: string) => {
    setName(text);
    if (text.trim().length < 2) {
      setHits([]);
      setNote(null);
    }
  };

  const add = async (hit: Hit) => {
    const result = await savePlace(hit.place.name, hit.place.lat, hit.place.lon);
    if (result === 'duplicate') setNote(`${hit.place.name} is already saved.`);
    else if (result === 'full') setNote(limit);
    else {
      choosePlace(hit.place.id);
      typeName('');
    }
  };

  if (full) return <Text style={[type.caption, { marginTop: space.m }]}>{limit}</Text>;

  return (
    <View style={{ marginTop: space.m, gap: space.s }}>
      <Text style={type.label}>Add a city</Text>
      <View style={[ui.row, { gap: space.s }]}>
        <View style={{ flex: 1 }}>
          <Input accessibilityLabel="Search for a city" placeholder="City name" value={name} onChangeText={typeName} autoCorrect={false} returnKeyType="search" autoCapitalize="words" />
        </View>
        {name ? <IconButton icon={X} label="Clear search" color={colors.dim} onPress={() => typeName('')} /> : null}
      </View>
      {note ? <Text style={type.caption}>{note}</Text> : null}
      {hits.length ? (
        <List>
          {hits.map((hit) => (
            <ListRow key={hit.place.id} label={hit.place.name} detail={hit.where || undefined} chevron={false} accessibilityHint="Adds this city and shows it" onPress={() => add(hit)} />
          ))}
        </List>
      ) : null}
    </View>
  );
}
