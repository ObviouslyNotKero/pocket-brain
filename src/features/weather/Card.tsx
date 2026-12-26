import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { Card, Problem } from '../../components/Card';
import { List, ListRow } from '../../components/List';
import { colors, space, touch, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { useWeather } from './data';
import { SkyIcon } from './Icon';
import { ageWords, Forecast, degrees, differsFromDevice, localClock, mainPlace, rainWords } from './logic';
import { Access, locateMe, openSettings, useWeatherState } from './store';
import { WeatherStrip } from './WeatherStrip';

export function WeatherCard() {
  const router = useRouter();
  const now = new Date(useNow());
  const { state, here, saved, since, remote } = useWeather();
  const all = [...(here ? [here] : []), ...saved].map((r) => ({ ...r, id: r.place.id }));
  const main = mainPlace(all.find((r) => r.id === 'here') ?? null, all.filter((r) => r.id !== 'here'), state.chosen);
  const rest = all.filter((r) => r !== main);

  if (!main) return null;

  return (
    <Card title={main.place.name} meta={since == null ? undefined : ageWords(since, now)} onOpen={() => router.push('/weather')}>
      {main.forecast ? <WeatherStrip f={main.forecast} now={now} range={state.range} /> : <Text style={type.caption}>{remote.loading ? 'Loading the forecast' : 'No forecast yet'}</Text>}
      {rest.length ? (
        <List style={{ marginTop: space.s }}>
          {rest.map((r) => (
            <PlaceRow key={r.id} name={r.place.name} f={r.forecast} now={now} />
          ))}
        </List>
      ) : null}
      <Problem subject="the weather" text={remote.error} />
    </Card>
  );
}

export function useWeatherSetup() {
  const s = useWeatherState();
  return s.loaded && !s.here && s.places.length === 0;
}

export function WeatherSetup() {
  const s = useWeatherState();
  return <LocateRow access={s.access} locating={s.locating} failed={s.failed} />;
}

function LocateRow({ access, locating, failed }: { access: Access; locating: boolean; failed: boolean }) {
  const off = access === 'blocked' || access === 'denied';
  const detail = locating ? 'Finding you' : off ? 'Location is off. Saved places still work.' : failed ? "Couldn't find where you are. Try again." : 'Use your location to see the forecast';
  return <ListRow label="Weather" detail={detail} onPress={locating ? undefined : access === 'blocked' ? openSettings : locateMe} />;
}

export function Age({ since, now }: { since: number | null; now: Date }) {
  if (since == null) return null;
  return <Text style={[type.caption, { marginTop: space.s }]}>{ageWords(since, now)}</Text>;
}

export function PlaceRow({ name, f, now }: { name: string; f: Forecast | null; now: Date }) {
  const away = f && differsFromDevice(f, now) ? localClock(f, now) : null;
  const rain = f ? rainWords(f.rain) : null;
  return (
    <View style={[ui.row, { gap: space.m, minHeight: touch, paddingVertical: space.s }]}>
      {f ? <SkyIcon code={f.code} isDay={f.isDay} size={24} color={colors.dim} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={type.strong} numberOfLines={1}>
          {name}
        </Text>
        {away ? <Text style={type.caption}>{away} there</Text> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[type.strong, { fontVariant: ['tabular-nums'] }]}>{f ? degrees(f.temp) : '–'}</Text>
        {rain ? <Text style={type.caption}>{rain}</Text> : null}
      </View>
    </View>
  );
}
