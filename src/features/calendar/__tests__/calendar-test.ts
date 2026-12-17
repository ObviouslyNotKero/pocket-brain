import { demo, seed } from '../../../demo/data';
import * as api from '../../../lib/api';
import { fetchToday } from '../fetch';
import { CalEvent, nextLabel, phase, split } from '../logic';

const now = new Date(2026, 11, 18, 12, 0);
const at = (day: number, h: number, m = 0) => ({ dateTime: new Date(2026, 11, day, h, m).toISOString() });
const dates = (from: number, to: number) => ({ start: { date: `2026-12-${from}` }, end: { date: `2026-12-${to}` } });
const cal = 'me@example.com';

const add = (id: string, summary: string, when: { start: object; end: object }, extra: object = {}, calendar = cal) => {
  demo.events.push({ calendar, id, summary, ...when, ...extra } as any);
};
const titles = async () => (await fetchToday(now)).map((e) => e.title);

beforeEach(() => {
  seed(demo);
  demo.calendars = [{ id: cal, summary: 'Me', primary: true, selected: true, backgroundColor: '#112233' }];
  demo.events = [];
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('a multi-day all-day event shows on its first, middle and last day, and not after', async () => {
  add('trip', 'Trip', dates(17, 20));
  expect(await titles()).toEqual(['Trip']);
  expect(await fetchToday(new Date(2026, 11, 17, 8))).toHaveLength(1);
  expect(await fetchToday(new Date(2026, 11, 19, 8))).toHaveLength(1);
  expect(await fetchToday(new Date(2026, 11, 20, 8))).toHaveLength(0);
  expect(await fetchToday(new Date(2026, 11, 16, 8))).toHaveLength(0);
});

test('an all-day event that ended yesterday is dropped even if the server returns it', async () => {
  jest.spyOn(api, 'googleApi').mockImplementation(async (url: string) =>
    url.includes('calendarList')
      ? { items: [{ id: cal, selected: true }] }
      : { items: [{ id: 'old', summary: 'Old', start: { date: '2026-12-16' }, end: { date: '2026-12-18' } }] },
  );
  expect(await titles()).toEqual([]);
});

test('an event that started yesterday and ends today shows, one that ended at midnight does not', async () => {
  add('late', 'Night shift', { start: at(17, 22), end: at(18, 2) });
  add('ended', 'Ended at midnight', { start: at(17, 22), end: at(18, 0) });
  add('tomorrow', 'Starts at midnight tomorrow', { start: at(19, 0), end: at(19, 1) });
  expect(await titles()).toEqual(['Night shift']);
});

test('cancelled and declined events are dropped, accepted and invited ones stay', async () => {
  add('a', 'Cancelled', { start: at(18, 9), end: at(18, 10) }, { status: 'cancelled' });
  add('b', 'Declined', { start: at(18, 9), end: at(18, 10) }, { attendees: [{ self: true, responseStatus: 'declined' }] });
  add('c', 'Someone else declined', { start: at(18, 11), end: at(18, 12) }, { attendees: [{ responseStatus: 'declined' }, { self: true, responseStatus: 'accepted' }] });
  expect(await titles()).toEqual(['Someone else declined']);
});

test('the same event on two calendars shows once, with the first calendar colour', async () => {
  demo.calendars.push({ id: 'work', summary: 'Work', selected: true, backgroundColor: '#445566' });
  add('x1', 'Sync', { start: at(18, 14), end: at(18, 15) }, { iCalUID: 'uid-1' });
  add('x2', 'Sync', { start: at(18, 14), end: at(18, 15) }, { iCalUID: 'uid-1' }, 'work');
  add('x3', 'Sync later', { start: at(18, 16), end: at(18, 17) }, { iCalUID: 'uid-1' }, 'work');
  const events = await fetchToday(now);
  expect(events.map((e) => e.title)).toEqual(['Sync', 'Sync later']);
  expect(events[0].color).toBe('#112233');
});

test('unselected calendars are skipped and events are in time order with all-day first', async () => {
  demo.calendars.push({ id: 'hidden', summary: 'Hidden', selected: false });
  add('1', 'Late', { start: at(18, 18), end: at(18, 19) });
  add('2', 'Early', { start: at(18, 8), end: at(18, 9) });
  add('3', 'Birthday', dates(18, 19));
  add('4', 'Not shown', { start: at(18, 10), end: at(18, 11) }, {}, 'hidden');
  expect(await titles()).toEqual(['Birthday', 'Early', 'Late']);
});

test('the request uses local midnight bounds and follows page tokens in both lists', async () => {
  const urls: string[] = [];
  jest.spyOn(api, 'googleApi').mockImplementation(async (url: string) => {
    urls.push(url);
    const u = new URL(url);
    const page = u.searchParams.get('pageToken');
    if (u.pathname.endsWith('/calendarList')) {
      return page
        ? { items: [{ id: 'b@example.com', selected: true }] }
        : { items: [{ id: 'a@example.com', primary: true }, { id: 'skip', selected: false }], nextPageToken: 'L2' };
    }
    const id = decodeURIComponent(u.pathname.split('/')[4]);
    return page
      ? { items: [{ id: `${id}-2`, summary: `${id} two`, start: at(18, 10), end: at(18, 11) }] }
      : { items: [{ id: `${id}-1`, summary: `${id} one`, start: at(18, 9), end: at(18, 10) }], nextPageToken: 'E2' };
  });
  expect(await titles()).toEqual(['a@example.com one', 'b@example.com one', 'a@example.com two', 'b@example.com two']);
  const first = new URL(urls.find((u) => u.includes('/events'))!);
  expect(first.searchParams.get('timeMin')).toBe(new Date(2026, 11, 18).toISOString());
  expect(first.searchParams.get('timeMax')).toBe(new Date(2026, 11, 19).toISOString());
  expect(first.searchParams.get('singleEvents')).toBe('true');
  expect(urls.filter((u) => u.includes('/events'))).toHaveLength(4);
  expect(urls.some((u) => u.includes('/calendars/a%40example.com/events'))).toBe(true);
});

test('one failing calendar does not hide the others, and all failing throws', async () => {
  demo.calendars.push({ id: 'broken', summary: 'Broken', selected: true });
  add('1', 'Fine', { start: at(18, 9), end: at(18, 10) });
  const real = api.googleApi;
  const spy = jest.spyOn(api, 'googleApi').mockImplementation(async (url: string, init?: RequestInit) => {
    if (url.includes('/calendars/broken/')) throw new api.ApiError(500, 'boom');
    return real(url, init);
  });
  expect(await titles()).toEqual(['Fine']);
  spy.mockImplementation(async (url: string) => {
    if (url.includes('calendarList')) return { items: [{ id: 'a', selected: true }, { id: 'b', selected: true }] };
    throw new api.ApiError(500, 'boom');
  });
  await expect(fetchToday(now)).rejects.toThrow('busy');
});

test('malformed events are skipped', async () => {
  jest.spyOn(api, 'googleApi').mockImplementation(async (url: string) =>
    url.includes('calendarList')
      ? { items: [null, { id: cal, primary: true }] }
      : { items: [null, {}, { id: 'x', start: { dateTime: 'nope' } }, { id: 'y', summary: 7, start: at(18, 9), end: { dateTime: 'bad' } }] },
  );
  const events = await fetchToday(now);
  expect(events).toHaveLength(1);
  expect(events[0].title).toBe('Busy');
});

const ev = (title: string, start: number, end: number, allDay = false): CalEvent => ({ id: title, title, location: null, color: null, allDay, start, end });
const t = (h: number, m = 0) => new Date(2026, 11, 18, h, m).getTime();

test('now, done and next labels', () => {
  const list = [ev('Done', t(8), t(9)), ev('Live', t(11), t(13)), ev('Soon', t(12, 25), t(13)), ev('Far', t(15), t(16))];
  const n = now.getTime();
  expect(list.map((e) => phase(e, n))).toEqual(['done', 'now', 'later', 'later']);
  expect(nextLabel(list, n)).toEqual({ key: 'Soon|' + t(12, 25), text: 'in 25 min' });
  expect(nextLabel([ev('Far', t(13), t(14))], n)).toBeNull();
  expect(nextLabel([ev('Far', t(12, 59), t(14))], n)?.text).toBe('in 59 min');
  expect(phase(ev('Day', t(0), t(24), true), n)).toBe('later');
});

test('collapsed list shows six rows starting from the first unfinished one, expanded shows all', () => {
  const list = Array.from({ length: 10 }, (_, i) => ev(`E${i}`, t(i + 5), t(i + 6)));
  const n = t(9, 30);
  const short = split(list, n, 6, false);
  expect(short.timed.map((e) => e.title)).toEqual(['E4', 'E5', 'E6', 'E7', 'E8', 'E9']);
  expect(short.over).toBe(4);
  expect(split(list, n, 6, true).timed).toHaveLength(10);
  const withDay = split([ev('Day', t(0), t(24), true), ...list], n, 6, false);
  expect(withDay.timed).toHaveLength(5);
  expect(split(list.slice(0, 3), n, 6, false).over).toBe(0);
});

test('losing the connection part way keeps the cached day instead of dropping events', async () => {
  demo.calendars.push({ id: 'work', summary: 'Work', selected: true });
  add('1', 'Fine', { start: at(18, 9), end: at(18, 10) });
  const real = api.googleApi;
  jest.spyOn(api, 'googleApi').mockImplementation(async (url: string, init?: RequestInit) => {
    if (url.includes('/calendars/work/')) throw new TypeError('Network request failed');
    return real(url, init);
  });
  await expect(fetchToday(now)).rejects.toThrow('Network');
});
