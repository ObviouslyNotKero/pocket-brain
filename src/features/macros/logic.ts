import { hm, pad, stamp, ymd } from '../../dates';
import { cellOf, normal, Table, toRow } from '../../lib/table';
import { asDate, asNum, asTime, Cell } from '../../lib/values';

export const macros = ['kcal', 'protein_g', 'carbs_g', 'fat_g'] as const;
export type Macro = (typeof macros)[number];
export type Amounts = Record<Macro, number | null>;

export const meals = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type Meal = (typeof meals)[number];

export type LogEntry = Amounts & { date: string; time: string; meal: string; food: string; amount: string; logged_at: string };
export type MealPayload = LogEntry & { kcal: number; tz: string; twins?: number };
export type Food = Amounts & { name: string; aliases: string[]; serving: string };
export type FoodLog = { targets: Amounts; foods: Food[]; log: LogEntry[]; header: string[] };

export const noAmounts: Amounts = { kcal: null, protein_g: null, carbs_g: null, fat_g: null };

export const macroInfo: Record<Macro, { label: string; unit: string; max: number; columns: string[] }> = {
  kcal: { label: 'Calories', unit: 'kcal', max: 10000, columns: ['kcal'] },
  protein_g: { label: 'Protein', unit: 'g', max: 1000, columns: ['protein_g', 'protein'] },
  carbs_g: { label: 'Carbs', unit: 'g', max: 1000, columns: ['carbs_g', 'carbs'] },
  fat_g: { label: 'Fat', unit: 'g', max: 1000, columns: ['fat_g', 'fat'] },
};

export const logHeader = ['date', 'time', 'meal', 'food', 'amount', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'source', 'confidence', 'notes', 'logged_at', 'tz'];
export const logColumns = [['date'], ['kcal'], ['food']];

const keepRows = 1000;
const thousands = /^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/;
const spacedThousands = /(\d)\s(?=\d{3}(?!\d))/g;
const commaDecimal = /^\d*,\d+$/;

const decimalPoint = (s: string) => (!thousands.test(s) && commaDecimal.test(s) ? s.replace(',', '.') : s);
const text = (v: unknown) => String(v ?? '').trim();
const plain = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const byMacro = <T>(fn: (m: Macro) => T): Record<Macro, T> => ({ kcal: fn('kcal'), protein_g: fn('protein_g'), carbs_g: fn('carbs_g'), fat_g: fn('fat_g') });

function numberIn(v: unknown): number | null {
  if (typeof v !== 'string') return asNum(v);
  const s = v.trim().replace(spacedThousands, '$1');
  const digits = s.match(/^[~≈]?\s*(-?[\d.,]*\d)/)?.[1] ?? s;
  return asNum(decimalPoint(digits));
}

function loggedAt(v: unknown): string {
  if (typeof v !== 'number') return text(v);
  const secs = Math.round(v * 86400);
  return [asDate(secs / 86400), [secs / 3600, secs / 60, secs].map((n, i) => pad(Math.floor(n) % (i === 0 ? 24 : 60))).join(':')].join(' ');
}

export const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const tidy = (m: Macro, n: number) => (m === 'kcal' ? Math.round(n + 1e-9) : Math.round(n * 10 + 1e-9) / 10);

export const fmt = (n: number) => {
  const [whole, part] = String(n).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ',');
  return part ? `${grouped}.${part}` : grouped;
};

const amountsIn = (t: Table, row: unknown[]): Amounts => byMacro((m) => numberIn(cellOf(t, row, ...macroInfo[m].columns)));

export function parseTargets(t: Table): Amounts {
  const out = { ...noAmounts };
  for (const row of t.rows) {
    const name = plain(text(cellOf(t, row, 'key')));
    const m = macros.find((x) => macroInfo[x].columns.includes(name));
    const value = m ? numberIn(cellOf(t, row, 'value')) : null;
    if (m && value != null && value > 0) out[m] = tidy(m, value);
  }
  return out;
}

export const parseFoods = (t: Table): Food[] =>
  t.rows
    .map((row) => ({
      name: text(cellOf(t, row, 'name')),
      aliases: text(cellOf(t, row, 'aliases'))
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      serving: text(cellOf(t, row, 'serving')),
      ...amountsIn(t, row),
    }))
    .filter((f) => f.name);

export const brokenLog = (titles: string[], tab?: string) => titles.some((t) => normal(t) === 'log') && normal(tab) !== 'log';

export const noLogTab = () => new Error('the log tab needs the columns date, kcal, food');

const parseEntries = (t: Table): LogEntry[] =>
  t.rows
    .map((row) => ({
      date: asDate(cellOf(t, row, 'date')),
      time: asTime(cellOf(t, row, 'time')),
      meal: text(cellOf(t, row, 'meal')).toLowerCase(),
      food: text(cellOf(t, row, 'food')),
      amount: text(cellOf(t, row, 'amount')),
      logged_at: loggedAt(cellOf(t, row, 'logged_at')),
      ...amountsIn(t, row),
    }))
    .filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.date) && (e.food || macros.some((m) => e[m] != null)));

