import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDays, dayLabel, ymd } from '../../../dates';
import { DemoPara } from '../../../demo/backend';
import { demo, seed } from '../../../demo/data';
import { demoIds } from '../../../demo/ids';
import { getDoc, parseDoc } from '../../../lib/docs';
import { createOutbox, OutboxItem } from '../../../lib/outbox';
import { peek, refreshRemote } from '../../../lib/remote';
import { Settings } from '../../../types';
import { debriefRequests } from '../insert';
import { absorb, canSave, cardState, dayIn, debriefDay, Debrief, emptyDraft, emptyJournal, Entry, Journal, moodStrip, parseJournal, toDebrief, topBrief, undoFor, withPending } from '../logic';
import { journalKey, sendDebrief } from '../send';

const id = demoIds.journal;
const settings = { links: { journal: id } } as Settings;
const today = new Date();
const label = (n: number) => dayLabel(addDays(today, n));
const on = (n: number) => ymd(addDays(today, n));

const debrief = (change: Partial<Debrief> = {}): Debrief => ({
  ...toDebrief({ ...emptyDraft, done: 'wrote tests\nwent for a walk\n', carry: 'call the bank', mood: 7, energy: 9, stress: 4, source: 'packing' }, on(0)),
  ...change,
});
const item = (payload: Debrief, attempts = 0): OutboxItem<Debrief> => ({ id: 'x', kind: 'debrief', payload, createdAt: 0, attempts, error: null });
const send = (payload = debrief(), attempts = 0) => sendDebrief(item(payload, attempts), settings);
const put = (paras: DemoPara[]) => demo.addDoc(id, 'Journal', paras);
const lines = () => demo.lines(id);
const paras = async () => (await getDoc(id)).paras.map((p) => ({ text: p.text, heading: p.heading, bullet: p.bullet }));
const journal = async (now = today) => parseJournal(await getDoc(id), now);

const entryLines = ['Done: wrote tests; went for a walk', 'Mood 7/10, energy 9/10, stress 4/10 (main source: packing)', 'Carry to tomorrow: call the bank'];
const ref = 'App ref: x';
const written = [...entryLines, ref];
const entry = (heading = 3) => [{ text: label(0), heading, bullet: null }, ...[...entryLines, ref].map((text) => ({ text, heading: 0, bullet: null }))];
const moodText = `${label(0)}: mood 7, energy 9, stress 4 (packing)`;

beforeEach(async () => {
  await AsyncStorage.clear();
  seed(demo);
});

test('the entry lands under the intro and the mood line at the top of its log, with everything else untouched', async () => {
  const before = await paras();
  await send();
  const intro = before.findIndex((p) => p.text.startsWith('Newest first. Fields'));
  const log = before.findIndex((p) => p.text === 'Mood and energy log');
  expect(await paras()).toEqual([
    ...before.slice(0, log + 1),
    { text: moodText, heading: 0, bullet: null },
    ...before.slice(log + 1, intro + 1),
    ...entry(),
    ...before.slice(intro + 1),
  ]);
  expect(before[intro + 1].text).toBe(label(-1));
});

test('a doc with the oldest first grows at the bottom of each section', async () => {
  put([
    { text: 'Mood log', heading: 2 },
    { text: `${label(-2)}: mood 5` },
    { text: `${label(-1)}: mood 6` },
    { text: 'Entries', heading: 2 },
    { text: label(-2), heading: 3 },
    { text: 'Done: a' },
    { text: label(-1), heading: 3 },
    { text: 'Done: b' },
    { text: '' },
    { text: 'Ideas', heading: 2 },
    { text: 'Learn chess', bullet: true },
  ]);
  const before = await paras();
  await send();
  expect(await paras()).toEqual([...before.slice(0, 3), { text: moodText, heading: 0, bullet: null }, ...before.slice(3, 8), ...entry(), ...before.slice(8)]);
});

test('the log may sit below the entries', async () => {
  put([{ text: 'Entries', heading: 2 }, { text: label(-1), heading: 3 }, { text: 'Done: a' }, { text: 'Mood log', heading: 2 }, { text: `${label(-1)}: mood 6` }]);
  await send();
  expect(lines()).toEqual(['Entries', label(0), ...written, label(-1), 'Done: a', 'Mood log', moodText, `${label(-1)}: mood 6`]);
});

