import { DocModel, Para } from '../../../lib/docs';
import { parseBriefs } from '../briefs';

type Row = { text: string; heading?: number; bullet?: boolean };

const docOf = (rows: Row[]): DocModel => ({
  id: 'briefs',
  title: 'Briefs',
  revision: '1',
  paras: rows.map(({ text, heading = 0, bullet = false }, i): Para => ({ start: i * 100, end: i * 100 + text.length + 1, text, heading, bullet: bullet ? 0 : null, struck: false, tabId: '' })),
});

const now = new Date(2026, 11, 20, 9);

test.each<[string, Row[], { date: string; lines: string[] }[]]>([
  ['a blank doc has no briefs', [], []],
  ['a doc of empty lines has no briefs', [{ text: '' }, { text: '' }], []],
  ['one brief with a dot between the words and the date', [{ text: 'Morning brief · Sun 20 Dec 2026', heading: 2 }, { text: 'Rain after 3 PM.' }], [{ date: '2026-12-20', lines: ['Rain after 3 PM.'] }]],
  [
    'several briefs come out newest first whatever their order in the doc',
    [
      { text: 'Morning brief - 2026-12-18', heading: 2 },
      { text: 'First.' },
      { text: 'Morning brief 20 Dec 2026', heading: 2 },
      { text: 'Third.' },
      { text: 'Morning brief · Sat 19 Dec 2026', heading: 2 },
      { text: 'Second.' },
    ],
    [
      { date: '2026-12-20', lines: ['Third.'] },
      { date: '2026-12-19', lines: ['Second.'] },
      { date: '2026-12-18', lines: ['First.'] },
    ],
  ],
  [
    'a heading without a date is not a brief and its text is not taken',
    [{ text: 'Morning brief', heading: 2 }, { text: 'Lost.' }, { text: 'Morning brief 19 Dec 2026', heading: 2 }, { text: 'Kept.' }],
    [{ date: '2026-12-19', lines: ['Kept.'] }],
  ],
  [
    'text before the first brief is left out',
    [{ text: 'Briefs', heading: 1 }, { text: 'Newest first. One heading per day.' }, { text: 'Morning brief 19 Dec 2026', heading: 2 }, { text: 'Kept.' }],
    [{ date: '2026-12-19', lines: ['Kept.'] }],
  ],
  [
    'bullets, plain lines and blank lines stay in order and blank lines drop out',
    [
      { text: 'Morning brief 19 Dec 2026', heading: 3 },
      { text: 'Three things today:' },
      { text: '' },
      { text: 'Team meeting at 10', bullet: true },
      { text: 'Gym after work', bullet: true },
      { text: 'Weather', heading: 4 },
      { text: 'Clear and warm.' },
    ],
    [{ date: '2026-12-19', lines: ['Three things today:', 'Team meeting at 10', 'Gym after work', 'Weather', 'Clear and warm.'] }],
  ],
  ['a brief with only a heading is left out', [{ text: 'Morning brief 19 Dec 2026', heading: 2 }, { text: '' }], []],
  ['a plain line that looks like a brief heading is body text', [{ text: 'Morning brief 19 Dec 2026', heading: 2 }, { text: 'Morning brief 18 Dec 2026' }], [{ date: '2026-12-19', lines: ['Morning brief 18 Dec 2026'] }]],
])('%s', (_, rows, expected) => {
  expect(parseBriefs(docOf(rows), now).map(({ date, lines }) => ({ date, lines }))).toEqual(expected);
});

test('a brief reads into a morning entry with its heading as the title and labelled lines as fields', () => {
  const [brief] = parseBriefs(docOf([{ text: 'Morning brief 19 Dec 2026', heading: 2 }, { text: 'Weather: rain later' }, { text: 'Pack an umbrella', bullet: true }]), now);
  expect(brief).toEqual({
    date: '2026-12-19',
    kind: 'morning',
    title: 'Morning brief 19 Dec 2026',
    lines: ['Weather: rain later', 'Pack an umbrella'],
    fields: [
      { label: 'Weather', text: 'rain later' },
      { label: '', text: 'Pack an umbrella' },
    ],
  });
});

test('a date without a year takes the nearest past year', () => {
  expect(parseBriefs(docOf([{ text: 'Morning brief · Sun 20 Dec', heading: 2 }, { text: 'Today.' }]), now).map((b) => b.date)).toEqual(['2026-12-20']);
});
