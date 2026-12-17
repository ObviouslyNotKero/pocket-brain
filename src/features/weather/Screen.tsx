import { MapPin, Plus, Search, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, IconButton } from '../../components/Button';
import { Card, Problem } from '../../components/Card';
import { Input } from '../../components/Input';
import { Screen } from '../../components/Screen';
import { colors, hues, radius, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { PlaceRow } from './Card';
import { useWeather } from './data';
import { SkyIcon } from './Icon';
import { Forecast, Place, degrees, differsFromDevice, hourLabel, localClock, maxPlaces, nextHours, parseSearchDetails, rainWords, searchUrl, skyFor } from './logic';
import { dropPlace, openSettings, savePlace, useMyLocation } from './store';

type Hit = { place: Place; where: string };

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
  const { state, here, saved, remote } = useWeather();
  const f = here?.forecast ?? null;

  return (
    <Screen title="Weather" refreshing={remote.loading} onRefresh={remote.refresh}>
      <Card title={here ? here.here.name : 'Here'} icon={MapPin} hue={hues.weather}>
        {f ? <Detail f={f} now={now} /> : null}
        {!here && state.loaded ? <Access access={state.access} locating={state.locating} failed={state.failed} /> : null}
        {here && !f ? <Text style={type.dim}>{remote.loading ? 'Loading' : 'No forecast yet.'}</Text> : null}
        <Problem text={here || saved.length ? remote.error : null} />
      </Card>
      <Card title="Saved places" icon={MapPin} hue={hues.weather}>
        {saved.length === 0 ? <Text style={[type.dim, { marginBottom: space.m }]}>Add a city to see its weather here and on Today.</Text> : null}
        <View style={{ gap: space.s, marginBottom: saved.length ? space.m : 0 }}>
          {saved.map(({ place, forecast }) => (
            <View key={place.id} style={[ui.row, { gap: space.s }]}>
              <View style={{ flex: 1 }}>
                <PlaceRow name={place.name} f={forecast} now={now} />
              </View>
              <IconButton icon={Trash2} label={`Remove ${place.name}`} color={colors.danger} filled onPress={() => dropPlace(place.id)} />
            </View>
          ))}
        </View>
        <AddPlace count={saved.length} />
      </Card>
    </Screen>
  );
}

function Access({ access, locating, failed }: { access: string; locating: boolean; failed: boolean }) {
  const off = access === 'blocked' || access === 'denied';
  return (
    <View style={{ gap: space.m }}>
      <Text style={type.dim}>
        {off ? 'Location is off. Turn it on in your phone settings to see weather where you are. Saved places still work.' : failed ? "Couldn't find where you are. Try again." : 'See the weather where you are.'}
      </Text>
      <Button title={access === 'blocked' ? 'Open settings' : locating ? 'Finding you' : 'Use my location'} kind="ghost" icon={MapPin} disabled={locating} onPress={access === 'blocked' ? openSettings : useMyLocation} />
    </View>
  );
}

function Detail({ f, now }: { f: Forecast; now: Date }) {
  const sky = skyFor(f.code, f.isDay);
  const hours = nextHours(f, now);
  return (
    <View>
      <View style={[ui.row, { gap: space.l }]}>
        <View style={{ flex: 1 }}>
          <Text style={type.display}>{degrees(f.temp)}</Text>
          <Text style={type.dim}>{sky.label}</Text>
          <Text style={type.dim}>{[`High ${degrees(f.high)}`, `Low ${degrees(f.low)}`, rainWords(f.rain)].filter(Boolean).join('  ')}</Text>
        </View>
        <SkyIcon code={f.code} isDay={f.isDay} size={48} color={hues.weather} />
      </View>
      {differsFromDevice(f, now) ? <Text style={type.dim}>{localClock(f, now)} there</Text> : null}
      {hours.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space.l }} contentContainerStyle={{ gap: space.s }}>
          {hours.map((h) => (
            <View key={h.time} style={[ui.tile, { alignItems: 'center', minWidth: 64, borderRadius: radius.tile }]}>
              <Text style={type.label}>{hourLabel(h)}</Text>
              <Text style={[type.strong, { marginVertical: space.xs }]}>{degrees(h.temp)}</Text>
              <Text style={type.label}>{h.rain == null ? '–' : `${h.rain}%`}</Text>
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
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
      setNote('Search needs a connection. Try again when you are online.');
    } finally {
      setBusy(false);
    }
  };

  const add = async (hit: Hit) => {
    const result = await savePlace(hit.place.name, hit.place.lat, hit.place.lon);
    if (result === 'duplicate') setNote(`${hit.place.name} is already saved.`);
    else if (result === 'full') setNote(`You can save up to ${maxPlaces} places.`);
    else {
      setHits([]);
      setName('');
      setNote(null);
    }
  };

  if (full) return <Text style={type.dim}>You have saved the most places you can ({maxPlaces}). Remove one to add another.</Text>;

  return (
    <View>
      <View style={[ui.row, { gap: space.s }]}>
        <View style={{ flex: 1 }}>
          <Input placeholder="Search for a city" value={name} onChangeText={setName} onSubmitEditing={go} returnKeyType="search" autoCapitalize="words" />
        </View>
        <IconButton icon={Search} label="Search" filled disabled={busy || !name.trim()} onPress={go} />
      </View>
      {note ? <Text style={[type.dim, { marginTop: space.s }]}>{note}</Text> : null}
      <View style={{ gap: space.s, marginTop: hits.length ? space.m : 0 }}>
        {hits.map((hit) => (
          <View key={hit.place.id} style={[ui.tile, ui.row, { gap: space.m }]}>
            <View style={{ flex: 1 }}>
              <Text style={type.strong}>{hit.place.name}</Text>
              {hit.where ? <Text style={type.dim}>{hit.where}</Text> : null}
            </View>
            <IconButton icon={Plus} label={`Add ${hit.place.name}`} onPress={() => add(hit)} />
          </View>
        ))}
      </View>
    </View>
  );
}
