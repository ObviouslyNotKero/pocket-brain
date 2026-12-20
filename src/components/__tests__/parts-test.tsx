import { act, ReactElement } from 'react';
import { StyleSheet } from 'react-native';
import { createRoot, TestInstance } from 'test-renderer';
import { colors, stroke } from '../../theme';
import { List, ListRow } from '../List';
import { Metric } from '../Metric';

jest.mock('lucide-react-native', () => {
  const { View } = jest.requireActual('react-native');
  function ChevronRight() {
    return <View testID="chevron" />;
  }
  return { ChevronRight };
});

const render = async (ui: ReactElement) => {
  const root = createRoot();
  await act(async () => root.render(ui));
  return root.container;
};

type Props = TestInstance['props'];

const find = (tree: TestInstance, test: (props: Props) => boolean) => tree.queryAll((n) => typeof n.type === 'string' && test(n.props));

const flat = (props: Props) => StyleSheet.flatten(props.style) ?? {};

const dividers = (tree: TestInstance) => find(tree, (p) => flat(p).height === stroke.hair && flat(p).backgroundColor === colors.hairline);

test('a list puts one hairline between rows and none around them', async () => {
  const tree = await render(
    <List>
      <ListRow label="Food sheet" />
      <ListRow label="Day log sheet" />
      {null}
      <ListRow label="Gym log" />
    </List>,
  );
  expect(dividers(tree)).toHaveLength(2);
});

test('a row that opens something reads all of it aloud and shows a chevron', async () => {
  const tree = await render(<ListRow label="Food sheet" detail="Linked" value="2,000 kcal" onPress={() => {}} />);
  const row = find(tree, (p) => p.accessibilityRole === 'button');
  expect(row.map((r) => r.props.accessibilityLabel)).toEqual(['Food sheet, Linked, 2,000 kcal']);
  expect(find(tree, (p) => p.testID === 'chevron')).toHaveLength(1);
});

test('a row that acts in place can drop the chevron and a plain row is not a button', async () => {
  const quiet = await render(<ListRow label="Strike through" onPress={() => {}} chevron={false} />);
  expect(find(quiet, (p) => p.testID === 'chevron')).toHaveLength(0);
  const plain = await render(<ListRow label="Signed in" />);
  expect(find(plain, (p) => p.accessibilityRole === 'button')).toHaveLength(0);
});

test('a metric reads as one phrase and colours an over-target number', async () => {
  const tree = await render(<Metric label="Protein" value="12" unit="over 160 g" compare="up 5 from yesterday" tone="danger" />);
  expect(find(tree, (p) => p.accessible === true).map((n) => n.props.accessibilityLabel)).toEqual(['Protein, 12 over 160 g, up 5 from yesterday']);
  const numbers = find(tree, (p) => flat(p).color === colors.danger);
  expect(numbers.length).toBeGreaterThan(0);
});
