import { act } from 'react';
import { createRoot, TestInstance } from 'test-renderer';
import { SettingsScreen } from '../screens/Settings';
import { linkInfo } from '../source';
import { FinishedWorkout, Settings } from '../types';

const mockApp = {
  account: { email: 'someone@example.com', name: null } as { email: string; name: null } | null,
  settings: {} as Settings,
  setSettings: jest.fn(),
  access: { sheets: true, docs: true, calendar: true },
  allow: jest.fn(async () => true),
  finished: [] as Partial<FinishedWorkout>[],
  signIn: jest.fn(),
  signOut: jest.fn(),
  syncAll: jest.fn(),
  refresh: jest.fn(),
};

jest.mock('../state', () => ({ useApp: () => mockApp }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('../features/ring/Settings', () => ({ RingSettings: () => null }));
jest.mock('../lib/updates', () => ({ updateLabel: () => 'App code: built-in' }));
jest.mock('../components/Screen', () => {
  const { View } = jest.requireActual('react-native');
  return { Screen: ({ children }: { children: unknown }) => <View>{children}</View> };
});
jest.mock('lucide-react-native', () => {
  const { View } = jest.requireActual('react-native');
  const Icon = () => <View />;
  return new Proxy({}, { get: (_, key) => (key === '__esModule' ? false : Icon) });
});

const base = (): Settings => ({
  writeToSheet: false,
  sheetId: 'gymsheet000000000000000',
  links: { hub: 'tasksdoc0000000000000000', dayLog: '', macros: 'foodsheet00000000000000', journal: 'journaldoc000000000000', briefs: '' },
  taskDone: 'strike',
  calendar: false,
  haptics: true,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockApp.account = { email: 'someone@example.com', name: null };
  mockApp.settings = base();
  mockApp.access = { sheets: true, docs: true, calendar: true };
  mockApp.finished = [];
});

const render = async () => {
  const root = createRoot();
  await act(async () => root.render(<SettingsScreen />));
  return root.container;
};

const textOf = (n: TestInstance): string => {
  const c = n.props.children;
  if (typeof c === 'string' || typeof c === 'number') return String(c);
  return Array.isArray(c) ? c.filter((x) => typeof x === 'string' || typeof x === 'number').join('') : '';
};

const texts = (tree: TestInstance) => tree.queryAll((n) => n.type === 'Text').map(textOf);

const buttons = (tree: TestInstance, title: string) => tree.queryAll((n) => n.props.accessibilityRole === 'button' && n.queryAll((t) => t.type === 'Text' && textOf(t) === title).length > 0);

const press = (n: TestInstance) => act(async () => n.props.onClick({}));

const field = (tree: TestInstance, label: string) => tree.queryAll((n) => n.type === 'TextInput' && n.props.accessibilityLabel === label)[0];

const row = (tree: TestInstance, label: string) => tree.queryAll((n) => n.props.accessibilityRole === 'button' && String(n.props.accessibilityLabel).startsWith(label))[0];

const waiting = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `w${i}`, synced: false, trial: false }));

test('the send button says how many workouts are waiting', async () => {
  mockApp.finished = waiting(1);
  expect(buttons(await render(), 'Send 1 workout')).toHaveLength(1);

  mockApp.finished = waiting(2);
  const tree = await render();
  const send = buttons(tree, 'Send 2 workouts');
  expect(send).toHaveLength(1);
  await press(send[0]);
  expect(mockApp.syncAll).toHaveBeenCalledTimes(1);
});

test('a source that is not set up shows its setup text and a paste field', async () => {
  const tree = await render();
  expect(texts(tree)).toContain(linkInfo.dayLog.about);
  expect(field(tree, 'Day log sheet link')).toBeDefined();
});

test('a linked source hides its setup text and paste field until its row is tapped', async () => {
  const tree = await render();
  expect(texts(tree)).not.toContain(linkInfo.macros.about);
  expect(field(tree, 'Food sheet link')).toBeUndefined();

  await press(row(tree, 'Food sheet'));
  expect(field(tree, 'Food sheet link')).toBeDefined();
  expect(texts(tree)).not.toContain(linkInfo.macros.about);
});

test('a linked source without access offers Allow access for it', async () => {
  mockApp.access = { sheets: true, docs: false, calendar: true };
  mockApp.settings = { ...base(), links: { ...base().links, journal: '' } };
  const tree = await render();
  const allow = buttons(tree, 'Allow access');
  expect(allow).toHaveLength(1);
  await press(allow[0]);
  expect(mockApp.allow).toHaveBeenCalledWith('docs');
});

test('pasting a link saves its id and asks for access', async () => {
  const tree = await render();
  const input = field(tree, 'Day log sheet link');
  await act(async () => input.props.onChangeText('https://docs.google.com/spreadsheets/d/daylogsheet0000000000000/edit'));
  await act(async () => field(tree, 'Day log sheet link').props.onSubmitEditing());
  expect(mockApp.setSettings).toHaveBeenCalledWith({ ...base(), links: { ...base().links, dayLog: 'daylogsheet0000000000000' } });
  expect(mockApp.allow).toHaveBeenCalledWith('sheets');
});

test('the App section shows how much this phone stores and offers to clear the cache', async () => {
  const tree = await render();
  expect(texts(tree)).toContain('Storage');
  expect(buttons(tree, 'Clear cache')).toHaveLength(1);
});

test('the vibration switch turns haptics off in settings', async () => {
  const tree = await render();
  const toggle = tree.queryAll((n) => n.props.accessibilityLabel === 'Vibrate on taps and saves' && typeof n.props.onChange === 'function')[0];
  expect(toggle).toBeDefined();
  expect(toggle.props.value).toBe(true);
  await act(async () => toggle.props.onChange({ nativeEvent: { value: false } }));
  expect(mockApp.setSettings).toHaveBeenCalledWith(expect.objectContaining({ haptics: false }));
});
