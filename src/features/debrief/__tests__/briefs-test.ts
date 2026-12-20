import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDays, ymd } from '../../../dates';
import { demo, seed } from '../../../demo/data';
import { demoIds } from '../../../demo/ids';
import { DocModel, getDoc, Para } from '../../../lib/docs';
import { peek, refreshRemote } from '../../../lib/remote';
import { parseBriefs, weatherOf, webLink, withBriefs } from '../briefs';
import { cardState, emptyJournal, Entry, Kind } from '../logic';
import { briefsKey } from '../useBriefs';

type Row = { text: string; heading?: number; bullet?: boolean };

const docOf = (rows: Row[]): DocModel => ({
  id: 'briefs',
  title: 'Briefs',
  revision: '1',
  paras: rows.map(({ text, heading = 0, bullet = false }, i): Para => ({ start: i * 100, end: i * 100 + text.length + 1, text, heading, bullet: bullet ? 0 : null, struck: false, tabId: '' })),
});

const lines = (text: string): Row[] => text.split('\n').map((t) => ({ text: t }));

const sample = lines(`Briefs written by the morning run.
=== 2026-12-20 ===
## Weather
28 C, rain from 3 PM
Humid all day


## Calendar
- 10:00 Team stand-up
- 14:00 Dentist
## Travel tips
Leave ten minutes early.
Page: https://claude.ai/public/artifacts/abc-123

=== 2026-12-19 ===
Quiet day, nothing booked.
Rest and read.
Page: https://claude.ai/public/artifacts/def-456
`);

test('a sample doc reads into days, newest first, with each section in order', () => {
  const days = parseBriefs(docOf(sample)).map((e) => e.brief);
  expect(days).toEqual([
    {
      date: '2026-12-20',
      page: 'https://claude.ai/public/artifacts/abc-123',
      sections: [
        { label: 'Weather', known: true, lines: [{ kind: 'text', text: '28 C, rain from 3 PM' }, { kind: 'text', text: 'Humid all day' }] },
        { label: 'Calendar', known: true, lines: [{ kind: 'item', text: '10:00 Team stand-up' }, { kind: 'item', text: '14:00 Dentist' }] },
        { label: 'Travel tips', known: false, lines: [{ kind: 'text', text: 'Leave ten minutes early.' }] },
      ],
    },
    {
      date: '2026-12-19',
      page: 'https://claude.ai/public/artifacts/def-456',
      sections: [{ label: '', known: false, lines: [{ kind: 'text', text: 'Quiet day, nothing booked.' }, { kind: 'text', text: 'Rest and read.' }] }],
    },
  ]);
});

test('each brief becomes a morning entry for its day', () => {
  const [first] = parseBriefs(docOf(sample));
  expect(first).toMatchObject({ date: '2026-12-20', kind: 'morning', title: 'Morning brief' });
  expect(first.lines[0]).toBe('28 C, rain from 3 PM');
});

test.each<[string, Row[], string[][]]>([
  ['a blank doc has no briefs', [], []],
  ['blank lines only have no briefs', lines('\n\n'), []],
  ['text before the first date line is left out', lines('Intro\n- not a brief\n=== 2026-12-18 ===\n## Notes\nKept'), [['Notes']]],
  ['a section can be missing and the order of the rest stays', lines('=== 2026-12-18 ===\n## Mail\n- Bank letter\n## Food\n- Lunch out'), [['Mail', 'Food']]],
  ['labels match without regard to case, spacing or a trailing colon', lines('=== 2026-12-18 ===\n##  carry  OVER:\n- Pay rent\n## to-dos\n- Post parcel'), [['Carry over', 'To-dos']]],
  ['an empty section is left out', lines('=== 2026-12-18 ===\n## Gym\n## Goals\n- Read'), [['Goals']]],
  ['a day with only a page link is left out', lines('=== 2026-12-18 ===\nPage: https://claude.ai/x'), []],
])('%s', (_, rows, expected) => {
  expect(parseBriefs(docOf(rows)).map((e) => e.brief?.sections.map((x) => x.label))).toEqual(expected);
});

