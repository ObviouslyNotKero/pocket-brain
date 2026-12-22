import { useRouter } from 'expo-router';
import { ArrowDown, ArrowUp, Droplet, MapPin } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card, Problem } from '../../components/Card';
import { List, ListRow } from '../../components/List';
import { Metric } from '../../components/Metric';
import { Fact } from '../../components/Tiles';
import { colors, space, touch, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { useWeather } from './data';
import { SkyIcon } from './Icon';
import { ageWords, Forecast, degrees, differsFromDevice, localClock, rainWords, skyFor } from './logic';
import { Access, locateMe, openSettings } from './store';

export function WeatherCard() {
  const router = useRouter();
  const now = new Date(useNow());
  const { state, here, saved, since, remote } = useWeather();
  const open = () => router.push('/weather');
  const hasAny = !!here || saved.length > 0;
  const f = here?.forecast ?? null;

  if (!hasAny) {
    if (!state.loaded) return null;
    return (
      <View style={{ marginBottom: space.m }}>
        <LocateRow access={state.access} locating={state.locating} failed={state.failed} />
      </View>
    );
  }

  return (
    <Card title="Weather" meta={since == null ? undefined : ageWords(since, now)} onOpen={open}>
      {here && f ? <Glance name={here.here.name} f={f} /> : null}
      {here && !f ? <Text style={type.caption}>{remote.loading ? `Loading ${here.here.name}` : `No forecast yet for ${here.here.name}`}</Text> : null}
      {!here && state.loaded ? <LocateRow access={state.access} locating={state.locating} failed={state.failed} /> : null}
      {saved.length ? (
        <List style={{ marginTop: here ? space.s : 0 }}>
          {saved.map(({ place, forecast }) => (
            <PlaceRow key={place.id} name={place.name} f={forecast} now={now} />
          ))}
        </List>
      ) : null}
      <Problem text={remote.error} />
    </Card>
  );
}

function LocateRow({ access, locating, failed }: { access: Access; locating: boolean; failed: boolean }) {
  const off = access === 'blocked' || access === 'denied';
  const detail = locating ? 'Finding you' : off ? 'Location is off. Saved places still work.' : failed ? "Couldn't find where you are. Try again." : 'Use your location to see the forecast';
  return <ListRow label="Weather" detail={detail} onPress={locating ? undefined : access === 'blocked' ? openSettings : locateMe} />;
}

function Glance({ name, f }: { name: string; f: Forecast }) {
  const sky = skyFor(f.code, f.isDay).label;
  const rain = rainWords(f.rain);
  return (
    <View style={[ui.row, { gap: space.m }]}>
      <Metric value={degrees(f.temp)} compare={`${name}, ${sky}`} style={{ flex: 1 }} />
      <View style={{ alignItems: 'flex-end', gap: space.xs }}>
        <SkyIcon code={f.code} isDay={f.isDay} size={24} color={colors.dim} />
        <Text style={[type.caption, { fontVariant: ['tabular-nums'] }]}>{`High ${degrees(f.high)}, low ${degrees(f.low)}`}</Text>
        {rain ? <Text style={type.caption}>{rain}</Text> : null}
      </View>
    </View>
  );
}

export function Age({ since, now }: { since: number | null; now: Date }) {
  if (since == null) return null;
  return <Text style={[type.caption, { marginTop: space.s }]}>{ageWords(since, now)}</Text>;
}

export function Locate({ access, locating, failed }: { access: Access; locating: boolean; failed: boolean }) {
  if (access === 'blocked' || access === 'denied') {
    return (
      <View style={{ gap: space.m }}>
        <Text style={type.caption}>Location is off. Turn it on in your phone settings to see weather where you are. Saved places still work.</Text>
        <Button title={access === 'blocked' ? 'Open settings' : 'Use my location'} kind="ghost" icon={MapPin} onPress={access === 'blocked' ? openSettings : locateMe} />
      </View>
    );
  }
  return (
    <View style={{ gap: space.m }}>
      <Text style={type.caption}>{failed ? "Couldn't find where you are. Try again." : 'See the weather where you are.'}</Text>
      <Button title={locating ? 'Finding you' : 'Use my location'} kind="ghost" icon={MapPin} disabled={locating} onPress={locateMe} />
    </View>
  );
}

export function Now({ caption, f }: { caption: string; f: Forecast }) {
  const rain = rainWords(f.rain);
  return (
    <View>
      <View style={[ui.row, { gap: space.m }]}>
        <View style={{ flex: 1 }}>
          <Text style={type.display}>{degrees(f.temp)}</Text>
          <Text style={type.caption}>{caption}</Text>
        </View>
        <SkyIcon code={f.code} isDay={f.isDay} size={56} color={colors.dim} />
      </View>
      <View style={[ui.wrap, { marginTop: space.m }]}>
        <Fact icon={ArrowUp} text={`High ${degrees(f.high)}`} />
        <Fact icon={ArrowDown} text={`Low ${degrees(f.low)}`} />
        {rain ? <Fact icon={Droplet} text={rain} /> : null}
      </View>
    </View>
  );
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
