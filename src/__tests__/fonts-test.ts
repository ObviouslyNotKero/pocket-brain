import app from '../../app.json';
import { faces } from '../fonts';
import { fonts } from '../theme';

jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));

const used = [...new Set(Object.values(fonts))].sort();

const embedded = () => {
  const plugin = app.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-font');
  const options = (Array.isArray(plugin) ? plugin[1] : {}) as { android?: { fonts?: string[] } };
  return (options.android?.fonts ?? []).map((path) => path.split('/').pop()!.replace(/\.ttf$/, '')).sort();
};

test('the Android build embeds every font the theme uses and no others', () => {
  expect(embedded()).toEqual(used);
});

test('the web demo loads every font the theme uses and no others', () => {
  expect(Object.keys(faces).sort()).toEqual(used);
});