test('with no entries heading the entry goes beside the days that are there', async () => {
  put([{ text: label(-1), heading: 2 }, { text: 'Done: a' }, { text: label(-2), heading: 2 }, { text: 'Done: b' }]);
  const before = await paras();
  await send();
  expect(await paras()).toEqual([...entry(2), ...before]);
});

test('days at the same level as the entries heading keep their level', async () => {
  put([{ text: 'Entries', heading: 2 }, { text: 'Newest first.' }, { text: label(-1), heading: 2 }, { text: 'Done: a' }]);
  const before = await paras();
  await send();
  expect(await paras()).toEqual([...before.slice(0, 2), ...entry(2), ...before.slice(2)]);
});

test('a doc with no headings gets an entries section at the end and no mood line', async () => {
  put([{ text: 'Some notes' }, { text: 'More notes', bullet: true }]);
  const before = await paras();
  await send();
  expect(await paras()).toEqual([...before, { text: 'Entries', heading: 2, bullet: null }, ...entry()]);
  await sendDebrief({ ...item(debrief({ done: 'second' })), id: 'second' }, settings);
  expect(lines().filter((l) => l === 'Entries')).toHaveLength(1);
});

test('a doc that ends with its mood log keeps both parts in order', async () => {
  put([{ text: 'Mood log', heading: 2 }]);
  await send();
  expect(lines()).toEqual(['Mood log', moodText, 'Entries', label(0), ...written]);
});

test('a heading that only mentions mood is not taken for the log', async () => {
  put([{ text: 'Mood board', heading: 2 }, { text: 'Blue and green' }, { text: 'Entries', heading: 2 }]);
  await send();
  expect(lines()).toEqual(['Mood board', 'Blue and green', 'Entries', label(0), ...written]);
});

test('a section of morning briefs never receives the evening entry', async () => {
  put([{ text: 'Morning briefs', heading: 1 }, { text: label(0), heading: 2 }, { text: 'Rain later.' }]);
  await send();
  expect((await journal()).entries.map((e) => [e.date, e.kind])).toEqual([
    [on(0), 'evening'],
    [on(0), 'morning'],
  ]);
  expect(lines()[2]).toBe('Rain later.');
});

test('blank lines between entries are kept up', async () => {
  put([{ text: 'Entries', heading: 2 }, { text: label(-1), heading: 3 }, { text: 'Done: a' }, { text: '' }, { text: label(-2), heading: 3 }, { text: 'Done: b' }]);
  await send();
  expect(lines().slice(0, 8)).toEqual(['Entries', label(0), ...written, '', label(-1)]);
});

test('an entry for an earlier day goes between its neighbours', async () => {
  await send();
  await sendDebrief({ ...item(debrief({ date: on(-1), done: 'late one', mood: null, energy: null, stress: null })), id: 'late' }, settings);
  const days = (await journal()).entries.filter((e) => e.kind === 'evening').map((e) => [e.date, e.lines[0]]);
  expect(days.slice(0, 3)).toEqual([
    [on(0), entryLines[0]],
    [on(-1), 'Done: late one'],
    [on(-1), 'Done: finished the report and cleaned the kitchen'],
  ]);
  expect(lines().indexOf('Done: late one')).toBeGreaterThan(lines().indexOf(entryLines[0]));
});

test('empty fields are left out and a missing score writes no mood line', async () => {
  const count = lines().length;
  await send(toDebrief({ ...emptyDraft, win: ' slept well \n\n' }, on(0)));
  expect(lines()).toHaveLength(count + 3);
  expect(lines()).toContain('Win: slept well');
});

test('a send whose reply was lost writes once when it is tried again', async () => {
  demo.loseNextReply = true;
  await expect(send()).rejects.toThrow();
  await send(debrief(), 1);
  expect(lines().filter((l) => l === label(0))).toHaveLength(1);
  expect(lines().filter((l) => l === moodText)).toHaveLength(1);
});

test('a retry that never landed still writes, even beside another entry for that day', async () => {
  await sendDebrief({ ...item(debrief({ done: 'something else' })), id: 'earlier' }, settings);
  demo.offline = true;
  await expect(send()).rejects.toThrow();
  demo.offline = false;
  await send(debrief(), 1);
  expect(lines().filter((l) => l === label(0))).toHaveLength(2);
});

