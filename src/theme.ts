import { StyleSheet } from 'react-native';

const looks = {
  oled: {
    card: '#000000',
    edge: '#1E2850',
    highlight: '#5470CC',
    raised: '#10152C',
    capsule: '#2E3A72',
    line: '#1A2244',
    bar: '#34407A',
    accent: '#AFC1FF',
    accentDim: '#121A40',
    shine: 0.4,
  },
  glow: {
    card: '#080B14',
    edge: '#161C33',
    highlight: '#34457F',
    raised: '#131931',
    capsule: '#2C3666',
    line: '#1A2140',
    bar: '#323B68',
    accent: '#9DAFEB',
    accentDim: '#141B3D',
    shine: 0.26,
  },
};

export const look: keyof typeof looks = 'oled';
const { shine, ...palette } = looks[look];
export const shineStrength = shine;

export const colors = {
  bg: '#000000',
  text: '#F2F4FA',
  dim: '#A6AECB',
  faint: '#929BBB',
  mono: '#CCD6F7',
  accentInk: '#0A0F24',
  white: '#FFFFFF',
  ink: '#0A0A0A',
  good: '#45C486',
  goodDim: '#12291E',
  warn: '#FFD60A',
  danger: '#FF6A4D',
  dangerDim: '#34160F',
  scrim: '#000000B3',
  ...palette,
};

export const hues = {
  gym: '#CCD6F7',
  food: '#FF7A3D',
  tasks: palette.accent,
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
  dim: { color: colors.dim, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  label: { color: colors.dim, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  link: { color: colors.accent, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
});

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  card: { backgroundColor: colors.card, borderRadius: radius.card, borderWidth: 1, borderColor: colors.edge, borderTopColor: colors.highlight, padding: space.l, marginBottom: space.m },
  tile: { backgroundColor: colors.raised, borderRadius: radius.tile, padding: space.m },
});
