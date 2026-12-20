import { arcPath, curve, gaugeArcs, plot } from '../components/shapes';
import { compact, dayWords, recentDays } from '../logic';
import { TextStyle } from 'react-native';
import { colors, hues, look, looks, motion, palette, space, tint, touch, type } from '../theme';

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('text can be read on every surface it sits on', () => {
  const pairs = [colors.bg, colors.card, colors.raised].flatMap((back) => [colors.text, colors.dim, colors.faint, colors.accent, colors.warn, colors.danger, colors.good, ...Object.values(hues)].map((front) => [front, back]));
  pairs.push([colors.ink, colors.white], [colors.danger, colors.dangerDim], [colors.text, colors.capsule], [colors.dim, colors.accentDim]);
  pairs.push(...Object.values(hues).map((h) => [colors.accentInk, h]));
  expect(pairs.filter(([a, b]) => contrast(a, b) < 4.5)).toEqual([]);
});

test('tint adds alpha to a hue', () => {
  expect(tint('#36B6FD')).toBe('#36B6FD2e');
});

test('the gauge lights the segments reached and puts the marker at the value', () => {
  const on = (value: number) => gaugeArcs(value, [1, 1, 1], 200, 10).arcs.map((a) => a.on);
  expect(on(0)).toEqual([false, false, false]);
  expect(on(1 / 3)).toEqual([true, false, false]);
  expect(on(0.5)).toEqual([true, true, false]);
  expect(on(7)).toEqual([true, true, true]);
  expect(on(NaN)).toEqual([false, false, false]);
  expect(gaugeArcs(0.5, [1, 1, 1], 200, 10).knob).toBeCloseTo(0);
  expect(gaugeArcs(1, [1, 1, 1], 200, 10).knob).toBeCloseTo(100);
  expect(arcPath(50, 50, 40, { from: -90, to: 90 })).toBe('M 10.00 50.00 A 40 40 0 0 1 90.00 50.00');
});

test('charts survive one point and flat values', () => {
  expect(plot([5], 100, 40)).toEqual([{ x: 50, y: 20 }]);
  expect(plot([5, 5], 100, 40)).toEqual([{ x: 0, y: 20 }, { x: 100, y: 20 }]);
  expect(curve(plot([1, 2], 100, 40))).toBe('M 0 40 C 50 40 50 0 100 0');
});

test('a date typed badly in the sheet is shown as it is', () => {
  expect([dayWords('2026-03-01'), dayWords('1/3/2026'), dayWords('2026-19-45'), dayWords('')]).toEqual(['Sun 1 Mar', '1/3/2026', '2026-19-45', '']);
});

test('recent days end today and large numbers shorten', () => {
  const days = recentDays(['2026-03-01', '2026-02-27'], 3, new Date(2026, 2, 1));
  expect(days).toEqual([
    { date: '2026-02-27', hit: true },
    { date: '2026-02-28', hit: false },
    { date: '2026-03-01', hit: true },
  ]);
  expect([compact(900.4), compact(9949), compact(9999), compact(12340)]).toEqual(['900', '9949', '10k', '12.3k']);
});

test('the OLED look keeps the page and cards pure black so the screen switches those pixels off', () => {
  expect(look).toBe('oled');
  expect(colors.bg).toBe('#000000');
  expect(colors.card).toBe('#000000');
});

const brightest = (hex: string) => Math.max(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));

test.each(Object.keys(looks) as (keyof typeof looks)[])('the %s look keeps every pair readable', (name) => {
  const p = palette(name);
  const text = [p.text, p.dim, p.faint, p.accent, p.danger, p.warn, p.good];
  const below = (min: number, pairs: string[][]) => pairs.filter(([a, b]) => contrast(a, b) < min).map((x) => x.join(' on '));
  expect(below(4.5, [p.bg, p.raised].flatMap((back) => text.map((front) => [front, back])))).toEqual([]);
  expect(below(4.5, [[p.accentInk, p.accent], [p.text, p.selected]])).toEqual([]);
  expect(below(3, [[p.selected, p.bg], [p.selected, p.raised]])).toEqual([]);
});

test.each(Object.keys(looks) as (keyof typeof looks)[])('the %s look has no surface in the band that smears on OLED', (name) => {
  const p = palette(name);
  expect(p.bg).toBe('#000000');
  expect([p.raised, p.hairline, p.chart, p.selected].filter((c) => brightest(c) <= 0x10)).toEqual([]);
});

test('dim and faint are two clear steps apart', () => {
  expect(contrast(colors.dim, colors.bg) - contrast(colors.faint, colors.bg)).toBeGreaterThan(2);
});

test('area hues are gone: each one is a neutral text colour', () => {
  expect(new Set(Object.values(hues))).toEqual(new Set([colors.dim]));
});

test('type uses three weights and clear size steps', () => {
  const styles: TextStyle[] = Object.values(type);
  expect(new Set(styles.map((s) => s.fontFamily))).toEqual(new Set(['Manrope_400Regular', 'Manrope_600SemiBold', 'Manrope_700Bold']));
  expect([...new Set(styles.map((s) => s.fontSize))].sort((a, b) => Number(a) - Number(b))).toEqual([12, 14, 16, 20, 28, 56]);
  expect(styles.every((s) => s.fontWeight == null)).toBe(true);
});

test('spacing, touch and motion follow the scale', () => {
  expect(Object.values(space)).toEqual([4, 8, 16, 24, 32, 48]);
  expect(touch).toBe(48);
  expect(Object.values(motion.duration).every((ms) => ms <= 250)).toBe(true);
});
