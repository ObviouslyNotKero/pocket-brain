import AsyncStorage from '@react-native-async-storage/async-storage';
import { act } from 'react';
import { Alert, AlertButton } from 'react-native';
import { createRoot, Root, TestInstance } from 'test-renderer';
import { haptic } from '../../../lib/haptics';
import { StorageRow } from '../StorageRow';

jest.mock('lucide-react-native', () => ({}));
jest.mock('../../../lib/haptics', () => ({ haptic: jest.fn(async () => {}) }));
const mockSetMessage = jest.fn();
jest.mock('../../../state', () => ({ useApp: () => ({ setMessage: mockSetMessage }) }));

const waiting: [string, string] = ['pb.outbox', JSON.stringify([{ id: 'a', kind: 'meal', payload: {}, createdAt: 0, attempts: 1, error: 'no connection' }])];
const workout: [string, string] = ['pb.finished', JSON.stringify([{ id: 'w', synced: false }])];
const cached: [string, string] = ['pb.remote.food', 'x'.repeat(339_986)];

let alerts: { title?: string | null; buttons: AlertButton[] }[] = [];
let root: Root | null = null;

beforeEach(async () => {
  alerts = [];
  jest.mocked(haptic).mockClear();
  mockSetMessage.mockClear();
  jest.spyOn(Alert, 'alert').mockImplementation((title, _message, buttons) => void alerts.push({ title, buttons: buttons ?? [] }));
  await AsyncStorage.clear();
});

afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  jest.restoreAllMocks();
});

const open = async () => {
  root = createRoot();
  await act(async () => root!.render(<StorageRow />));
};

const words = () => root!.container.queryAll((n) => n.type === 'Text').map((n) => n.children.filter((c) => typeof c === 'string').join(''));
const button = () => root!.container.queryAll((n) => n.props.accessibilityRole === 'button')[0];
const tap = (n: TestInstance) => act(async () => (n.props.onClick as (e: object) => void)({ nativeEvent: {}, currentTarget: n, target: n }));

test('the row says how much this phone stores and how much of it is cache', async () => {
  await AsyncStorage.multiSet([waiting, workout, cached]);
  await open();
  expect(words()).toEqual(['Storage', '340 KB on this phone, 340 KB of it cache', 'Clear cache']);
  expect(button().props.accessibilityState).toEqual({ disabled: false });
});

const settle = () => act(() => new Promise((r) => setTimeout(r, 5)));

const answer = async (text: string) => {
  await act(async () => void alerts.pop()!.buttons.find((b) => b.text === text)!.onPress?.());
  await settle();
};

test('clearing asks first and cancel keeps the cache', async () => {
  await AsyncStorage.multiSet([waiting, cached]);
  await open();
  await tap(button());
  expect(alerts.map((a) => a.title)).toEqual(['Clear cache?']);
  await answer('Cancel');
  expect(await AsyncStorage.getItem(cached[0])).toBe(cached[1]);
  expect(words()[1]).toBe('340 KB on this phone, 340 KB of it cache');
  expect(haptic).not.toHaveBeenCalled();
  expect(mockSetMessage).not.toHaveBeenCalled();
});

test('clearing keeps entries waiting to send and workouts, then shows the new size', async () => {
  await AsyncStorage.multiSet([waiting, workout, cached]);
  await open();
  await tap(button());
  await answer('Clear');
  expect(await AsyncStorage.multiGet([waiting[0], workout[0], cached[0]])).toEqual([waiting, workout, [cached[0], null]]);
  expect(haptic).toHaveBeenCalledWith('success');
  expect(mockSetMessage).toHaveBeenCalledWith('Cache cleared. It loads again from Google.');
  expect(words()[1]).toBe('1 KB on this phone, nothing to clear');
  expect(button().props.accessibilityState).toEqual({ disabled: true });
});

const gate = () => {
  let open = () => {};
  const shut = new Promise<void>((r) => (open = r));
  return { shut, open };
};

test('the button is off while the cache is being cleared', async () => {
  await AsyncStorage.multiSet([waiting, cached]);
  await open();
  const remove = jest.mocked(AsyncStorage.multiRemove).getMockImplementation()!;
  const removing = gate();
  jest.spyOn(AsyncStorage, 'multiRemove').mockImplementationOnce(async (keys) => {
    await removing.shut;
    return remove(keys);
  });
  await tap(button());
  await answer('Clear');
  expect(button().props.accessibilityState).toEqual({ disabled: true });
  await tap(button());
  expect(alerts).toEqual([]);
  removing.open();
  await settle();
  expect(words()[1]).toBe('1 KB on this phone, nothing to clear');
});

test('a clear that fails says so and the button works again', async () => {
  await AsyncStorage.multiSet([waiting, cached]);
  await open();
  jest.spyOn(AsyncStorage, 'multiRemove').mockRejectedValueOnce(new Error('disk full'));
  await tap(button());
  await answer('Clear');
  expect(haptic).toHaveBeenCalledWith('reject');
  expect(words()[1]).toBe('340 KB on this phone, 340 KB of it cache');
  expect(button().props.accessibilityState).toEqual({ disabled: false });
});