test('a doc edited at the same moment keeps that edit', async () => {
  demo.beforeWrite = () => {
    const doc = demo.docs.get(id)!;
    doc.units.unshift(...'Surprise'.split('').map((c) => ({ c, strike: false })), { c: '\n', strike: false, para: { heading: 0, list: false } });
    doc.revision += 1;
  };
  await send();
  expect(lines()[0]).toBe('Surprise');
  expect(lines().filter((l) => l === label(0))).toHaveLength(1);
  expect(lines()[lines().indexOf(label(0)) - 1]).toMatch(/^Newest first. Fields/);
});

test('both parts go in one write', async () => {
  const writes = demo.docs.get(id)!.revision;
  await send();
  expect(demo.docs.get(id)!.revision).toBe(writes + 1);
  await send(debrief(), 1);
  expect(demo.docs.get(id)!.revision).toBe(writes + 1);
});

test('on 1 January a date from last week belongs to last year', () => {
  const now = new Date(2027, 0, 1, 9);
  expect(dayIn('Thu 31 Dec', now)?.date).toBe('2026-12-31');
  expect(dayIn('Fri 1 Jan', now)?.date).toBe('2027-01-01');
  expect(dayIn('2 Jan', now)?.date).toBe('2026-01-02');
  expect(dayIn('Morning brief, Sat 2 Jan', now)?.date).toBe('2027-01-02');
  expect(dayIn('31 Dec', new Date(2026, 11, 31, 9))?.date).toBe('2026-12-31');
});

test('other ways to write a date are read, and impossible ones are not', () => {
  const now = new Date(2026, 11, 18, 20);
  const read = (text: string) => dayIn(text, now)?.date;
  expect(['Thursday, 17th December', 'Dec 17, 2026', '2026-12-17', 'Wed 17 Dec'].map(read)).toEqual(['2026-12-17', '2026-12-17', '2026-12-17', '2025-12-17']);
  expect(['31 Feb', '17 marathons', 'December 2026', ''].map(read)).toEqual([undefined, undefined, undefined, undefined]);
});

test('the demo journal reads into entries, fields and moods', async () => {
  const { entries, moods } = await journal();
  expect(entries.map((e) => [e.date, e.kind])).toEqual([
    [on(-1), 'evening'],
    [on(-1), 'morning'],
    [on(-2), 'evening'],
  ]);
  expect(entries[0].fields).toContainEqual({ label: 'Not done', text: 'gym session' });
  expect(entries[0].fields).toContainEqual({ label: 'Mood', text: '7/10, energy 8/10, stress 3/10 (main source: packing)' });
  expect(entries[1].fields).toEqual([{ label: '', text: 'Three meetings, rain after 3 PM, gym day.' }]);
  expect(moods).toEqual([
    { date: on(-1), mood: 7 },
    { date: on(-2), mood: 6 },
  ]);
});

test('briefs and debriefs nested under a day take its date', async () => {
  put([
    { text: label(0), heading: 2 },
    { text: 'Morning brief', heading: 3 },
    { text: 'Rain later.' },
    { text: label(-1), heading: 2 },
    { text: 'Evening debrief', heading: 3 },
    { text: 'Done', heading: 4 },
    { text: 'groceries', bullet: true },
    { text: 'Mood 99/10' },
  ]);
  const { entries, moods } = await journal();
  expect(entries.map((e) => [e.date, e.kind, e.fields[0]])).toEqual([
    [on(0), 'morning', { label: '', text: 'Rain later.' }],
    [on(-1), 'evening', { label: 'Done', text: 'groceries\nMood 99/10' }],
  ]);
  expect(moods).toEqual([]);
});

test('a day that is only a heading does not count as filled in', async () => {
  put([{ text: label(0), heading: 2 }, { text: '' }]);
  expect((await journal()).entries).toEqual([]);
});

test('a waiting entry shows once, before and after it lands', async () => {
  const waiting = withPending(await journal(), [debrief()]);
  expect(waiting.entries[0]).toMatchObject({ date: on(0), waiting: true, lines: entryLines });
  await send();
  const landed = withPending(await journal(), [debrief()]);
  expect(landed.entries.filter((e) => e.date === on(0))).toHaveLength(1);
  expect(landed.entries[0].waiting).toBeUndefined();
  expect(absorb(landed, debrief())).toBe(landed);
});

