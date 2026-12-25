import AsyncStorage from '@react-native-async-storage/async-storage';
import { ymd } from '../../../dates';
import { demo, seed } from '../../../demo/data';
import { describe as words } from '../../../lib/api';
import { outbox } from '../../../lib/queue';
import { mount, mutateRemote, refreshRemote } from '../../../lib/remote';
import { cleanToken, compare, hasNight, latestDay, metricsUrl, parseDays, problemFor, recoveryWords, RingError, summary, trend } from '../logic';
import { fetchRing, removeToken, ringKey, ringLink, saveToken, start } from '../store';
import { RingDay } from '../types';

const mockVault = new Map<string, string>();
const mockFail = { now: false };

jest.mock('expo-secure-store', () => {
  const guard = () => {
    if (mockFail.now) throw new Error('keystore said no to secret-token-for-tests-123');
  };
  return {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
    getItemAsync: async (k: string) => {
      guard();
      return mockVault.get(k) ?? null;
    },
    setItemAsync: async (k: string, v: string) => {
      guard();
      mockVault.set(k, v);
    },
    deleteItemAsync: async (k: string) => {
      guard();
      mockVault.delete(k);
    },
  };
});

const secret = 'secret-token-for-tests-123';
const wrap = (metrics: unknown) => ({ data: { metrics } });
const blank: RingDay = { date: '2026-03-10', source: 'ultrahuman-api', sleepMinutes: null, sleepScore: null, recoveryScore: null, hrvMs: null, restingHeartRateBpm: null, skinTempC: null, skinTempDeviationC: null, steps: null };
const settle = () => new Promise((r) => setTimeout(r, 10));

const cached = async (): Promise<RingDay[] | null> => JSON.parse((await AsyncStorage.getItem(`pb.remote.${ringKey}`)) ?? 'null')?.data ?? null;
const everything = async () => JSON.stringify(await AsyncStorage.multiGet(await AsyncStorage.getAllKeys()));
const failure = async (): Promise<RingError> => {
  const e = await fetchRing().catch((x: unknown) => x);
  if (!(e instanceof RingError)) throw new Error('expected a ring error');
  return e;
};

beforeEach(async () => {
  mockFail.now = false;
  demo.offline = false;
  seed(demo);
  await removeToken();
  await settle();
  await AsyncStorage.clear();
});

afterEach(() => jest.restoreAllMocks());

describe('parseDays', () => {
  it('reads every documented metric and turns seconds into minutes', () => {
    const json = wrap({
      '2026-03-10': [
        { type: 'sleep', object: { score: 81, details: { quick_metrics: [{ type: 'time_in_bed', value: 30000 }, { type: 'total_sleep', value: 27030 }] } } },
        { type: 'recovery_index', object: { value: 76 } },
        { type: 'avg_sleep_hrv', object: { value: 51.6 } },
        { type: 'sleep_rhr', object: { value: 57 } },
        { type: 'temp', object: { values: [{ value: 34, timestamp: 1 }, { value: 35, timestamp: 2 }] } },
        { type: 'temperature_deviation', object: { value: -0.24 } },
        { type: 'steps', object: { total: 8123 } },
      ],
    });
    expect(parseDays(json)).toEqual([{ date: '2026-03-10', source: 'ultrahuman-api', sleepMinutes: 451, sleepScore: 81, recoveryScore: 76, hrvMs: 52, restingHeartRateBpm: 57, skinTempC: 34.5, skinTempDeviationC: -0.2, steps: 8123 }]);
  });

  it('keeps what it can from messy entries', () => {
    const json = wrap({
      '2026-03-10': [
        null,
        'x',
        { type: 5 },
        { type: 'glucose', object: { value: 90 } },
        { type: 'sleep', object: { score: null, details: 'none' } },
        { type: 'recovery_index', object: null },
        { type: 'Steps', object: { total: '8,123' } },
        { type: 'avg_sleep_hrv', object: { value: 'high' } },
        { type: 'sleep_rhr', object: { value: 0 } },
        { type: 'temp', object: { values: [{ value: 0 }, null, 'x', 34.2] } },
      ],
    });
    expect(parseDays(json)).toEqual([{ ...blank, steps: 8123, skinTempC: 34.2 }]);
  });

  it('respects units that are written out', () => {
    const sleep = (value: number, unit: string) => [{ type: 'sleep', object: { details: { quick_metrics: [{ type: 'total_sleep', value, unit }] } } }];
    const days = parseDays(
      wrap({
        '2026-03-08': sleep(440, 'min'),
        '2026-03-09': sleep(7.5, 'hours'),
        '2026-03-10': [
          { type: 'temp', object: { unit: '°F', values: [{ value: 95 }] } },
          { type: 'temperature_deviation', object: { unit: 'F', value: 1.8 } },
        ],
      }),
    );
    expect(days.map((d) => d.sleepMinutes)).toEqual([440, 450, null]);
    expect(days[2]).toMatchObject({ skinTempC: 35, skinTempDeviationC: 1 });
  });

  it('drops empty days, bad dates and impossible values, and sorts the rest', () => {
    const steps = (total: number) => [{ type: 'steps', object: { total } }];
    const json = wrap({ '2026-03-11': steps(2), '2026-03-10': steps(0), '2026-03-09': [], '2026-03-08': null, today: steps(5), '2026-99-99': steps(5), '2026-03-07': steps(-4) });
    expect(parseDays(json).map((d) => [d.date, d.steps])).toEqual([
      ['2026-03-10', 0],
      ['2026-03-11', 2],
    ]);
  });

  it('tells no data apart from something unreadable', () => {
    expect(parseDays(wrap({}))).toEqual([]);
    expect(parseDays(wrap([]))).toEqual([]);
    expect(parseDays(wrap(null))).toEqual([]);
    for (const bad of [null, 'x', [], {}, { data: null }, { data: {} }, { error: 'nope' }]) expect(() => parseDays(bad)).toThrow(RingError);
  });
});