test('known labels are marked known and anything else is shown as a plain card', () => {
  const doc = docOf(lines('=== 2026-12-18 ===\n## Weather\nSun\n## Calendar\n- a\n## To-dos\n- b\n## Goals\n- c\n## Mail\n- d\n## Jobs\n- e\n## Gym\n- f\n## Food\n- g\n## Carry over\n- h\n## Notes\ni\n## Shopping\n- j'));
  expect(parseBriefs(doc)[0].brief?.sections.map((x) => [x.label, x.known])).toEqual([
    ['Weather', true],
    ['Calendar', true],
    ['To-dos', true],
    ['Goals', true],
    ['Mail', true],
    ['Jobs', true],
    ['Gym', true],
    ['Food', true],
    ['Carry over', true],
    ['Notes', true],
    ['Shopping', false],
  ]);
});

test('a real Docs bullet is a list item even without a dash', () => {
  const doc = docOf([{ text: '=== 2026-12-18 ===' }, { text: '## To-dos' }, { text: 'Post parcel', bullet: true }, { text: '- Call bank' }]);
  expect(parseBriefs(doc)[0].brief?.sections[0].lines).toEqual([
    { kind: 'item', text: 'Post parcel' },
    { kind: 'item', text: 'Call bank' },
  ]);
});

test('a page line that is not a web link stays as text and the brief has no link', () => {
  const [entry] = parseBriefs(docOf(lines('=== 2026-12-18 ===\n## Notes\nPage: later\nPage: javascript:alert(1)')));
  expect(entry.brief?.page).toBeNull();
  expect(entry.brief?.sections[0].lines.map((l) => l.text)).toEqual(['Page: later', 'Page: javascript:alert(1)']);
});

test('a date line that is not a real date is read as text in the day before it', () => {
  const days = parseBriefs(docOf(lines('=== 2026-12-18 ===\n## Notes\nOne\n=== 2026-02-30 ===\nTwo\n=== someday ===')));
  expect(days.map((e) => e.date)).toEqual(['2026-12-18']);
  expect(days[0].brief?.sections[0].lines.map((l) => l.text)).toEqual(['One', '=== 2026-02-30 ===', 'Two', '=== someday ===']);
});

test('lines inside one paragraph are split and a repeated day keeps the one nearest the top', () => {
  const doc = docOf([{ text: '=== 2026-12-18 ===\u000b## Notes\u000bTop' }, { text: '=== 2026-12-18 ===' }, { text: '## Notes' }, { text: 'Lower' }]);
  expect(parseBriefs(doc).map((e) => e.brief?.sections[0].lines[0].text)).toEqual(['Top']);
});

test('odd input never throws', () => {
  const odd = lines('##\n- \n===  ===\n=== 2026-12-18 ===\n##\n-\n## \nPage:\n=== 2026-12-18===\n#### Weather\n\u0000');
  expect(() => parseBriefs(docOf(odd))).not.toThrow();
});

test.each<[string, string | null]>([
  ['https://claude.ai/public/artifacts/abc', 'https://claude.ai/public/artifacts/abc'],
  ['http://example.com/brief', 'http://example.com/brief'],
  ['javascript:alert(1)', null],
  ['claude.ai/no-scheme', null],
  ['', null],
])('the open button only takes a web link: %s', (url, expected) => {
  expect(webLink(url)).toBe(expected);
});

const entry = (date: string, kind: Kind, text = `${kind} ${date}`): Entry => ({ date, kind, title: text, fields: [{ label: '', text }], lines: [text] });

test('with no Briefs doc the journal entries are shown as they are', () => {
  const journal = [entry('2026-12-19', 'evening'), entry('2026-12-19', 'morning'), entry('', 'evening')];
  expect(withBriefs(journal, null)).toBe(journal);
});