test('the form needs one line of text and belongs to yesterday until 4 AM', () => {
  expect([canSave({ ...emptyDraft, mood: 5 }), canSave({ ...emptyDraft, win: ' \n' }), canSave({ ...emptyDraft, win: 'x' })]).toEqual([false, false, true]);
  expect([debriefDay(new Date(2027, 0, 1, 3, 59)), debriefDay(new Date(2027, 0, 1, 4))]).toEqual(['2026-12-31', '2027-01-01']);
});

test('the Today card asks in the evening, shows the brief in the morning and is quiet otherwise', async () => {
  const at = (h: number) => new Date(2026, 11, 18, h);
  const brief = { date: '2026-12-18', kind: 'morning' as const, title: 'Morning brief', fields: [], lines: ['Rain'] };
  const briefed = { ...emptyJournal, entries: [brief] };
  const filled = absorb(briefed, debrief({ date: '2026-12-18' }));
  expect(cardState(briefed, at(8))).toEqual({ show: 'morning', brief });
  expect(cardState(briefed, at(14))).toBeNull();
  expect(cardState(emptyJournal, at(8))).toBeNull();
  expect(cardState(briefed, at(18))).toEqual({ show: 'evening' });
  expect(cardState(filled, at(18))).toBeNull();
  expect(cardState(filled, new Date(2026, 11, 19, 1))).toBeNull();
});

test('before evening the journal opens on today\'s brief unless a debrief is being written', () => {
  const at = (hour: number) => new Date(2026, 11, 20, hour, 30);
  const entry = (date: string, kind: Entry['kind']): Entry => ({ date, kind, title: kind, fields: [], lines: ['Dry and mild'] });
  const brief = entry('2026-12-20', 'morning');
  const entries = [entry('2026-12-20', 'evening'), brief, entry('2026-12-19', 'morning')];
  const idle = { drafting: false, asked: false };
  expect(topBrief(entries, at(9), idle)).toBe(brief);
  expect(topBrief(entries, at(17), idle)).toBe(brief);
  expect(topBrief(entries, at(18), idle)).toBeNull();
  expect(topBrief(entries, at(2), idle)).toBeNull();
  expect(topBrief(entries, at(9), { drafting: true, asked: false })).toBeNull();
  expect(topBrief(entries, at(20), { drafting: true, asked: true })).toBe(brief);
  expect(topBrief(entries.filter((e) => e !== brief), at(9), idle)).toBeNull();
});

test('the mood strip covers 14 days ending today', () => {
  const now = new Date(2026, 11, 18, 20);
  const { days, summary } = moodStrip([{ date: '2026-12-18', mood: 8 }, { date: '2026-12-05', mood: 5 }, { date: '2026-12-04', mood: 1 }], now);
  expect(days).toHaveLength(14);
  expect([days[0], days[13]]).toEqual([{ date: '2026-12-05', mood: 5 }, { date: '2026-12-18', mood: 8 }]);
  expect(summary).toContain('average 6.5 out of 10, lowest 5, highest 8');
});

const typo = (n: number) => dayLabel(addDays(today, n)).replace(/^\w+/, dayLabel(addDays(today, n - 1)).slice(0, 3));

test('one mistyped weekday does not send a new entry to the bottom', async () => {
  put([{ text: 'Entries', heading: 2 }, { text: typo(-1), heading: 3 }, { text: 'Done: a' }, { text: label(-2), heading: 3 }, { text: 'Done: b' }]);
  await send();
  expect(lines()).toEqual(['Entries', label(0), ...written, typo(-1), 'Done: a', label(-2), 'Done: b']);
});

test('what the entries section says about its order beats the order of the mood log', async () => {
  const log = ['Mood log', `${label(-3)}: mood 5`, `${label(-2)}: mood 6`];
  const intro = 'Newest first. One heading per day.';
  put([...log.map((text, i) => ({ text, heading: i === 0 ? 2 : 0 })), { text: 'Entries', heading: 2 }, { text: intro }, { text: label(-1), heading: 3 }, { text: 'Done: a' }]);
  await send();
  expect(lines()).toEqual([...log, moodText, 'Entries', intro, label(0), ...written, label(-1), 'Done: a']);
});