describe('the request', () => {
  it('never asks for more than 7 days', () => {
    for (const now of [new Date(2026, 2, 10, 0, 0, 5), new Date(2026, 2, 10, 23, 59, 59), new Date(2026, 9, 27, 23, 59), new Date(2026, 10, 3, 23, 59)]) {
      const q = new URL(metricsUrl(now)).searchParams;
      const span = Number(q.get('end_epoch')) - Number(q.get('start_epoch'));
      expect(span).toBeGreaterThanOrEqual(5.9 * 86400);
      expect(span).toBeLessThanOrEqual(7 * 86400);
    }
  });

  it('sends the bare token in the header only', async () => {
    const sent = jest.spyOn(demo, 'handle');
    await saveToken(secret);
    await fetchRing();
    expect(sent).toHaveBeenCalled();
    for (const [url, init] of sent.mock.calls) {
      expect(new URL(url).hostname).toBe('partner.ultrahuman.com');
      expect(url).not.toContain(secret);
      expect(init?.headers).toEqual({ Authorization: secret });
    }
  });
});

describe('the token', () => {
  it('is cleaned up when pasted', () => {
    expect(cleanToken(`  Bearer ${secret}\n`)).toBe(secret);
    expect(cleanToken(`Authorization: ${secret}`)).toBe(secret);
    expect(cleanToken(`"${secret.slice(0, 8)}\n${secret.slice(8)}"`)).toBe(secret);
    for (const bad of ['', 'short', 'https://vision.ultrahuman.com/developer-docs', `${secret}é`]) expect(cleanToken(bad)).toBeNull();
  });

  it('lives in the secure store only and leaves with the ring data', async () => {
    expect(await saveToken(secret)).toBe('saved');
    await refreshRemote(ringKey, fetchRing);
    await settle();
    expect([...mockVault.values()]).toEqual([secret]);
    expect(await cached()).toHaveLength(7);
    expect(await everything()).not.toContain(secret);
    expect(JSON.stringify(outbox.items())).not.toContain(secret);

    expect(await removeToken()).toBe(true);
    await settle();
    expect(mockVault.size).toBe(0);
    expect(ringLink()).toBe('off');
    expect(await cached()).toEqual([]);
  });

  it('never shows up in an error or a log, even when the system puts it there', async () => {
    const logs = (['log', 'warn', 'error', 'info', 'debug'] as const).map((k) => jest.spyOn(console, k).mockImplementation(() => {}));
    await saveToken(secret);
    await settle();
    const handle = jest.spyOn(demo, 'handle');
    const raised: RingError[] = [];
    handle.mockRejectedValueOnce(new Error(`Unexpected char in Authorization value: ${secret}`));
    raised.push(await failure());
    handle.mockResolvedValueOnce({ ok: false, status: 400, text: async () => secret, json: async () => ({ error: secret }) } as Response);
    raised.push(await failure());
    handle.mockResolvedValueOnce({ ok: true, status: 200, json: async () => JSON.parse(`{${secret}`) } as Response);
    raised.push(await failure());
    mockFail.now = true;
    raised.push(await failure());
    expect(raised.map((e) => e.kind)).toEqual(['offline', 'refused', 'odd', 'storage']);
    for (const e of raised) expect(`${words(e)} ${e.message} ${e.stack} ${JSON.stringify(e)} ${String(e.cause)}`).not.toContain(secret);
    for (const log of logs) expect(JSON.stringify(log.mock.calls)).not.toContain(secret);
  });

  it('stays saved when it cannot be removed, and says when it cannot be saved', async () => {
    await saveToken(secret);
    mockFail.now = true;
    expect(await removeToken()).toBe(false);
    expect(ringLink()).toBe('on');
    expect(await saveToken(`${secret}-2`)).toBe('failed');
    expect(await saveToken('nope')).toBe('invalid');
    expect([...mockVault.values()]).toEqual([secret]);
  });

  it('does not let a slow answer for an old token win', async () => {
    await saveToken(secret);
    await settle();
    let reject: (e: Error) => void = () => {};
    const handle = jest.spyOn(demo, 'handle').mockImplementationOnce(() => new Promise((_, r) => (reject = r)));
    const slow = refreshRemote(ringKey, fetchRing);
    await settle();
    await saveToken(`${secret}-2`);
    reject(new TypeError('Network request failed'));
    await slow;
    await settle();
    expect(handle.mock.calls.at(-1)?.[1]?.headers).toEqual({ Authorization: `${secret}-2` });
    expect(await cached()).toHaveLength(7);
  });

  it('does not bring ring data back when it is removed during a request', async () => {
    await saveToken(secret);
    await settle();
    let answer: (r: Response) => void = () => {};
    const real = await demo.handle(metricsUrl(new Date()));
    jest.spyOn(demo, 'handle').mockImplementationOnce(() => new Promise((r) => (answer = r)));
    const slow = refreshRemote(ringKey, fetchRing);
    await settle();
    await removeToken();
    answer(real);
    await slow;
    await settle();
    expect(await cached()).toEqual([]);
  });
});

