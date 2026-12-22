import { addDays, dayLabel, ymd } from '../dates';
import { DemoBackend } from './backend';
import { demoIds } from './ids';

const day = (offset: number) => addDays(new Date(), offset);
const label = (offset: number) => dayLabel(day(offset));

const at = (offset: number, h: number, m = 0) => {
  const d = day(offset);
  d.setHours(h, m, 0, 0);
  return { dateTime: d.toISOString() };
};

const ringDay = (recovery: number, sleepMins: number, score: number, hrv: number, pulse: number, temp: number, steps: number) => [
  { type: 'sleep', object: { score, details: { quick_metrics: [{ type: 'total_sleep', value: sleepMins * 60 }] } } },
  { type: 'recovery_index', object: { value: recovery } },
  { type: 'avg_sleep_hrv', object: { value: hrv } },
  { type: 'sleep_rhr', object: { value: pulse } },
  { type: 'temp', object: { values: [{ value: temp - 0.2 }, { value: temp + 0.2 }] } },
  { type: 'steps', object: { total: steps } },
];

export function seed(demo: DemoBackend): DemoBackend {
  demo.addDoc(demoIds.hub, 'My hub', [
    { text: 'My hub', heading: 1 },
    { text: 'About me', heading: 2 },
    { text: 'Likes long walks', bullet: true },
    { text: 'To-dos and reminders', heading: 2 },
    { text: 'Format: <Weekday d Mon>[, time]: task. Done = delete.' },
    { text: `${label(0)}: Return the parcel`, bullet: true },
    { text: `${label(0)}, 6 PM: Call the dentist`, bullet: true },
    { text: `By ${label(5)} ${day(5).getFullYear()}, 7:45 AM: Finish the online test`, bullet: true },
    { text: `${label(-2)}: Pay the water bill`, bullet: true },
    { text: 'No date: Tidy the photo library', bullet: true },
    { text: `${label(-1)}: Buy stamps`, bullet: true, struck: true },
    { text: 'Goals', heading: 2 },
    { text: 'This week:', bullet: true },
    { text: 'This month: Read two books', bullet: true },
    { text: 'This year: Run a half marathon', bullet: true },
    { text: 'Quick capture', heading: 2 },
    { text: 'Inbox: dated bullets. Handled = delete.' },
    { text: 'Key info', heading: 2 },
    { text: 'Library card renews in March', bullet: true },
  ]);

  demo.addDoc(demoIds.journal, 'Journal', [
    { text: 'Journal', heading: 1 },
    { text: 'Newest first.' },
    { text: 'Mood and energy log', heading: 2 },
    { text: `${label(-1)}: mood 7, energy 8, stress 3 (packing)` },
    { text: `${label(-2)}: mood 6, energy 4, stress 5 (late night)` },
    { text: 'Entries', heading: 2 },
    { text: 'Newest first. Fields: Done, Not done, Win, Lesson, Mood/energy, Goals, Verdict, Carry to tomorrow.' },
    { text: label(-1), heading: 3 },
    { text: 'Done: finished the report and cleaned the kitchen' },
    { text: 'Not done: gym session' },
    { text: 'Win: report went out early' },
    { text: 'Lesson: start the hard thing first' },
    { text: 'Mood 7/10, energy 8/10, stress 3/10 (main source: packing)' },
    { text: 'Verdict: A solid day with one miss.' },
    { text: 'Carry to tomorrow: go to the gym before lunch' },
    { text: `Morning brief, ${label(-1)}`, heading: 3 },
    { text: 'Three meetings, rain after 3 PM, gym day.' },
    { text: label(-2), heading: 3 },
    { text: 'Done: groceries' },
    { text: 'Win: cooked at home' },
    { text: 'Mood 6/10, energy 4/10, stress 5/10 (main source: late night)' },
  ]);

  const head = (offset: number) => ({ text: `=== ${ymd(day(offset))} ===` });
  const page = { text: 'Page: https://example.com/brief' };
  demo.addDoc(demoIds.briefs, 'Briefs', [
    { text: 'One brief a day, newest first.' },
    head(0),
    { text: '## Weather' },
    { text: 'Dry and mild, 22°C, light wind' },
    { text: '## Calendar' },
    { text: '- 10:00 Team meeting' },
    { text: '- 16:00 Dentist' },
    { text: '## To-dos' },
    { text: '- Finish the slides before lunch' },
    { text: '## Gym' },
    { text: '- Push day, 3 workouts left this week' },
    page,
    { text: '' },
    head(-1),
    { text: '## Weather' },
    { text: 'Rain after 3 PM, take an umbrella' },
    { text: '## Calendar' },
    { text: '- Three meetings' },
    { text: '## Carry over' },
    { text: '- Book the car service' },
    page,
    { text: '' },
    head(-2),
    { text: '## Weather' },
    { text: 'Sunny and warm' },
    { text: '## Notes' },
    { text: 'Quiet day. Good time for the long report.' },
    page,
  ]);

  const today = ymd(day(0));
  const yesterday = ymd(day(-1));
  const added = ymd(day(-7));

  demo.addBook(demoIds.dayLog, {
    log: [
      ['date', 'start', 'end', 'mins', 'activity', 'category', 'notes', 'logged_at', 'source', 'tz'],
      [yesterday, '09:00', '09:00', 0, 'Woke up', 'Sleep', '', `${yesterday} 09:05`, 'voice', 'UTC'],
      [today, '08:00', '08:45', 45, 'Breakfast', 'Meals', 'eggs', `${today} 08:50`, 'voice', 'UTC'],
      [today, '09:00', '11:00', 120, 'Wrote the report', 'Work', '', `${today} 11:00`, 'voice', 'UTC'],
    ],
  });

  demo.addBook(demoIds.macros, {
    log: [
      ['date', 'time', 'meal', 'food', 'amount', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'source', 'confidence', 'notes', 'logged_at', 'tz'],
      [today, '08:20', 'breakfast', 'three eggs on toast', '1 plate', 420, 24, 32, 20, 'photo', 'med', '', `${today} 08:25`, 'UTC'],
      [today, '12:40', 'lunch', 'chicken rice', '1 plate', 1365, 62, 160, 50, 'photo', 'med', '', `${today} 12:45`, 'UTC'],
    ],
    targets: [
      ['key', 'value', 'human', 'written_by'],
      ['kcal', 2000, 'daily calories', 'demo'],
      ['protein_g', 160, 'daily protein, grams', 'demo'],
      ['carbs_g', 345, 'daily carbs, grams', 'demo'],
      ['fat_g', 75, 'daily fat, grams', 'demo'],
      ['status', 'set', '', 'demo'],
    ],
    foods: [
      ['name', 'aliases', 'serving', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'source', 'added_on', 'times_used', 'notes', 'venue'],
      ['egg', 'eggs, boiled egg', '1 large (50 g)', 72, 6.3, 0.4, 4.8, 'estimate', added, 0, '', ''],
      ['white bread', 'toast, bread', '1 slice (30 g)', 80, 2.7, 15, 1, 'estimate', added, 0, '', ''],
      ['banana', '', '1 medium', 105, 1.3, 27, 0.4, 'estimate', added, 0, '', ''],
    ],
  });

  const past = (n: number, weight: number, reps: number) => [ymd(day(-n)), `demo-${n}`, 'Squat (Barbell)', 1, 'normal', weight, reps, '', '', '', '', 'demo'];

  demo.addBook(demoIds.gym, {
    sessions: [
      ['date', 'start', 'end', 'mins', 'title', 'exercises', 'sets', 'volume_kg', 'source', 'workout_id', 'notes', 'synced_at', 'tz'],
      ...[16, 12, 9, 5, 2].map((n) => [ymd(day(-n)), '18:00', '19:00', 60, 'Full body', 3, 9, 4200, 'demo', `demo-${n}`, '', '', 'UTC']),
    ],
    sets: [
      ['date', 'workout_id', 'exercise', 'set_no', 'set_type', 'weight_kg', 'reps', 'distance_m', 'duration_s', 'rpe', 'e1rm_kg', 'source'],
      past(16, 50, 6),
      past(12, 52.5, 6),
      past(9, 52.5, 8),
      past(5, 55, 6),
      past(2, 55, 8),
    ],
    prs: [
      ['exercise', 'best_weight_kg', 'reps_at_best', 'best_e1rm_kg', 'e1rm_set', 'date', 'workout_id', 'updated_at'],
      ['Squat (Barbell)', 55, 8, 69.7, '55x8', ymd(day(-2)), 'demo-2', ''],
    ],
  });

  demo.calendars = [
    { id: 'demo@example.com', summary: 'Personal', primary: true, selected: true, backgroundColor: '#5AA9FF' },
    { id: 'work@example.com', summary: 'Work', selected: true, backgroundColor: '#F27BC8' },
  ];
  demo.events = [
    { calendar: 'demo@example.com', id: 'e1', summary: 'Trip to the coast', start: { date: today }, end: { date: ymd(day(2)) } },
    { calendar: 'work@example.com', id: 'e2', summary: 'Team standup', start: at(0, 9, 30), end: at(0, 10) },
    { calendar: 'demo@example.com', id: 'e3', summary: 'Dinner with friends', location: 'Harbour Grill', start: at(0, 19), end: at(0, 21) },
  ];
  demo.ring = {
    status: 200,
    days: {
      [ymd(day(-6))]: ringDay(64, 412, 70, 48, 60, 34.4, 7200),
      [ymd(day(-5))]: ringDay(71, 455, 79, 52, 58, 34.6, 9100),
      [ymd(day(-4))]: ringDay(58, 372, 62, 44, 62, 34.9, 5400),
      [ymd(day(-3))]: ringDay(66, 430, 74, 50, 59, 34.5, 8300),
      [ymd(day(-2))]: ringDay(74, 468, 82, 54, 57, 34.3, 10400),
      [ymd(day(-1))]: ringDay(69, 441, 76, 51, 59, 34.6, 6900),
      [ymd(day(0))]: ringDay(82, 492, 88, 60, 55, 34.5, 3200),
    },
  };
  return demo;
}

export const demo = seed(new DemoBackend());
