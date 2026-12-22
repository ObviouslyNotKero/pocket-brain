import { act } from 'react';
import { createRoot, TestInstance } from 'test-renderer';
import { Picker } from '../Picker';

let mockReduced = false;

jest.mock('../../lib/motion', () => ({ useReducedMotion: () => mockReduced }));
jest.mock('../../state', () => ({ useApp: () => ({ routines: [], brain: { last: {}, prs: {} } }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('lucide-react-native', () => {
  const { View } = jest.requireActual('react-native');
  const Icon = () => <View />;
  return new Proxy({}, { get: (_, key) => (key === '__esModule' ? false : Icon) });
});

const opening = async () => {
  const root = createRoot();
  await act(async () => root.render(<Picker visible title="Add exercise" onClose={() => {}} onPick={() => {}} />));
  const [modal] = root.container.queryAll((n: TestInstance) => typeof n.type === 'string' && n.props.animationType != null);
  return modal.props.animationType;
};

test('the exercise picker slides in', async () => {
  mockReduced = false;
  expect(await opening()).toBe('slide');
});

test('the exercise picker fades in when reduced motion is on', async () => {
  mockReduced = true;
  expect(await opening()).toBe('fade');
});
