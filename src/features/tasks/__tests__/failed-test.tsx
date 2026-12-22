import { Children, isValidElement, ReactElement, ReactNode } from 'react';
import { demo, seed } from '../../../demo/data';
import { demoIds } from '../../../demo/ids';
import { ApiError } from '../../../lib/api';
import { createOutbox, OutboxItem } from '../../../lib/outbox';
import { Settings } from '../../../types';
import { Tick } from '../logic';
import { sendTask } from '../send';
import { FailedTicks, UndoBar } from '../TaskRow';

jest.mock('lucide-react-native', () => ({}));

afterEach(() => {
  jest.useRealTimers();
});

const settings = { links: { hub: demoIds.hub } } as Settings;
const tick = (text: string): Tick => ({ text, kind: 'todo', done: true, mode: 'strike', copies: 1 });

type Props = { label?: string; onPress?: () => void; children?: ReactNode };
const all = (node: ReactNode): ReactElement<Props>[] => Children.toArray(node).flatMap((x) => (isValidElement<Props>(x) ? [x, ...all(x.props.children)] : []));

test('a tick Google refuses can be removed where the failure is shown', async () => {
  jest.useFakeTimers();
  seed(demo);
  let n = 0;
  const box = createOutbox({ load: async () => [], save: async () => {}, newId: () => `t${(n += 1)}`, now: () => 0 });
  box.start(
    {
      task: async (x, s) => {
        if (x.payload.text === 'Refused') throw new ApiError(400, 'Invalid requests[0]');
        await sendTask(x, s);
      },
    },
    () => settings,
  );
  await box.add('task', tick('Refused'));
  await box.add('task', tick('Waiting'), 1e6);
  await box.flush();
  const buttons = () => all(FailedTicks({ pending: box.items() as OutboxItem<Tick>[], onRemove: (id) => box.remove(id) })).filter((x) => x.props.label);
  expect(buttons().map((x) => x.props.label)).toEqual(['Remove the change to Refused']);
  await buttons()[0].props.onPress?.();
  expect(box.items().map((x) => (x.payload as Tick).text)).toEqual(['Waiting']);
  expect(buttons()).toEqual([]);
});

test('the undo bar names the task without its date', () => {
  const words = (node: ReactNode): string[] => Children.toArray(node).flatMap((x) => (typeof x === 'string' ? [x] : isValidElement<Props>(x) ? words(x.props.children) : []));
  expect(words(UndoBar({ undo: { title: 'Fri 18 Dec: Buy milk', run: () => {} } })).join('')).toBe('Ticked: Buy milk');
});

test('a failed tick names the task without its date', () => {
  const words = (node: ReactNode): string[] => Children.toArray(node).flatMap((x) => (typeof x === 'string' ? [x] : isValidElement<Props>(x) ? words(x.props.children) : []));
  const item = { id: 'f1', kind: 'task', payload: tick('Fri 18 Dec: Buy milk'), attempts: 1, error: 'Refused' } as unknown as OutboxItem<Tick>;
  const shown = all(FailedTicks({ pending: [item], onRemove: () => {} }));
  expect(words(shown[0].props.children).join('')).toContain('Ticked: Buy milk');
  expect(shown.filter((x) => x.props.label).map((x) => x.props.label)).toEqual(['Remove the change to Buy milk']);
});
