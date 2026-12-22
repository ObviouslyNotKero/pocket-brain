import { act } from 'react';
import { createRoot, TestInstance } from 'test-renderer';
import { WorkoutCard } from '../screens/WorkoutCard';
import { Routine, Workout } from '../types';

const mockApp = {
  active: null as Workout | null,
  brain: { sessionDates: [] as string[], last: {}, prs: {} },
  finished: [],
  routines: [] as Routine[],
  start: jest.fn(),
};

jest.mock('../state', () => ({ useApp: () => mockApp }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('lucide-react-native', () => {
  const { View } = jest.requireActual('react-native');
  const Icon = () => <View />;
  return new Proxy({}, { get: (_, key) => (key === '__esModule' ? false : Icon) });
});

const texts = (tree: TestInstance) =>
  tree
    .queryAll((n) => n.type === 'Text')
    .map((n) => n.children.filter((c) => typeof c === 'string').join(''))
    .filter(Boolean);

const render = async () => {
  const root = createRoot();
  await act(async () => root.render(<WorkoutCard pick />));
  return root;
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 0, 4, 9, 30));
  mockApp.active = null;
  mockApp.routines = [];
});

afterEach(() => jest.useRealTimers());

test('the running workout clock counts every second', async () => {
  mockApp.active = { id: 'w1', title: 'Full body', startedAt: Date.now(), exercises: [], notes: '' };
  const root = await render();
  await act(async () => {
    jest.advanceTimersByTime(20000);
  });
  expect(texts(root.container)).toContain('0:20');
});

test('the start button names the routine it starts', async () => {
  mockApp.routines = [{ id: 'r1', title: 'Full body', exercises: [] }];
  const root = await render();
  expect(texts(root.container)).toContain('Start Full body');
});