test('each day shows its morning brief and then its evening debrief, newest day first', () => {
  const journal = [entry('2026-12-19', 'evening'), entry('2026-12-17', 'evening'), entry('', 'evening', 'undated')];
  const briefs = [entry('2026-12-20', 'morning'), entry('2026-12-19', 'morning'), entry('2026-12-18', 'morning')];
  expect(withBriefs(journal, briefs).map((e) => e.title)).toEqual(['morning 2026-12-20', 'morning 2026-12-19', 'evening 2026-12-19', 'morning 2026-12-18', 'evening 2026-12-17', 'undated']);
});

test('a brief in the Briefs doc replaces a journal brief for the same day and leaves other days alone', () => {
  const journal = [entry('2026-12-19', 'morning', 'journal 19'), entry('2026-12-18', 'morning', 'journal 18')];
  const briefs = [entry('2026-12-19', 'morning', 'briefs 19')];
  expect(withBriefs(journal, briefs).map((e) => e.title)).toEqual(['briefs 19', 'journal 18']);
});

test('the demo Briefs doc reads into three days of briefs', async () => {
  seed(demo);
  const today = new Date();
  const briefs = parseBriefs(await getDoc(demoIds.briefs));
  expect(briefs.map((b) => b.date)).toEqual([0, -1, -2].map((n) => ymd(addDays(today, n))));
  expect(briefs.every((b) => (b.brief?.sections.length ?? 0) > 1 && b.brief?.page)).toBe(true);
});

const at = (h: number) => new Date(2026, 11, 18, h);
const fromDoc = parseBriefs(docOf(lines('=== 2026-12-18 ===\n## Weather\nRain from 3 PM\n## Calendar\n- Dentist\nPage: https://example.com/b\n=== 2026-12-17 ===\n## Notes\nOld')));
const journalBrief = entry('2026-12-18', 'morning', 'journal brief');

test('the Today card shows today\'s brief from the Briefs doc in the morning', () => {
  const state = cardState({ ...emptyJournal, entries: [journalBrief] }, at(8), fromDoc);
  expect(state).toEqual({ show: 'morning', brief: fromDoc[0] });
});

test('the Today card falls back to the journal brief when the Briefs doc has nothing for today', () => {
  const older = fromDoc.filter((e) => e.date !== '2026-12-18');
  expect(cardState({ ...emptyJournal, entries: [journalBrief] }, at(8), older)).toEqual({ show: 'morning', brief: journalBrief });
});

test('with only the Briefs doc linked the morning shows its brief and the evening asks for nothing', () => {
  expect(cardState(null, at(8), fromDoc)).toEqual({ show: 'morning', brief: fromDoc[0] });
  expect(cardState(null, at(19), fromDoc)).toBeNull();
  expect(cardState(null, at(14), fromDoc)).toBeNull();
  expect(cardState(null, at(8), null)).toBeNull();
});

test('the weather section of a brief is found by its label', () => {
  expect(weatherOf(fromDoc[0].brief)?.lines).toEqual([{ kind: 'text', text: 'Rain from 3 PM' }]);
  expect(weatherOf(fromDoc[1].brief)).toBeNull();
  expect(weatherOf(undefined)).toBeNull();
});

test('the phone keeps the newest 60 briefs while the screen keeps every one', async () => {
  const days = Array.from({ length: 100 }, (_, i) => entry(ymd(addDays(new Date(2026, 0, 1), i)), 'morning'));
  await refreshRemote(briefsKey('doc'), async () => days);
  expect(peek(briefsKey('doc')).data).toHaveLength(100);
  const stored: Entry[] = JSON.parse((await AsyncStorage.getItem('pb.remote.briefs:doc'))!).data;
  expect(stored).toHaveLength(60);
  expect([stored[0].date, stored[59].date]).toEqual(['2026-04-10', '2026-02-10']);
});
