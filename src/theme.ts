import { Easing, StyleSheet, TextStyle } from 'react-native';

const base = {
  bg: '#000000',
  text: '#EDEFF5',
  dim: '#A3A8B5',
  faint: '#81869A',
  accentInk: '#0A0F24',
  danger: '#FF5F57',
  warn: '#FFD60A',
  good: '#45C486',
  scrim: '#000000B3',
};

export const looks = {
  oled: { raised: '#16181E', hairline: '#25282F', chart: '#3A3F4B', selected: '#5163B2', accent: '#AFC1FF', light: '#4766FF', shine: 0.42 },
  glow: { raised: '#141A31', hairline: '#1E2647', chart: '#343E6E', selected: '#5163B2', accent: '#9DAFEB', light: '#3F5BE0', shine: 0.3 },
};

export const palette = (name: keyof typeof looks) => {
  const { shine, ...tints } = looks[name];
  return { ...base, ...tints };
};

export const look: keyof typeof looks = 'oled';
export const shineStrength = looks[look].shine;
const p = palette(look);

export const colors = {
  ...p,
  card: p.bg,
  edge: p.hairline,
  line: p.hairline,
  capsule: p.selected,
  bar: p.chart,
  mono: p.text,
  white: p.text,
  ink: p.accentInk,
  accentDim: p.raised,
  dangerDim: p.raised,
};

export const hues = {
  gym: p.dim,
  food: p.dim,
  tasks: p.dim,
  calendar: p.dim,
  weather: p.dim,
  dayLog: p.dim,
  journal: p.dim,
  recovery: p.dim,
};

export const tint = (hue: string, alpha = 0.18) =>
  `${hue}${Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0')}`;

export const fonts = {
  regular: 'Manrope_400Regular',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  medium: 'Manrope_400Regular',
};

export const space = { xs: 4, s: 8, m: 16, l: 24, xl: 32, xxl: 48 };
export const radius = { cell: 4, field: 12, card: 20, sheet: 28, pill: 999, tile: 12, icon: 12 };
export const stroke = { hair: 1, focus: 2 };
export const touch = 48;
export const tabBarSpace = 104;

export const motion = {
  duration: { press: 100, state: 200, enter: 250 },
  easing: { out: Easing.bezier(0.05, 0.7, 0.1, 1), move: Easing.bezier(0.2, 0, 0, 1) },
};

const figures: TextStyle['fontVariant'] = ['tabular-nums'];
const display: TextStyle = { color: colors.text, fontFamily: fonts.bold, fontSize: 56, lineHeight: 60, letterSpacing: -1.5, fontVariant: figures };
const title: TextStyle = { color: colors.text, fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 };
const metric: TextStyle = { color: colors.text, fontFamily: fonts.bold, fontSize: 28, lineHeight: 32, letterSpacing: -0.4, fontVariant: figures };
const heading: TextStyle = { color: colors.text, fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 };
const caption: TextStyle = { color: colors.dim, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, letterSpacing: 0 };

export const type = StyleSheet.create({
  display,
  title,
  metric,
  heading,
  strong: { color: colors.text, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  body: { color: colors.text, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  button: { color: colors.text, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20 },
  caption,
  label: { color: colors.dim, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18 },
  small: { color: colors.dim, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  link: { color: colors.accent, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  unit: { color: colors.dim, fontFamily: fonts.semibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  hero: display,
  h1: title,
  num: metric,
  h2: heading,
  dim: caption,
});

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  card: { backgroundColor: colors.bg, borderRadius: radius.card, borderWidth: stroke.hair, borderColor: colors.hairline, padding: space.m, marginBottom: space.m },
  tile: { backgroundColor: colors.raised, borderRadius: radius.field, padding: space.m },
  selected: { backgroundColor: colors.selected },
});