type Block = { text: string; heading?: number } | 'table';

function landed(blocks: Block[], payload: Debrief) {
  let at = 1;
  let text = ' ';
  const content = blocks.map((b) => {
    const startIndex = at;
    const raw = b === 'table' ? '<table>' : `${b.text}\n`;
    at += raw.length;
    text += raw;
    if (b === 'table') return { startIndex, endIndex: at, table: {} };
    return { startIndex, endIndex: at, paragraph: { elements: [{ textRun: { content: raw } }], paragraphStyle: { namedStyleType: b.heading ? `HEADING_${b.heading}` : 'NORMAL_TEXT' } } };
  });
  const doc = parseDoc({ documentId: 'x', tabs: [{ tabProperties: { tabId: 't.0' }, documentTab: { body: { content } } }] });
  for (const r of debriefRequests(doc, payload, today, ref) as any[]) {
    if (r.insertText) text = text.slice(0, r.insertText.location.index) + r.insertText.text + text.slice(r.insertText.location.index);
  }
  return text.slice(1).replace('<table>', '<table>\n').split('\n').slice(0, -1);
}

const plain = () => debrief({ mood: null, energy: null, stress: null, source: '' });
const plainLines = [entryLines[0], entryLines[2], ref];

test('a table at the end of a day stays with that day', () => {
  const out = landed([{ text: 'Entries', heading: 2 }, { text: label(1), heading: 3 }, { text: 'Done: a' }, 'table', { text: 'Ideas', heading: 2 }], plain());
  expect(out).toEqual(['Entries', label(1), 'Done: a', '<table>', label(0), ...plainLines, 'Ideas']);
});

test('a table in an empty entries section stays above the first entry', () => {
  const out = landed([{ text: 'Entries', heading: 2 }, 'table', { text: 'Ideas', heading: 2 }], plain());
  expect(out).toEqual(['Entries', '<table>', label(0), ...plainLines, 'Ideas']);
});

test('a table that ends the doc, and one before the first day, keep their place', () => {
  expect(landed([{ text: 'Entries', heading: 2 }, 'table', { text: '' }], plain())).toEqual(['Entries', '<table>', '', label(0), ...plainLines]);
  expect(landed([{ text: 'Entries', heading: 2 }, 'table', { text: label(-1), heading: 3 }, { text: 'Done: a' }], plain())).toEqual(['Entries', '<table>', label(0), ...plainLines, label(-1), 'Done: a']);
});

test('emoji, pasted line breaks and text that looks like a heading or a date stay inside the entry', async () => {
  put([{ text: '🏃🏽‍♀️ Entries 🎉', heading: 2 }, { text: `${label(-1)} 🥳`, heading: 3 }, { text: 'Done: 🥛🥛' }, { text: 'Ideas 💡', heading: 2 }]);
  const before = await paras();
  const typed = toDebrief({ ...emptyDraft, done: '# Entries\r\n2026-01-01\u2028🥛 milk\u0007\ue000', win: `${label(-3)}: mood 2`, mood: 8 }, on(0));
  await send(typed);
  const after = await paras();
  const typedLines = ['Done: # Entries; 2026-01-01; 🥛 milk', `Win: ${label(-3)}: mood 2`, 'Mood 8/10', ref];
  expect(after).toEqual([before[0], { text: label(0), heading: 3, bullet: null }, ...typedLines.map((text) => ({ text, heading: 0, bullet: null })), ...before.slice(1)]);
  await send(typed, 1);
  expect(await paras()).toEqual(after);
});