const when = (e: LogEntry) => `${e.date} ${e.time}`;
const inOrder = (log: LogEntry[]) => [...log].sort((a, b) => when(a).localeCompare(when(b)));

export const recentEntries = (t: Table) => inOrder(parseEntries(t)).slice(-keepRows);

const same = (a: LogEntry, b: LogEntry) => a.date === b.date && a.time === b.time && a.food === b.food && a.kcal === b.kcal && a.logged_at === b.logged_at;

export const rowFor = (header: string[], meal: MealPayload): Cell[] =>
  toRow(header, { ...meal, source: 'app', confidence: '', notes: '' }, { protein: 'protein_g', carbs: 'carbs_g', fat: 'fat_g' });

const readBack = (header: string[], meal: MealPayload): LogEntry => parseEntries({ tab: '', header, rows: [rowFor(header, meal)] })[0] ?? meal;

const copiesOf = (log: LogEntry[], meal: MealPayload, header: string[]): number => {
  const expected = readBack(header, meal);
  return log.filter((e) => same(e, expected)).length;
};

const landedIn = (log: LogEntry[], meal: MealPayload, header: string[]) => copiesOf(log, meal, header) > (meal.twins ?? 0);

export const addOnce = (log: LogEntry[], meal: MealPayload, header: string[]) => (landedIn(log, meal, header) ? log : [...log, readBack(header, meal)]);

export const alreadyIn = (t: Table, meal: MealPayload) => landedIn(parseEntries(t), meal, t.header);

export type DayEntry<P> = { entry: LogEntry; waiting: P | null };

export function dayEntries<P extends { payload: MealPayload }>(log: LogEntry[], pending: P[], date: string, header: string[] = logHeader): DayEntry<P>[] {
  const sent = log.filter((e) => e.date === date);
  const unsent = pending.filter((p) => p.payload.date === date && !landedIn(sent, p.payload, header));
  const all: DayEntry<P>[] = [...sent.map((entry) => ({ entry, waiting: null })), ...unsent.map((p) => ({ entry: p.payload, waiting: p }))];
  return all.reverse().sort((a, b) => b.entry.time.localeCompare(a.entry.time));
}

export function withTwins(meal: MealPayload, log: LogEntry[], pending: { payload: MealPayload }[], header: string[] = logHeader): MealPayload {
  const shown = dayEntries(log, pending, meal.date, header).map((x) => (x.waiting ? readBack(header, x.waiting.payload) : x.entry));
  const twins = copiesOf(shown, meal, header);
  return twins > 0 ? { ...meal, twins } : meal;
}

export function undoTarget<P extends { payload: MealPayload }>(item: P, pending: P[], header: string[] = logHeader): P {
  const row = (p: P) => JSON.stringify(rowFor(header, p.payload));
  return pending.filter((p) => row(p) === row(item)).pop() ?? item;
}

export function undoMessage(food: string, removed: boolean, attempts: number): string {
  if (!removed) return 'Too late to undo. That meal is already being sent.';
  return attempts > 0 ? `Removed ${food} from this phone. If it shows up again, delete its row in your sheet.` : `Removed ${food}`;
}

export const totalOf = (entries: LogEntry[]): Record<Macro, number> =>
  byMacro((m) =>
    tidy(
      m,
      entries.reduce((sum, e) => sum + (e[m] ?? 0), 0),
    ),
  );

export type Standing = { state: 'open' | 'left' | 'reached' | 'over'; number: string; words: string; text: string; share: number | null };

export function standing(m: Macro, eaten: number, target: number | null): Standing {
  const { unit } = macroInfo[m];
  const say = (state: Standing['state'], number: string, words: string, share: number | null): Standing => ({
    state,
    number,
    words,
    share,
    text: number ? `${number} ${words}` : words,
  });
  if (target == null) return say('open', fmt(tidy(m, eaten)), `${unit} so far`, null);
  const left = tidy(m, target - eaten);
  const goal = `${fmt(target)} ${unit}`;
  if (left > 0) return say('left', fmt(left), `left of ${goal}`, Math.max(0, eaten / target));
  if (left === 0) return say('reached', '', 'Target reached', 1);
  const extra = fmt(tidy(m, eaten - target));
  if (m === 'protein_g') return say('reached', '', `Target reached, ${extra} ${unit} extra`, 1);
  return say('over', extra, `over ${goal}`, 1);
}

export function recentFoods(log: LogEntry[], known: Food[]): Food[] {
  const seen = new Set(known.map((f) => plain(f.name)));
  const out: Food[] = [];
  for (const { food, amount, kcal, protein_g, carbs_g, fat_g } of inOrder(log).reverse()) {
    if (!food || kcal == null || seen.has(plain(food))) continue;
    seen.add(plain(food));
    out.push({ name: food, aliases: [], serving: amount, kcal, protein_g, carbs_g, fat_g });
  }
  return out;
}

