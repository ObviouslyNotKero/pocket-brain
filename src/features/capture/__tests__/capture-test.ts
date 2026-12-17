import { demo, seed } from '../../../demo/data';
import { demoIds } from '../../../demo/ids';
import { getDoc } from '../../../lib/docs';
import { Settings } from '../../../types';
import { captureOf } from '../logic';
import { sendCapture } from '../send';

const hub = demoIds.hub;
const settings = { links: { hub } } as Settings;
const now = new Date(2026, 11, 18, 14, 5);
const send = (text: string, attempts = 0, id = 'x') =>
  sendCapture({ id, kind: 'capture', payload: captureOf(text, now), createdAt: 0, attempts, error: null }, settings);

beforeEach(() => {
  seed(demo);
});

test('captures land in order at the end of the section as dated bullets', async () => {
  await send('  buy\nmilk ');
  await send('call home');
  const lines = demo.lines(hub);
  const at = lines.indexOf('Quick capture');
  expect(lines.slice(at + 1, at + 5)).toEqual([
    'Inbox: dated bullets. Handled = delete.',
    'Fri 18 Dec, 14:05: buy milk',
    'Fri 18 Dec, 14:05: call home',
    'Key info',
  ]);
  const added = (await getDoc(hub)).paras.slice(at + 2, at + 4);
  expect(added.map((p) => [p.bullet, p.heading])).toEqual([
    [0, 0],
    [0, 0],
  ]);
});

test('a retry after a lost reply adds nothing', async () => {
  demo.loseNextReply = true;
  await expect(send('once')).rejects.toThrow();
  await send('once', 1);
  expect(demo.lines(hub).filter((l) => l.endsWith('once'))).toHaveLength(1);
});

test('a doc without the section gets one at the end', async () => {
  demo.addDoc(hub, 'Plain', [{ text: 'Just text' }]);
  await send('idea');
  expect(demo.lines(hub)).toEqual(['Just text', 'Quick capture', 'Fri 18 Dec, 14:05: idea']);
});

test('a sub-heading inside the section stays below new captures', async () => {
  demo.addDoc(hub, 'Hub', [
    { text: 'Quick capture', heading: 2 },
    { text: 'Old', heading: 3 },
    { text: 'older', bullet: true },
  ]);
  await send('new');
  expect(demo.lines(hub)).toEqual(['Quick capture', 'Fri 18 Dec, 14:05: new', 'Old', 'older']);
});

const landed = (text: string, tab = 0) => demo.lines(hub, tab).filter((l) => l.endsWith(text)).length;
const dropWrite = () => {
  demo.beforeWrite = () => {
    throw new TypeError('Network request failed');
  };
};

test('the second of two identical captures survives a failed first send', async () => {
  await send('milk', 0, 'a');
  dropWrite();
  await expect(send('milk', 0, 'b')).rejects.toThrow();
  await send('milk', 1, 'b');
  expect(landed('milk')).toBe(2);
});

test('a second identical capture whose reply was lost is not written twice', async () => {
  await send('milk', 0, 'a');
  demo.loseNextReply = true;
  await expect(send('milk', 0, 'b')).rejects.toThrow();
  await send('milk', 1, 'b');
  expect(landed('milk')).toBe(2);
});

test('a write the phone delivers twice lands once', async () => {
  demo.deliverTwice = true;
  await send('once');
  expect(landed('once')).toBe(1);
});

test('a retry is recognised when the text held characters Google strips', async () => {
  demo.loseNextReply = true;
  await expect(send('icon \ue001 here')).rejects.toThrow();
  await send('icon \ue001 here', 1);
  expect(landed('here')).toBe(1);
});

test('a section in another tab takes the capture', async () => {
  demo.addDoc(hub, 'Hub', [{ text: 'First tab' }], [{ text: 'Quick capture', heading: 2 }], [{ text: 'Third tab' }]);
  await send('idea');
  expect([demo.lines(hub), landed('idea', 1), demo.lines(hub, 2)]).toEqual([['First tab'], 1, ['Third tab']]);
});

test('an exact quick capture heading wins over another inbox heading', async () => {
  demo.addDoc(hub, 'Hub', [{ text: 'Email inbox rules', heading: 2 }, { text: 'Rule' }, { text: 'Quick capture', heading: 2 }]);
  await send('idea');
  expect(demo.lines(hub)[3]).toContain('idea');
});