describe('when Ultrahuman says no', () => {
  it('has clear words for each case', async () => {
    await saveToken(secret);
    const seen: string[] = [];
    for (const status of [401, 403, 404, 429, 500, 400]) {
      demo.ring.status = status;
      seen.push((await failure()).kind);
    }
    expect(seen).toEqual(['token', 'access', 'access', 'busy', 'down', 'refused']);
    expect(words(new RingError(problemFor(401)))).toBe('Ultrahuman did not accept the token. Paste a new one in Settings');
    expect(words(new RingError(problemFor(429)))).toBe('Ultrahuman got too many requests. Try again in a few minutes');
  });

  it('keeps the cached days when offline or rejected', async () => {
    await saveToken(secret);
    await refreshRemote(ringKey, fetchRing);
    await settle();
    demo.offline = true;
    expect(words(await failure())).toBe('no connection');
    await refreshRemote(ringKey, fetchRing);
    demo.offline = false;
    demo.ring.status = 401;
    await refreshRemote(ringKey, fetchRing);
    await settle();
    let held: RingDay[] = [];
    await mutateRemote<RingDay[]>(ringKey, (d) => (held = d));
    expect(held).toHaveLength(7);
    expect(await cached()).toHaveLength(7);
    expect(mockVault.size).toBe(1);
  });
});

test('opening the screen loads the last 7 days', async () => {
  await start();
  await saveToken(secret);
  const close = mount(ringKey, fetchRing, 0);
  await settle();
  close();
  const days = (await cached())!;
  expect(days.at(-1)).toMatchObject({ date: ymd(new Date()), recoveryScore: 82, sleepMinutes: 492, hrvMs: 60 });
});

describe('what the screen says', () => {
  const day = (n: number, over: Partial<RingDay>): RingDay => ({ ...blank, date: `2026-03-0${n}`, ...over });

  it('shows the last night, not a morning with only steps', () => {
    const days = [day(1, { recoveryScore: 70 }), day(2, { recoveryScore: 75 }), day(3, { steps: 12 })];
    expect(latestDay(days)?.date).toBe('2026-03-02');
    expect(latestDay([day(3, { steps: 12 })])?.date).toBe('2026-03-03');
    expect(latestDay([])).toBeNull();
    expect(hasNight(day(2, { recoveryScore: 75 }))).toBe(true);
    expect(hasNight(day(3, { steps: 12 }))).toBe(false);
    expect(trend(days, days[1], 'recoveryScore')).toEqual([70, 75]);
    expect(trend(days, days[1], 'hrvMs')).toEqual([]);
  });

  it('compares with the days before only when there are enough of them', () => {
    const usual = { recoveryScore: 70, hrvMs: 50, sleepMinutes: 420, restingHeartRateBpm: 58 };
    const days = [1, 2, 3].map((n) => day(n, usual));
    const last = day(4, { recoveryScore: 60, hrvMs: 60, sleepMinutes: 300, restingHeartRateBpm: 58 });
    expect(recoveryWords([...days, last], last)).toBe('Recovery lower than usual');
    expect(recoveryWords([...days, day(4, { recoveryScore: 72 })], day(4, { recoveryScore: 72 }))).toBe('Recovery about usual');
    expect(summary([...days, last], last)).toBe('Compared with the days before, your sleep is shorter and HRV is higher.');
    expect(summary(days, day(4, usual))).toBe('Your sleep, HRV and resting heart rate are close to the days before.');
    expect(compare([days[0], last], last, 'hrvMs', () => 1)).toBeNull();
    expect(summary([last], last)).toBeNull();
    expect(recoveryWords([last], last)).toBe('Recovery');
    expect(recoveryWords([blank], blank)).toBe('No recovery score yet');
  });
});
