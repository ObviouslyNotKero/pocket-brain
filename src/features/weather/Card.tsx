import { useRouter } from 'expo-router';
import { ArrowDown, ArrowUp, CloudSun, Droplet, MapPin } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card, Problem } from '../../components/Card';
import { Fact } from '../../components/Tiles';
import { hues, space, type, ui } from '../../theme';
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

  return (
    <Card title="Weather" icon={CloudSun} hue={hues.weather} onOpen={open}>
      {here && f ? <Now caption={`${here.here.name}, ${skyFor(f.code, f.isDay).label}`} f={f} /> : null}
      {here && !f ? <Text style={type.dim}>{remote.loading ? `Loading ${here.here.name}` : `No forecast yet for ${here.here.name}`}</Text> : null}
      {!here && state.loaded ? <Locate access={state.access} locating={state.locating} failed={state.failed} /> : null}
      {saved.length ? (
        <View style={{ marginTop: here || !state.loaded ? space.m : 0, gap: space.s }}>
          {saved.map(({ place, forecast }) => (
            <PlaceRow key={place.id} name={place.name} f={forecast} now={now} />
          ))}
        </View>
      ) : null}
      <Age since={since} now={now} />
      <Problem text={hasAny ? remote.error : null} />
    </Card>
  );
}

export function Age({ since, now }: { since: number | null; now: Date }) {
  if (since == null) return null;
  return <Text style={[type.dim, { marginTop: space.s }]}>{ageWords(since, now)}</Text>;
}

export function Locate({ access, locating, failed }: { access: Access; locating: boolean; failed: boolean }) {
  if (access === 'blocked' || access === 'denied') {
    return (
      <View style={{ gap: space.m }}>
        <Text style={type.dim}>Location is off. Turn it on in your phone settings to see weather where you are. Saved places still work.</Text>
        <Button title={access === 'blocked' ? 'Open settings' : 'Use my location'} kind="ghost" icon={MapPin} onPress={access === 'blocked' ? openSettings : locateMe} />
      </View>
    );
  }
  return (
    <View style={{ gap: space.m }}>
      <Text style={type.dim}>{failed ? "Couldn't find where you are. Try again." : 'See the weather where you are.'}</Text>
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
          <Text style={type.dim}>{caption}</Text>
        </View>
        <SkyIcon code={f.code} isDay={f.isDay} size={56} color={hues.weather} />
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
  return (
    <View style={[ui.tile, ui.row, { gap: space.m }]}>
      {f ? <SkyIcon code={f.code} isDay={f.isDay} size={24} color={hues.weather} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={type.strong} numberOfLines={1}>
          {name}
        </Text>
        {away ? <Text style={type.dim}>{away} there</Text> : null}
      </View>
      {f ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={type.num}>{degrees(f.temp)}</Text>
          {rainWords(f.rain) ? <Text style={type.dim}>{rainWords(f.rain)}</Text> : null}
        </View>
      ) : (
        <Text style={type.dim}>No data</Text>
      )}
    </View>
  );
}