const rank = (f: Food, q: string): number => {
  const names = [f.name, ...f.aliases].map(plain);
  if (names.includes(q)) return 0;
  if (names.some((n) => n.startsWith(q))) return 1;
  return names.some((n) => n.includes(q)) ? 2 : 3;
};

export function searchFoods(query: string, known: Food[], recent: Food[]): Food[] {
  const q = plain(query);
  if (!q) return [];
  const ranked = (foods: Food[]) => [0, 1, 2].flatMap((r) => foods.filter((f) => rank(f, q) === r));
  return [...ranked(known), ...ranked(recent)];
}

export function mealAt(now: Date): Meal {
  const h = now.getHours();
  if (h >= 4 && h < 11) return 'breakfast';
  if (h >= 11 && h < 15) return 'lunch';
  return h >= 17 && h < 22 ? 'dinner' : 'snack';
}

export type Draft = { name: string; base: Food | null; qty: number; meal: Meal | null; fields: Record<Macro, string> };

export const blankDraft: Draft = { name: '', base: null, qty: 1, meal: null, fields: { kcal: '', protein_g: '', carbs_g: '', fat_g: '' } };

const scaled = (base: Food, qty: number) =>
  byMacro((m) => {
    const n = base[m];
    return n == null ? '' : String(tidy(m, n * qty));
  });

export const pickFood = (d: Draft, food: Food): Draft => ({ ...d, name: food.name, base: food, qty: 1, fields: scaled(food, 1) });

export const setName = (d: Draft, name: string): Draft => (d.base ? { ...blankDraft, meal: d.meal, name } : { ...d, name });

export const stepQty = (d: Draft, by: 0.5 | -0.5): Draft => {
  if (!d.base) return d;
  const qty = Math.max(0.5, d.qty + by);
  return { ...d, qty, fields: scaled(d.base, qty) };
};

type Typed = { state: 'blank' } | { state: 'bad' } | { state: 'ok'; value: number };

function typedNumber(m: Macro, input: string): Typed {
  const s = input.trim();
  if (!s) return { state: 'blank' };
  const digits = thousands.test(s) ? s.replace(/,/g, '') : decimalPoint(s);
  if (!/^(\d+\.?\d*|\.\d+)$/.test(digits)) return { state: 'bad' };
  const value = Number(digits);
  return value <= macroInfo[m].max ? { state: 'ok', value: tidy(m, value) } : { state: 'bad' };
}

export const setField = (d: Draft, m: Macro, input: string): Draft => {
  const typed = typedNumber(m, input);
  const base = d.base && { ...d.base, [m]: typed.state === 'ok' ? typed.value / d.qty : null };
  return { ...d, base, fields: { ...d.fields, [m]: input } };
};

export function amountText(serving: string, qty: number): string {
  const counted = serving.match(/^(\d+(?:\.\d+)?) x (.+)$/);
  if (counted) return `${Math.round(Number(counted[1]) * qty * 100) / 100} x ${counted[2]}`;
  if (serving) return `${qty} x ${serving}`;
  return qty === 1 ? '' : `${qty} x 1 serving`;
}

export type ReadDraft = { ok: true; meal: MealPayload } | { ok: false; problem: string };

export function readDraft(d: Draft, now: Date, tz: string): ReadDraft {
  const food = d.name.trim().replace(/\s+/g, ' ');
  if (!food) return { ok: false, problem: 'Add what you ate' };
  const typed = byMacro((m) => typedNumber(m, d.fields[m]));
  const bad = macros.find((m) => typed[m].state === 'bad');
  if (bad) return { ok: false, problem: `Check the ${macroInfo[bad].label.toLowerCase()}. Use a number up to ${fmt(macroInfo[bad].max)}` };
  if (typed.kcal.state !== 'ok') return { ok: false, problem: 'Add the calories' };
  const amounts = byMacro((m) => {
    const t = typed[m];
    return t.state === 'ok' ? t.value : null;
  });
  return {
    ok: true,
    meal: {
      date: ymd(now),
      time: hm(now),
      meal: d.meal ?? mealAt(now),
      food,
      amount: d.base ? amountText(d.base.serving, d.qty) : '',
      ...amounts,
      kcal: typed.kcal.value,
      logged_at: `${stamp(now)}:${pad(now.getSeconds())}`,
      tz,
    },
  };
}

export function afterMeal(d: Draft, eaten: Record<Macro, number>, targets: Amounts): Standing | null {
  const typed = typedNumber('kcal', d.fields.kcal);
  return typed.state === 'ok' ? standing('kcal', eaten.kcal + typed.value, targets.kcal) : null;
}
