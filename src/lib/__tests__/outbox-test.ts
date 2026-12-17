import { Settings } from '../../types';
import { ApiError } from '../api';
import { createOutbox, OutboxItem, Send } from '../outbox';

const settings = {} as Settings;

const disk = (saved: OutboxItem[] = []) => {
  const state = { saved };
  let n = 0;
  return {
    state,
    open: () =>
      createOutbox({
        load: async () => JSON.parse(JSON.stringify(state.saved)),
        save: async (items) => {
          state.saved = JSON.parse(JSON.stringify(items));
        },
        newId: () => `id-${Date.now()}-${(n += 1)}`,
        now: () => 1,
      }),
  };
};

test('an entry is on disk before add returns', async () => {
  const d = disk();
  await d.open().add('capture', { text: 'milk' });
  expect(d.state.saved.map((x) => x.payload)).toEqual([{ text: 'milk' }]);
});

test('entries send in order and leave the queue', async () => {
  const d = disk();
  const box = d.open();
  const sent: unknown[] = [];
  box.start({ capture: async (x) => void sent.push(x.payload) }, () => settings);
  await box.add('capture', 1);
  await box.add('capture', 2);
  await box.flush();
  expect(sent).toEqual([1, 2]);
  expect(d.state.saved).toEqual([]);
});

test('a failed entry stays, blocks its own kind and lets others through', async () => {
  const box = disk().open();
  const sent: unknown[] = [];
  box.start(
    {
      capture: async () => {
        throw new TypeError('Network request failed');
      },
      meal: async (x) => void sent.push(x.payload),
    },
    () => settings,
  );
  await box.add('capture', 1);
  await box.add('capture', 2);
  await box.add('meal', 3);
  await box.flush();
  expect(sent).toEqual([3]);
  expect(box.items().map((x) => [x.payload, x.error])).toEqual([
    [1, 'no connection'],
    [2, null],
  ]);
});

test('nothing sends while signed out', async () => {
  const box = disk().open();
  const send = jest.fn();
  box.start({ capture: send }, () => null);
  await box.add('capture', 1);
  await box.flush();
  expect(send).not.toHaveBeenCalled();
  expect(box.items()).toHaveLength(1);
});

test('an entry added while another is sending is kept and sent once', async () => {
  const box = disk().open();
  const sent: unknown[] = [];
  let release = () => {};
  const held = new Promise<void>((r) => (release = r));
  const send: Send = async (x) => {
    if (x.payload === 1) await held;
    sent.push(x.payload);
  };
  box.start({ capture: send }, () => settings);
  await box.add('capture', 1);
  await box.add('capture', 2);
  release();
  await box.flush();
  expect(sent).toEqual([1, 2]);
  expect(box.items()).toEqual([]);
});

test('a retry after the app was killed mid-send knows it is a retry', async () => {
  const d = disk();
  const first = d.open();
  first.start({ capture: () => new Promise(() => {}) }, () => settings);
  await first.add('capture', 1);
  await new Promise((r) => setTimeout(r, 5));
  const second = d.open();
  const seen: number[] = [];
  second.start({ capture: async (x) => void seen.push(x.attempts) }, () => settings);
  await second.flush();
  expect(seen).toEqual([1]);
});

test('undo works until the entry is being sent', async () => {
  const box = disk().open();
  const a = await box.add('capture', 1);
  expect(await box.remove(a.id)).toBe(true);
  expect(box.items()).toEqual([]);
  box.start({ capture: () => new Promise(() => {}) }, () => settings);
  const b = await box.add('capture', 2);
  await new Promise((r) => setTimeout(r, 5));
  expect(await box.remove(b.id)).toBe(false);
});

test('a held entry is on disk at once but waits before it sends', async () => {
  const d = disk();
  const box = d.open();
  const sent: unknown[] = [];
  box.start({ task: async (x) => void sent.push(x.payload) }, () => settings);
  const held = await box.add('task', 1, 50);
  await box.flush();
  expect([sent, d.state.saved.length]).toEqual([[], 1]);
  expect(await box.remove(held.id)).toBe(true);
});

test('an entry that could not be saved is not sent behind the back of the error', async () => {
  let full = true;
  let n = 0;
  const sent: unknown[] = [];
  const box = createOutbox({
    load: async () => [],
    save: async () => {
      if (full) throw new Error('disk full');
    },
    newId: () => `id-${(n += 1)}`,
    now: () => 1,
  });
  box.start({ capture: async (x) => void sent.push(x.payload) }, () => settings);
  await expect(box.add('capture', 1)).rejects.toThrow('disk full');
  full = false;
  await box.add('capture', 1);
  await box.flush();
  expect(sent).toEqual([1]);
});

test('an entry Google refuses does not stop the next one of its kind', async () => {
  const box = disk().open();
  const sent: unknown[] = [];
  const send: Send = async (x) => {
    if (x.payload === 1) throw new ApiError(400, 'Invalid requests[0]');
    sent.push(x.payload);
  };
  box.start({ capture: send }, () => settings);
  await box.add('capture', 1);
  await box.add('capture', 2);
  await box.flush();
  expect(sent).toEqual([2]);
  expect(box.items().map((x) => x.payload)).toEqual([1]);
});

test('a held entry still sends after the phone clock is set back', async () => {
  const saved = { id: 'a', kind: 'task', payload: 1, createdAt: 100000, attempts: 0, error: null, holdUntil: 106000 };
  const box = disk([saved]).open();
  const sent: unknown[] = [];
  box.start({ task: async (x) => void sent.push(x.payload) }, () => settings);
  await box.flush();
  expect(sent).toEqual([1]);
});
