import { DemoPara } from '../../../demo/backend';
import { demo, seed } from '../../../demo/data';
import { demoIds } from '../../../demo/ids';
import { getDoc } from '../../../lib/docs';
import { Settings } from '../../../types';
import { applyTick, forToday, groupTasks, parseLine, parseTasks, Task, Tick, toggle, whenLabel } from '../logic';
import { sendTask } from '../send';

const hub = demoIds.hub;
const now = new Date(2026, 11, 18, 10, 0);
const settings = { links: { hub } } as Settings;
const item = (payload: Tick, attempts = 0) => ({ id: 'x', kind: 'task', payload, createdAt: 0, attempts, error: null });
const line = (text: string) => parseLine(text, 'todo', false, now);
const load = async () => parseTasks(await getDoc(hub), now);
const bullets = (...texts: string[]): DemoPara[] => texts.map((text) => ({ text, bullet: true }));
const pick = (tasks: Task[], title: string) => tasks.find((t) => t.title === title)!;

beforeEach(() => {
  seed(demo);
});

test.each([
  ['Fri 18 Dec: Post the parcel', '2026-12-18', null, false, 'Post the parcel'],
  ['Fri 18 Dec, 11 PM: Fly out, lands 7:10 AM Sat 19', '2026-12-18', '23:00', false, 'Fly out, lands 7:10 AM Sat 19'],
  ['Sun 30 May 2027, 2:30 AM (late night Sat 29 May): Fly home', '2027-05-30', '02:30', false, 'Fly home'],
  ['By Sun 3 Jan 2027, 7:47 AM local: Do the test', '2027-01-03', '07:47', true, 'Do the test'],
  ['By Fri 8 Jan (optional): Apply again', '2027-01-08', null, true, 'Apply again'],
  ['Sat 26 Dec, morning: Pack', '2026-12-26', null, false, 'Pack'],
  ['Tue 5 Jan, 12 AM: Midnight job', '2027-01-05', '00:00', false, 'Midnight job'],
])('reads the date in "%s"', (text, date, time, by, title) => {
  expect(line(text)).toMatchObject({ due: { date, time, by }, title });
});

test.each(['Waiting on the outcome: call them', 'Read https://example.com today', '31 Feb: impossible', 'Buy 3 marbles: the big ones', ''])(
  'leaves "%s" whole',
  (text) => {
    expect(line(text)).toMatchObject({ due: null, title: text });
  },
);

test('only bullets under the matching headings are tasks', async () => {
  const tasks = await load();
  expect(tasks.map((t) => t.title)).toEqual([
    'Return the parcel',
    'Call the dentist',
    'Finish the online test',
    'Pay the water bill',
    'Tidy the photo library',
    'Buy stamps',
    'Read two books',
    'Run a half marathon',
  ]);
  expect(tasks.filter((t) => t.done).map((t) => t.title)).toEqual(['Buy stamps']);
});

test('tasks are grouped by when they are due', () => {
  const tasks = ['Sat 26 Dec: later', 'Thu 17 Dec: late', 'Fri 18 Dec, 6 PM: evening', 'Fri 18 Dec, 9 AM: early', 'Fri 25 Dec: week', 'No date: whenever'].map(line);
  expect(groupTasks(tasks, now).map((g) => [g.title, ...g.tasks.map((t) => t.title)])).toEqual([
    ['Late', 'late'],
    ['Today', 'early', 'evening'],
    ['Next 7 days', 'week'],
    ['Later', 'later'],
    ['No date', 'whenever'],
  ]);
  expect(forToday(tasks, now).map((t) => t.title)).toEqual(['late', 'early', 'evening', 'week']);
});

test('labels say when in plain words', () => {
  const labels = ['Wed 16 Dec: a', 'Fri 18 Dec, 6:30 PM: a', 'By Sat 19 Dec: a', 'By Sun 3 Jan: a'].map((t) => whenLabel(line(t), now));
  expect(labels).toEqual(['2 days late', 'Today, 6:30 PM', 'By tomorrow', 'By Sun 3 Jan']);
});

test('ticking strikes the line and unticking clears it', async () => {
  const flip = async () => {
    const tasks = await load();
    await sendTask(item(toggle(tasks, pick(tasks, 'Return the parcel'), 'strike')), settings);
    return pick(await load(), 'Return the parcel').done;
  };
  expect(await flip()).toBe(true);
  expect(await flip()).toBe(false);
});

test('delete mode removes only that line, and only the text of a labelled goal', async () => {
  const before = demo.lines(hub);
  const tasks = await load();
  await sendTask(item(toggle(tasks, pick(tasks, 'Return the parcel'), 'delete')), settings);
  await sendTask(item(toggle(tasks, pick(tasks, 'Read two books'), 'delete')), settings);
  expect(demo.lines(hub)).toEqual(
    before.filter((l) => !l.endsWith('Return the parcel')).map((l) => (l === 'This month: Read two books' ? 'This month:' : l)),
  );
});

test('a retry after a lost reply does not take a second identical line', async () => {
  demo.addDoc(hub, 'Hub', [{ text: 'Tasks', heading: 2 }, ...bullets('Water plants', 'Water plants', 'Cook')]);
  const tasks = await load();
  const tick = toggle(tasks, tasks[0], 'delete');
  demo.loseNextReply = true;
  await expect(sendTask(item(tick), settings)).rejects.toThrow();
  await sendTask(item(tick, 1), settings);
  expect(demo.lines(hub)).toEqual(['Tasks', 'Water plants', 'Cook']);
});

test('ticking both copies of a line takes both', async () => {
  demo.addDoc(hub, 'Hub', [{ text: 'Tasks', heading: 2 }, ...bullets('Water plants', 'Water plants', 'Cook')]);
  const tasks = await load();
  const first = toggle(tasks, tasks[0], 'delete');
  const left = applyTick(tasks, first);
  const second = toggle(left, left[0], 'delete');
  await sendTask(item(first), settings);
  await sendTask(item(second), settings);
  expect(demo.lines(hub)).toEqual(['Tasks', 'Cook']);
});

test('a task that was edited or removed elsewhere changes nothing', async () => {
  const before = demo.lines(hub);
  await sendTask(item({ text: 'Gone', kind: 'todo', done: true, mode: 'delete', copies: 1 }), settings);
  expect(demo.lines(hub)).toEqual(before);
});
