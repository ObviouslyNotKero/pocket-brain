import { StyleSheet } from 'react-native';

export const colors = {
  bg: '#000000',
  card: '#141416',
  raised: '#212125',
  line: '#2C2C31',
  text: '#F5F5F7',
  dim: '#A1A1AA',
  faint: '#85858F',
  accent: '#C8FF4D',
  accentInk: '#10130A',
  white: '#FFFFFF',
  ink: '#0B0B0C',
  good: '#5AD08A',
  goodDim: '#14301F',
  warn: '#F5C542',
  danger: '#FF6B5E',
  dangerDim: '#33191A',
  scrim: '#000000B3',
};

export const hues = {
  gym: '#5AA9FF',
  food: '#FF8A3D',
  tasks: '#C8FF4D',
  calendar: '#F27BC8',
  weather: '#54C7F3',
  dayLog: '#F5C542',
  journal: '#A78BFA',
};

export const fonts = {
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  heavy: 'Manrope_800ExtraBold',
};

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, xxxl: 32 };
export const radius = { card: 22, tile: 14, cell: 6, pill: 999 };
export const tabBarSpace = 96;

export const type = StyleSheet.create({
  display: { color: colors.text, fontFamily: fonts.heavy, fontSize: 44, lineHeight: 52, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  h1: { color: colors.text, fontFamily: fonts.heavy, fontSize: 28, lineHeight: 36, letterSpacing: -0.4 },
  h2: { color: colors.text, fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
  body: { color: colors.text, fontFamily: fonts.medium, fontSize: 16, lineHeight: 23 },
  strong: { color: colors.text, fontFamily: fonts.bold, fontSize: 16, lineHeight: 23 },
  dim: { color: colors.dim, fontFamily: fonts.medium, fontSize: 13, lineHeight: 19 },
  label: { color: colors.dim, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  link: { color: colors.accent, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
});

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  card: { backgroundColor: colors.card, borderRadius: radius.card, padding: space.l, marginBottom: space.m },
  tile: { backgroundColor: colors.raised, borderRadius: radius.tile, padding: space.m },
});