test('random docs keep every paragraph, read the entry back and skip it on a retry', async () => {
  let state = 7;
  const roll = (n: number) => (state = (state * 48271) % 2147483647) % n;
  const heads = ['Entries', 'Mood and energy log', 'Morning briefs', 'Evening debriefs', 'Ideas', '', 'Journal', 'Trip 3 May', 'Morning brief'];
  for (let round = 0; round < 1500; round += 1) {
    const doc: DemoPara[] = Array.from({ length: 1 + roll(12) }, () => {
      const kind = roll(6);
      if (kind < 2) return { text: heads[roll(heads.length)], heading: 1 + roll(3) };
      if (kind === 2) return { text: `${roll(4) === 0 ? 'Morning brief, ' : ''}${label(-roll(5))}`, heading: 1 + roll(4) };
      if (kind === 3) return { text: `${label(-roll(5))}: mood ${1 + roll(10)}`, bullet: roll(3) === 0 };
      return { text: ['', 'Done: x 🎉', 'Newest first.', 'Oldest first.'][roll(4)], bullet: roll(3) === 0 };
    });
    put(doc);
    const left = await paras();
    const payload = debrief({ date: on(-roll(3)) });
    await send(payload);
    for (const p of await paras()) if (left.length > 0 && JSON.stringify(left[0]) === JSON.stringify(p)) left.shift();
    const { revision } = demo.docs.get(id)!;
    await send(payload, 1);
    const found = (await journal()).entries.some((e) => e.kind === 'evening' && e.date === payload.date && e.lines.includes(entryLines[0]));
    expect({ doc, left, found, again: demo.docs.get(id)!.revision - revision }).toEqual({ doc, left: [], found: true, again: 0 });
  }
});

test('an undated brief does not hide that the doc runs oldest first', async () => {
  put([
    { text: 'Morning brief', heading: 2 },
    { text: 'Undated' },
    { text: label(-2), heading: 2 },
    { text: 'Done: a' },
    { text: label(-1), heading: 2 },
    { text: 'Done: b' },
    { text: label(-1), heading: 2 },
    { text: 'Done: later' },
  ]);
  expect((await journal()).entries.map((e) => e.lines[0])).toEqual(['Done: later', 'Done: b', 'Done: a', 'Undated']);
});

test('a write the phone delivers twice lands once', async () => {
  demo.deliverTwice = true;
  await send();
  expect(lines().filter((l) => l === label(0))).toHaveLength(1);
  expect(lines().filter((l) => l === moodText)).toHaveLength(1);
});

const failWrite = () => {
  demo.beforeWrite = () => {
    throw new TypeError('Network request failed');
  };
};

test('an entry edited in the doc before the retry is not written again or shown twice', async () => {
  await refreshRemote(journalKey(id), () => journal());
  demo.loseNextReply = true;
  await expect(send()).rejects.toThrow();
  const doc = demo.docs.get(id)!;
  const at = doc.units.map((u) => u.c).join('').indexOf('wrote tests');
  doc.units.splice(at, 0, ...'nearly '.split('').map((c) => ({ c, strike: false })));
  doc.revision += 1;
  await send(debrief(), 1);
  expect(lines().filter((l) => l === label(0))).toHaveLength(1);
  const cached: Journal = JSON.parse((await AsyncStorage.getItem(`pb.remote.${journalKey(id)}`))!).data;
  expect(cached.entries.filter((e) => e.date === on(0)).map((e) => e.lines[0])).toEqual(['Done: nearly wrote tests; went for a walk']);
});

test.each([['identical', debrief()], ['similar', debrief({ done: 'first version' })]])('an entry that never landed is sent beside an earlier %s one', async (_, earlier) => {
  await sendDebrief({ ...item(earlier), id: 'earlier' }, settings);
  failWrite();
  await expect(send()).rejects.toThrow();
  await send(debrief(), 1);
  expect(lines().filter((l) => l === label(0))).toHaveLength(2);
});

test('a different entry added before the retry does not swallow this one', async () => {
  failWrite();
  await expect(send()).rejects.toThrow();
  await sendDebrief({ ...item(debrief({ done: 'another', carry: 'else' })), id: 'other' }, settings);
  await send(debrief(), 1);
  expect(lines().filter((l) => l === label(0))).toHaveLength(2);
});

test('a different entry that shares most lines and lands between attempts does not swallow the retry', async () => {
  failWrite();
  await expect(send()).rejects.toThrow();
  await sendDebrief({ ...item(debrief({ done: 'something else' })), id: 'other' }, settings);
  await send(debrief(), 1);
  expect(lines().filter((l) => l === label(0))).toHaveLength(2);
  expect(lines()).toContain(entryLines[0]);
});

