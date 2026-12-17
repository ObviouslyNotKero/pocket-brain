import { StyleSheet } from 'react-native';

export const colors = {
  bg: '#0f1115',
  card: '#181b22',
  raised: '#222630',
  line: '#2c313c',
  text: '#f2f3f5',
  dim: '#9aa1ad',
  faint: '#5f6672',
  accent: '#3d8bfd',
  done: '#1f3d2b',
  doneText: '#5ad08a',
  warn: '#f0b44c',
  danger: '#ef5b5b',
};

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  pad: { paddingHorizontal: 16 },
  h1: { color: colors.text, fontSize: 26, fontWeight: '700' },
  h2: { color: colors.text, fontSize: 18, fontWeight: '700' },
  body: { color: colors.text, fontSize: 15 },
  dim: { color: colors.dim, fontSize: 13 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 14, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center' },
  button: { backgroundColor: colors.accent, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  ghost: { backgroundColor: colors.raised, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  ghostText: { color: colors.text, fontWeight: '600', fontSize: 14 },
});
