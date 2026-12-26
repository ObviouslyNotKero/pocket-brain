import { addPlace, cleanPlaces, forecastUrl, makePlace, maxPlaces, nextHours, parseForecasts, parseSearchDetails, skyFor, localClock, differsFromDevice, rainWords, degrees } from '../logic';

const hoursFor = (start: string, n: number) => {
  const base = new Date(`${start}:00:00Z`).getTime();
  return Array.from({ length: n }, (_, i) => new Date(base + i * 3600000).toISOString().slice(0, 16));
};

const raw = (over: Record<string, unknown> = {}) => {
  const time = hoursFor('2026-03-10T00', 48);
  return {
    timezone: 'Europe/Paris',
    utc_offset_seconds: 3600,
    current: { time: '2026-03-10T22:15', temperature_2m: 7.6, weather_code: 61, is_day: 0 },
    daily: { time: ['2026-03-10', '2026-03-11'], temperature_2m_max: [11.4, 12], temperature_2m_min: [3.5, 4], precipitation_probability_max: [60, 20] },
    hourly: { time, temperature_2m: time.map((_, i) => i), precipitation_probability: time.map((_, i) => i * 2) },
    ...over,
  };
};

describe('parseForecasts', () => {
  it('parses a single place sent as an object', () => {
    const [f] = parseForecasts(raw());
    expect(f).toMatchObject({ tz: 'Europe/Paris', temp: 7.6, code: 61, isDay: false, high: 11.4, low: 3.5, rain: 60, today: '2026-03-10' });
    expect(f?.hours).toHaveLength(48);
  });

  it('parses many places sent as an array and keeps their order', () => {
    const list = parseForecasts([raw(), raw({ timezone: 'Asia/Tokyo', utc_offset_seconds: 32400 })]);
    expect(list.map((f) => f?.tz)).toEqual(['Europe/Paris', 'Asia/Tokyo']);
  });

  it('turns a broken place into null without losing the others', () => {
    const list = parseForecasts([raw(), { error: true }, null, raw({ current: { temperature_2m: 'hot' } })]);
    expect(list.map((f) => f !== null)).toEqual([true, false, false, false]);
  });

  it('survives garbage', () => {
    expect(parseForecasts(null)).toEqual([null]);
    expect(parseForecasts('x')).toEqual([null]);
    expect(parseForecasts({ reason: 'Too many requests', error: true })).toEqual([null]);
  });

  it('tolerates missing daily and hourly parts and bad values', () => {
    const [f] = parseForecasts(raw({ daily: undefined, hourly: { time: ['2026-03-10T00:00', 5], temperature_2m: [1, 2], precipitation_probability: [null] } }));
    expect(f).toMatchObject({ high: null, low: null, rain: null });
    expect(f?.hours).toEqual([{ time: '2026-03-10T00:00', temp: 1, rain: null, wet: null, snow: false, wind: null, cloud: null, isDay: true }]);
  });

  it('clamps rain chance', () => {
    const [f] = parseForecasts(raw({ daily: { time: ['2026-03-10'], precipitation_probability_max: [140] } }));
    expect(f?.rain).toBe(100);
  });

  it('picks the daily entry for the place local date', () => {
    const [f] = parseForecasts(raw({ current: { time: '2026-03-11T01:00', temperature_2m: 1, weather_code: 0, is_day: 0 } }));
    expect(f).toMatchObject({ high: 12, low: 4, rain: 20, today: '2026-03-11' });
  });
});

describe('forecastUrl', () => {
  it('sends every place in one call with rounded coordinates', () => {
    const url = forecastUrl([makePlace('A', 51.50735, -0.12776), makePlace('B', 35.6762, 139.6503)]);
    expect(url).toContain('latitude=51.51,35.68&longitude=-0.13,139.65');
    expect(url).toContain('timezone=auto');
  });
});

