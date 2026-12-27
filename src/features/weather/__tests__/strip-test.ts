import { forecastUrl, Hour, makePlace, parseForecasts } from '../logic';
import { labels, marks, nextRange, rainMarks, skyColor, skyWords, small, summary, tempColor, wetWords, windLevel, windWords } from '../strip';

const hour = (i: number, temp: number, over: Partial<Hour> = {}): Hour => ({
  time: new Date(Date.UTC(2026, 2, 10, 14) + i * 3600000).toISOString().slice(0, 16),
  temp,
  rain: null,
  wet: 0,
  snow: false,
  wind: 0,
  cloud: 0,
  isDay: true,
  ...over,
});

test('hourly rain, wind, cloud and daylight are asked for and read', () => {
  const url = forecastUrl([makePlace('A', 1, 2)]);
  for (const name of ['precipitation', 'wind_speed_10m', 'cloud_cover', 'is_day', 'weather_code']) expect(url).toContain(name);
  expect(url).toContain('forecast_days=3');
  const [f] = parseForecasts({
    current: { time: '2026-03-10T00:15', temperature_2m: 1, weather_code: 73, is_day: 0, wind_speed_10m: 42, cloud_cover: 90 },
    hourly: { time: ['2026-03-10T00:00', '2026-03-10T01:00'], temperature_2m: [1, 2], precipitation: [0.4, 'x'], wind_speed_10m: [42, null], cloud_cover: [90, 10], is_day: [0, 1], weather_code: [73, 0] },
  });
  expect(f).toMatchObject({ wind: 42, cloud: 90 });
  expect(f?.hours[0]).toMatchObject({ wet: 0.4, wind: 42, cloud: 90, isDay: false, snow: true });
  expect(f?.hours[1]).toMatchObject({ wet: null, wind: null, cloud: 10, isDay: true, snow: false });
});

test('wind follows the Beaufort scale in km/h', () => {
  expect([0, 5, 11, 19, 28, 38, 49, 61, 130].map(windLevel)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 12]);
  expect(windWords(15)).toBe('Gentle breeze');
  expect(windWords(42)).toBe('Strong breeze');
  expect(windWords(null)).toBeNull();
});

test('more rain gives more marks', () => {
  expect([null, 0, 0.05, 0.1, 2.4, 2.5, 7.6].map(rainMarks)).toEqual([0, 0, 0, 1, 1, 2, 3]);
});

test('the words say wet or dry and what the sky looks like', () => {
  expect(wetWords(61)).toBe('Light rain');
  expect(wetWords(3)).toBe('Dry');
  expect(skyWords({ code: 61, isDay: true, cloud: 100 })).toBe('Overcast');
  expect(skyWords({ code: 0, isDay: true, cloud: 5 })).toBe('Clear');
  expect(skyWords({ code: 45, isDay: true, cloud: 100 })).toBe('Fog');
  expect(skyWords({ code: 2, isDay: true, cloud: null })).toBe('Partly cloudy');
});

test('every word fits beside the graph', () => {
  expect(small('Light rain')).toEqual({ text: 'light rain', size: 9.5 });
  expect(small('Moderate breeze').size).toBeCloseTo(8.55);
  expect(small('Heavy snow showers').text).toBe('heavy snow');
  expect(small('Thunderstorm, hail').text).toBe('hailstorm');
  const codes = Array.from({ length: 100 }, (_, i) => i);
  for (const words of codes.map(wetWords)) expect(small(words).text.length).toBeLessThanOrEqual(16);
});

test('temperature runs from violet through pale to orange and stays put past the ends', () => {
  expect(tempColor(-15)).toBe('#9D85E8');
  expect(tempColor(-40)).toBe('#9D85E8');
  expect(tempColor(28)).toBe('#FF944D');
  expect(tempColor(50)).toBe('#FF5E36');
  expect(tempColor(24)).toMatch(/^#[0-9A-F]{6}$/);
  expect(skyColor(true, 0)).not.toBe(skyColor(false, 0));
  expect(skyColor(true, null)).toMatch(/^#[0-9A-F]{6}$/);
});

test('highs and lows are labelled once each, apart from each other and never on the current hour', () => {
  const temps = [28, 27, 25, 24, 24, 24, 26, 29, 31, 31, 29, 27, 26, 25, 25];
  const shown = labels(temps.map((t, i) => hour(i, t)));
  expect(shown).toEqual([
    { i: 4, text: '24°' },
    { i: 8, text: '31°' },
    { i: 13, text: '25°' },
  ]);
  expect(labels([20, 20, 20, 20].map((t, i) => hour(i, t)))).toEqual([]);
  expect(labels([])).toEqual([]);
});

test('a real low wins over the right-hand edge', () => {
  const temps = [28, 28, 26, 24, 26, 28, 30, 28, 26, 25, 27, 30];
  expect(labels(temps.map((t, i) => hour(i, t))).map((l) => l.text)).toEqual(['24°', '30°', '25°']);
});

test('time marks show hours on a short range and the day at midnight', () => {
  const hours = Array.from({ length: 46 }, (_, i) => hour(i, 20));
  expect(marks(hours.slice(0, 7), 'short').map((m) => m.text)).toEqual(['15', '18']);
  expect(marks(hours.slice(0, 15), 'medium').map((m) => m.text)).toEqual(['18', 'Wed']);
  expect(marks(hours, 'long').map((m) => m.text)).toEqual(['Wed', 'Thu']);
});

test('tapping goes round the three ranges', () => {
  expect(nextRange('short')).toBe('medium');
  expect(nextRange('medium')).toBe('long');
  expect(nextRange('long')).toBe('short');
});

test('the spoken summary has the range, the temperatures and the rain', () => {
  const hours = [hour(0, 28), hour(1, 24, { wet: 1 }), hour(2, 26)];
  expect(summary(hours)).toBe('Next 3 hours. High 28°, low 24°. Rain or snow from 15:00.');
  expect(summary([hour(0, 28)])).toBe('Next 1 hour. High 28°, low 28°. No rain.');
});

test('hours saved before the graph existed still draw', () => {
  const old = { time: '2026-03-10T14:00', temp: 20, rain: 10 } as Hour;
  expect(rainMarks(old.wet)).toBe(0);
  expect(windLevel(old.wind)).toBe(0);
  expect(skyColor(old.isDay, old.cloud)).toMatch(/^#/);
  expect(summary([old])).toContain('No rain');
});