const olderBuildTried = (copiesBefore: number) => AsyncStorage.setItem('pb.tally', JSON.stringify({ x: { [id]: copiesBefore } }));
const oldFormat = (n: number) => [{ text: 'Entries', heading: 2 }, ...Array.from({ length: n }, () => [{ text: label(0), heading: 3 }, ...entryLines.map((text) => ({ text }))]).flat()];

test('an entry an older build wrote without a ref line is not written again on the retry', async () => {
  await olderBuildTried(0);
  put(oldFormat(1));
  await send(debrief(), 1);
  expect(lines().filter((l) => l === label(0))).toHaveLength(1);
  expect(lines()).not.toContain(ref);
});

test('an older build retry that never landed still writes beside an identical earlier entry', async () => {
  await olderBuildTried(1);
  put(oldFormat(1));
  await send(debrief(), 1);
  expect(lines().filter((l) => l === label(0))).toHaveLength(2);
});

test('the ref line stays in the doc and out of the entry the app shows', async () => {
  await send();
  expect(lines()).toContain(ref);
  expect((await journal()).entries[0]).toMatchObject({ date: on(0), kind: 'evening', lines: entryLines });
});

test.each([0, 1])('plain lines written after a bullet at level %i keep no list indent', async (level) => {
  const bullet = (text: string): DemoPara => ({ text, bullet: true, level });
  const docs: DemoPara[][] = [
    [{ text: 'Mood log', heading: 2 }, bullet('Scores'), { text: 'Entries', heading: 2 }, bullet('How to')],
    [{ text: 'Entries', heading: 2 }, bullet('Intro'), { text: label(-1), heading: 3 }, { text: 'Done: a' }, bullet('b')],
    [{ text: 'Entries', heading: 2 }, { text: label(1), heading: 3 }, { text: 'Done: a' }, { text: 'Done: b' }, bullet('c')],
    [bullet('Only a list')],
  ];
  for (const doc of docs) {
    put(doc);
    await send();
    expect(demo.docs.get(id)!.units.filter((u) => u.para?.indent)).toEqual([]);
    expect((await paras()).find((p) => p.text === entryLines[0])).toMatchObject({ heading: 0, bullet: null });
  }
});

test('a debrief still waiting to send can be undone, and not once sending has started', async () => {
  let n = 0;
  const box = createOutbox({ load: async () => [], save: async () => {}, newId: () => `d${(n += 1)}`, now: () => 0 });
  const fail = async () => {
    throw new TypeError('Network request failed');
  };
  box.start({ debrief: fail }, () => null);
  const pending = () => box.items() as OutboxItem<Debrief>[];
  const shown = () => withPending(emptyJournal, pending().map((p) => p.payload)).entries[0];
  await box.add('debrief', debrief());
  await box.add('debrief', debrief({ done: 'another day', date: on(-1) }));
  expect(undoFor(pending(), shown())).toBe('d1');
  expect(await box.remove('d1')).toBe(true);
  expect(pending().map((p) => p.id)).toEqual(['d2']);
  box.start({ debrief: fail }, () => settings);
  await box.flush();
  expect(pending()[0].attempts).toBe(1);
  expect(undoFor(pending(), shown())).toBeNull();
});

test('only a waiting debrief that matches the entry can be undone', () => {
  const waiting = item(debrief());
  expect(undoFor([waiting], withPending(emptyJournal, [debrief({ win: 'other' })]).entries[0])).toBeNull();
});

test('the phone keeps the newest 120 journal entries and 60 moods while the screen keeps them all', async () => {
  const days = Array.from({ length: 200 }, (_, i) => ymd(addDays(new Date(2026, 0, 1), i))).reverse();
  const full: Journal = { entries: days.map((date) => ({ date, kind: 'evening', title: date, fields: [], lines: [] })), moods: days.map((date) => ({ date, mood: 5 })) };
  await refreshRemote(journalKey('long'), async () => full);
  expect(peek(journalKey('long')).data).toEqual(full);
  const stored: Journal = JSON.parse((await AsyncStorage.getItem(`pb.remote.${journalKey('long')}`))!).data;
  expect(stored.entries.map((e) => e.date)).toEqual(days.slice(0, 120));
  expect([stored.entries[119].date, stored.moods.length, stored.moods[0].date, stored.moods[59].date]).toEqual(['2026-03-22', 60, '2026-07-19', '2026-05-21']);
});