describe('nextHours', () => {
  it('runs across midnight in the place timezone', () => {
    const [f] = parseForecasts(raw());
    const now = new Date('2026-03-10T21:40:00Z');
    expect(localClock(f!, now)).toBe('22:40');
    const hours = nextHours(f!, now);
    expect(hours).toHaveLength(12);
    expect(hours[0].time).toBe('2026-03-10T22:00');
    expect(hours[2].time).toBe('2026-03-11T00:00');
    expect(hours[11].time).toBe('2026-03-11T09:00');
  });

  it('uses the place clock, not the device clock', () => {
    const [f] = parseForecasts(raw({ utc_offset_seconds: -18000 }));
    const hours = nextHours(f!, new Date('2026-03-10T21:40:00Z'));
    expect(hours[0].time).toBe('2026-03-10T16:00');
  });

  it('returns what is left when the data ends', () => {
    const [f] = parseForecasts(raw());
    expect(nextHours(f!, new Date('2026-03-11T21:30:00Z'))).toHaveLength(2);
    expect(nextHours(f!, new Date('2026-04-01T00:00:00Z'))).toEqual([]);
  });

  it('knows when a place is in another timezone', () => {
    const [f] = parseForecasts(raw());
    const now = new Date('2026-03-10T12:00:00Z');
    expect(differsFromDevice(f!, now)).toBe(f!.offset !== -now.getTimezoneOffset() * 60);
    expect(differsFromDevice({ ...f!, offset: -now.getTimezoneOffset() * 60 }, now)).toBe(false);
  });
});

describe('skyFor', () => {
  it('labels codes and falls back for unknown ones', () => {
    expect(skyFor(0, true)).toEqual({ label: 'Clear', kind: 'clear' });
    expect(skyFor(0, false)).toEqual({ label: 'Clear night', kind: 'clear' });
    expect(skyFor(63, true).kind).toBe('rain');
    expect(skyFor(73, false).kind).toBe('snow');
    expect(skyFor(95, true).kind).toBe('storm');
    expect(skyFor(999, true)).toEqual({ label: 'Unknown', kind: 'cloud' });
  });

  it('formats numbers', () => {
    expect(degrees(7.5)).toBe('8°');
    expect(degrees(-0.4)).toBe('0°');
    expect(degrees(null)).toBe('–');
    expect(rainWords(60)).toBe('Rain 60%');
    expect(rainWords(null)).toBeNull();
  });
});

describe('saved places', () => {
  it('rejects duplicates by rounded position', () => {
    const a = makePlace('Town', 10.001, 20.004);
    const first = addPlace([], a);
    expect(first.result).toBe('added');
    expect(addPlace(first.list, makePlace('Town again', 10.0049, 19.996)).result).toBe('duplicate');
  });

  it('stops at the limit', () => {
    let list = [] as ReturnType<typeof makePlace>[];
    for (let i = 0; i < maxPlaces; i += 1) list = addPlace(list, makePlace(`P${i}`, i, i)).list;
    expect(list).toHaveLength(maxPlaces);
    expect(addPlace(list, makePlace('Extra', 50, 50)).result).toBe('full');
  });

  it('cleans stored data', () => {
    const stored = [{ name: 'A', lat: 1, lon: 2 }, { name: 'A2', lat: 1.001, lon: 2.002 }, { name: 'bad', lat: 'x', lon: 1 }, { name: 'far', lat: 200, lon: 1 }, null, { lat: 3, lon: 4 }];
    expect(cleanPlaces(stored).map((p) => p.name)).toEqual(['A', 'Saved place']);
    expect(cleanPlaces('nope')).toEqual([]);
  });
});

describe('parseSearchDetails', () => {
  it('reads results and drops bad or duplicate ones', () => {
    const json = {
      results: [
        { name: 'Alpha', latitude: 1.234, longitude: 2.345, admin1: 'Region', country: 'Land' },
        { name: 'Alpha', latitude: 1.2349, longitude: 2.3451, country: 'Land' },
        { name: '', latitude: 1, longitude: 1 },
        { name: 'NoPos' },
        null,
      ],
    };
    const out = parseSearchDetails(json);
    expect(out).toHaveLength(1);
    expect(out[0].where).toBe('Region, Land');
    expect(out[0].place).toMatchObject({ name: 'Alpha', lat: 1.23, lon: 2.35 });
  });

  it('returns nothing when the service finds nothing', () => {
    expect(parseSearchDetails({ generationtime_ms: 0.2 })).toEqual([]);
    expect(parseSearchDetails(null)).toEqual([]);
  });
});
