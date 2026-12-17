import { StyleSheet } from 'react-native';

export const colors = {
  bg: '#000000',
  card: '#151517',
  edge: '#242427',
  raised: '#232327',
  capsule: '#48484B',
  line: '#2C2C31',
  text: '#FFFFFF',
  dim: '#A1A1A8',
  faint: '#909098',
  mono: '#D3D3D5',
  bar: '#4A4A4E',
  accent: '#AEF341',
  accentInk: '#10130A',
  accentDim: '#1C2610',
  white: '#FFFFFF',
  ink: '#0A0A0A',
  good: '#45C486',
  goodDim: '#12291E',
  warn: '#FFD60A',
  danger: '#FF6A4D',
  dangerDim: '#34160F',
  scrim: '#000000B3',
};

export const hues = {
  gym: '#D3D3D5',
  food: '#FF7A3D',
  tasks: '#AEF341',
  calendar: '#A98BFF',
  weather: '#36B6FD',
  dayLog: '#EECF2F',
  journal: '#E96FC8',
  recovery: '#FE5C86',
};

export const tint = (hue: string, alpha = 0.18) =>
  `${hue}${Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0')}`;

export const fonts = {
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  heavy: 'Manrope_800ExtraBold',
};

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, xxxl: 32 };
export const radius = { card: 26, tile: 16, icon: 10, cell: 7, pill: 999 };
export const tabBarSpace = 104;

export const type = StyleSheet.create({
  hero: { color: colors.text, fontFamily: fonts.bold, fontSize: 64, lineHeight: 72, letterSpacing: -2, fontVariant: ['tabular-nums'] },
  display: { color: colors.text, fontFamily: fonts.bold, fontSize: 44, lineHeight: 52, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  h1: { color: colors.text, fontFamily: fonts.bold, fontSize: 28, lineHeight: 36, letterSpacing: -0.4 },
  num: { color: colors.text, fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.3, fontVariant: ['tabular-nums'] },
  h2: { color: colors.text, fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24 },
  body: { color: colors.text, fontFamily: fonts.medium, fontSize: 16, lineHeight: 23 },
  strong: { color: colors.text, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23 },
  dim: { color: colors.dim, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  label: { color: colors.dim, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  link: { color: colors.accent, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
});

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  card: { backgroundColor: colors.card, borderRadius: radius.card, borderWidth: 1, borderColor: colors.edge, padding: space.l, marginBottom: space.m },
  tile: { backgroundColor: colors.raised, borderRadius: radius.tile, padding: space.m },
});
