import AsyncStorage from '@react-native-async-storage/async-storage';
import { demo, seed } from '../demo/data';
import { demoIds } from '../demo/ids';
import { absorbWorkout, e1rm, emptyBrain, fillFromHints, findPrs, finishWorkout, fmtSet, newExercise, nextRoutine, recordWords, routineOf, setWords, startWorkout, weekWords } from '../logic';
import { docIdFrom, sheetIdFrom } from '../links';
import { rowsToRoutines, routinesToRows } from '../routineSheet';
import { seedRoutines } from '../data/routines';
import { pull, pullRoutines, push, pushRoutines } from '../sheets';
import { store } from '../storage';
import { Brain, FinishedWorkout, Routine, SetType } from '../types';

const gym = demoIds.gym;

const workout = () => {
  const w = startWorkout(seedRoutines[0], emptyBrain());
  const squat = w.exercises[0];
  squat.sets = squat.sets.map((s, i) => ({ ...fillFromHints({ ...s, weight: i === 0 ? '20' : '60', reps: '5' }), done: true }));
  return finishWorkout(w, emptyBrain(), false).done;
};

const squats = (sets: [string, string, SetType?][], brain: Brain = emptyBrain()): FinishedWorkout => {
  const w = startWorkout(null, brain);
  const ex = newExercise('Squat (Barbell)', 'weight', emptyBrain());
  w.exercises = [{ ...ex, sets: sets.map(([weight, reps, type], i) => ({ ...ex.sets[0], id: String(i), type: type ?? 'normal', weight, reps, done: true })) }];
  return finishWorkout(w, brain, false).done;
};

const routine = (title: string, name: string, weight = 50): Routine => ({
  id: `id-${title}`,
  title,
  exercises: [{ name, kind: 'weight', sets: [{ type: 'normal', weight, reps: 8 }], rest: 90 }],
});

const header = ['routine', 'exercise', 'kind', 'sets', 'rep_min', 'rep_max', 'rest_s', 'superset', 'step_kg', 'note'];
const routineRow = (title: string, name: string, sets = '50x8') => [title, name, 'weight', sets, '', '', 90, '', '', ''];
const sheetRoutines = () =>
  demo
    .rows(gym, 'routines')
    .slice(1)
    .filter((r) => r.some((c) => c !== '' && c != null));
const giveRoutines = (...rows: unknown[][]) => demo.books.get(gym)!.set('routines', [header, ...rows]);

beforeEach(async () => {
  seed(demo);
  demo.loseNextReply = false;
  demo.beforeWrite = null;
  await AsyncStorage.clear();
});

test('volume leaves out warm-ups and e1RM is Epley up to 12 reps', () => {
  expect(workout().volume).toBe(900);
  expect([e1rm(60, 5), e1rm(60, 12), e1rm(60, 13)]).toEqual([70, 84, null]);
});

test('sending a workout twice writes it once', async () => {
  const f = workout();
  await push(gym, f);
  await push(gym, f);
  expect(demo.rows(gym, 'sessions').filter((r) => r[9] === f.id)).toHaveLength(1);
  expect(demo.rows(gym, 'sets').filter((r) => r[1] === f.id)).toHaveLength(4);
  expect(demo.rows(gym, 'prs').find((r) => r[6] === f.id)?.slice(0, 3)).toEqual(['Squat (Barbell)', 60, 5]);
});

test('a workout whose sets never arrived is completed on the next try', async () => {
  const f = workout();
  demo.loseNextReply = true;
  await expect(push(gym, f)).rejects.toThrow();
  expect(demo.rows(gym, 'sets').filter((r) => r[1] === f.id)).toHaveLength(0);
  await push(gym, f);
  expect(demo.rows(gym, 'sessions').filter((r) => r[9] === f.id)).toHaveLength(1);
  expect(demo.rows(gym, 'sets').filter((r) => r[1] === f.id)).toHaveLength(4);
});

test('history loads the last session per exercise', async () => {
  const brain = await pull(gym);
  expect(brain.last['Squat (Barbell)'].sets).toEqual([{ type: 'normal', weight: 55, reps: 8, meters: null, seconds: null }]);
  expect(brain.sessionDates).toHaveLength(5);
});

test('routines survive a trip through the sheet', () => {
  expect(rowsToRoutines(routinesToRows(seedRoutines), seedRoutines)).toEqual(seedRoutines);
});

test('the next routine follows the last one done', () => {
  const [a] = seedRoutines;
  const b = { ...a, id: 'b', title: 'Pull' };
  expect(nextRoutine([a, b], [])?.title).toBe(a.title);
  expect(nextRoutine([a, b], [{ ...workout(), title: a.title }])?.title).toBe('Pull');
  expect(nextRoutine([], [])).toBeNull();
});

test('links and bare ids are accepted, other kinds of links are not', () => {
  const id = 'a'.repeat(30);
  expect(docIdFrom(`https://docs.google.com/document/d/${id}/edit?tab=t.0`)).toBe(id);
  expect(docIdFrom(`https://docs.google.com/document/u/1/d/${id}/edit`)).toBe(id);
  expect(sheetIdFrom(id)).toBe(id);
  expect(sheetIdFrom(`https://docs.google.com/document/d/${id}/edit`)).toBe('');
});

test.each([2, 3])('a lost reply on write %i of a workout never writes it twice', async (lost) => {
  const f = squats([['60', '5']]);
  let writes = 0;
  const arm = () => {
    writes += 1;
    if (writes === lost) demo.loseNextReply = true;
    else demo.beforeWrite = arm;
  };
  demo.beforeWrite = arm;
  await expect(push(gym, f)).rejects.toThrow();
  await push(gym, f);
  expect(demo.rows(gym, 'sessions').filter((r) => r[9] === f.id)).toHaveLength(1);
  expect(demo.rows(gym, 'sets').filter((r) => r[1] === f.id)).toHaveLength(1);
  expect(demo.rows(gym, 'prs').filter((r) => r[0] === 'Squat (Barbell)')).toHaveLength(1);
});

test('tabs that were added without headers get them before a workout lands', async () => {
  demo.addBook('half-made', { sessions: [], sets: [], prs: [], routines: [] });
  const f = squats([['60', '5']]);
  await push('half-made', f);
  await push('half-made', f);
  expect(demo.rows('half-made', 'sessions').map((r) => r[9])).toEqual(['workout_id', f.id]);
  expect(demo.rows('half-made', 'sets').map((r) => r[1])).toEqual(['workout_id', f.id]);
  expect((await pull('half-made')).prs['Squat (Barbell)'].weight).toBe(60);
});

test('a sheet with no gym tabs gets them when a workout or routine is sent', async () => {
  demo.addBook('empty-one', { notes: [['mine']] });
  demo.addBook('empty-two', { notes: [['mine']] });
  await push('empty-one', squats([['60', '5']]));
  await pushRoutines('empty-two', [routine('Legs', 'Squat')]);
  expect(demo.rows('empty-one', 'sets')).toHaveLength(2);
  expect(demo.rows('empty-two', 'routines')).toHaveLength(2);
});

test('a better record already in the sheet is never lowered', async () => {
  demo.rows(gym, 'prs')[1] = ['Squat (Barbell)', 80, 1, 82.7, '80x1', '2026-01-05', 'other', ''];
  await push(gym, squats([['70', '8']]));
  expect(demo.rows(gym, 'prs')[1].slice(0, 5)).toEqual(['Squat (Barbell)', 80, 1, 88.7, '70x8']);
});

test('reordered, missing and extra columns are matched by their header', async () => {
  const rows = (tab: string) => demo.rows(gym, tab);
  demo.books.get(gym)!.set('sessions', [
    ['workout_id', 'mood', 'date', 'title', 'source'],
    ['x', 'good', 46000, 'Legs', 'other'],
  ]);
  demo.books.get(gym)!.set('sets', [
    ['exercise', 'date', 'workout_id', 'reps', 'weight_kg', 'set_type', 'set_no'],
    [],
    ['Squat (Barbell)', 46000, 'x', '5', '62.5', 'Warm-up', 1],
    ['Squat (Barbell)', 46000, 'x', '5', '80', 'normal', 2],
  ]);
  demo.books.get(gym)!.set('prs', [
    ['best_weight_kg', 'exercise', 'mine', 'reps_at_best', 'best_e1rm_kg', 'e1rm_set', 'date', 'workout_id', 'updated_at'],
    [80, 'Squat (Barbell)', 'keep', 5, 93.3, '80x5', 46000, 'x', ''],
  ]);
  const brain = await pull(gym);
  expect(brain.sessionDates).toEqual(['2025-12-09']);
  expect(brain.last['Squat (Barbell)'].sets.map((s) => [s.type, s.weight, s.reps])).toEqual([
    ['warmup', 62.5, 5],
    ['normal', 80, 5],
  ]);
  expect(brain.series['Squat (Barbell)']).toEqual([{ date: '2025-12-09', value: 93.3 }]);
  expect(brain.prs['Squat (Barbell)'].weight).toBe(80);
  const f = squats([['85', '5']]);
  await push(gym, f);
  await push(gym, f);
  expect(rows('sessions').slice(2)).toHaveLength(1);
  expect([rows('sessions')[2][0], rows('sessions')[2][2], rows('sessions')[2][3]]).toEqual([f.id, f.date, 'Workout']);
  expect(rows('sets').slice(4).map((r) => r.slice(0, 7))).toEqual([['Squat (Barbell)', f.date, f.id, 5, 85, 'normal', 1]]);
  expect(rows('prs')[1].slice(0, 5)).toEqual([85, 'Squat (Barbell)', 'keep', 5, 99.2]);
});

test('a set row with an unreadable date does not become the last session', async () => {
  demo.rows(gym, 'sets').push(['31/12/2019', 'old', 'Squat (Barbell)', 1, 'normal', 10, 5]);
  expect((await pull(gym)).last['Squat (Barbell)'].sets[0].weight).toBe(55);
});

test('an old workout still on the phone does not replace newer history or records', async () => {
  const brain = await pull(gym);
  const old = { ...squats([['40', '5']]), date: '2020-01-01' };
  const merged = absorbWorkout(brain, old, Object.fromEntries(old.prRecords.map((p) => [p.exercise, p])));
  expect(merged.last).toEqual(brain.last);
  expect(merged.prs['Squat (Barbell)']).toEqual(brain.prs['Squat (Barbell)']);
  expect(merged.series['Squat (Barbell)'][0].date).toBe('2020-01-01');
});

test('a workout that landed but is still marked as waiting counts once', async () => {
  const f = squats([['60', '5']]);
  await push(gym, f);
  const brain = await pull(gym);
  expect(absorbWorkout(brain, f, {}).series).toEqual(brain.series);
});

test('e1RM has no rounding drift on quarter kilos', () => {
  expect([e1rm(4.25, 12), e1rm(7.25, 12), e1rm(60, 8)]).toEqual([6, 10.2, 76]);
});

test('a heavier set that is not a better estimate says what changed', () => {
  const first = findPrs(squats([['60', '8']]).sets, {}, '2026-01-01', 'a').updated;
  expect(findPrs(squats([['70', '1']]).sets, first, '2026-01-02', 'b').lines).toEqual(['Squat (Barbell): 60 kg × 8 to 70 kg × 1']);
});

test('decimal commas, quarter kilos and half-filled sets are kept as typed', () => {
  const f = squats([
    ['61,25', '5'],
    ['', '8', 'failure'],
    ['40', '', 'dropset'],
    ['', ''],
  ]);
  expect(f.sets.map((s) => [s.weight, s.reps, s.e1rm])).toEqual([
    [61.25, 5, 71.5],
    [null, 8, null],
    [40, null, null],
    [null, null, null],
  ]);
  expect(f.prRecords[0].e1rmSet).toBe('61.25x5');
});

test('the same exercise twice in a workout keeps counting its sets', () => {
  const w = startWorkout(null, emptyBrain());
  const ex = () => {
    const e = newExercise('Plank', 'time', emptyBrain());
    return { ...e, sets: e.sets.slice(0, 2).map((s) => ({ ...s, seconds: '30', done: true })) };
  };
  w.exercises = [ex(), ex()];
  expect(finishWorkout(w, emptyBrain(), false).done.sets.map((s) => s.setNo)).toEqual([1, 2, 3, 4]);
});

test('a workout across midnight keeps its start date', () => {
  const clock = jest.spyOn(Date, 'now').mockReturnValue(new Date(2026, 0, 31, 23, 30).getTime());
  const w = startWorkout(seedRoutines[0], emptyBrain());
  clock.mockReturnValue(new Date(2026, 1, 1, 0, 20).getTime());
  const { done } = finishWorkout(w, emptyBrain(), false);
  clock.mockRestore();
  expect([done.date, done.start, done.end, done.mins]).toEqual(['2026-01-31', '23:30', '00:20', 50]);
});

test('quarter kilos, carries, timed sets and formula-like names survive the routines tab', async () => {
  const list: Routine[] = [
    {
      id: 'a',
      title: '=Legs',
      exercises: [
        { name: '+Squat', kind: 'weight', sets: [{ type: 'warmup', weight: 21.25, reps: 8 }, { type: 'dropset' }], rest: 0, superset: 1 },
        { name: 'Walk', kind: 'carry', sets: [{ type: 'normal', weight: 24, meters: 40 }, { type: 'normal' }], rest: 60, superset: 1 },
        { name: 'Plank', kind: 'time', sets: [{ type: 'failure', seconds: 90 }, { type: 'warmup' }], rest: 60 },
      ],
    },
  ];
  giveRoutines();
  await pushRoutines(gym, list);
  expect(await pullRoutines(gym, list)).toEqual(list);
});

test('a step with a decimal comma is read in full', () => {
  expect(rowsToRoutines([['A', 'B', 'weight', '50', '', '', '', '', '2,5']], [])[0].exercises[0].step).toBe(2.5);
});

test('routines with the same or no name stay separate in the sheet', async () => {
  giveRoutines();
  const list = [routine('Workout', 'Squat'), { ...routine('Workout', 'Row'), id: 'two' }, { ...routine(' ', 'Press'), id: 'three' }];
  await pushRoutines(gym, list);
  const back = await pullRoutines(gym, list);
  expect(back?.map((r) => r.exercises.map((e) => e.name))).toEqual([['Squat'], ['Row'], ['Press']]);
});

test('a dropped connection while sending routines leaves the tab whole', async () => {
  giveRoutines(routineRow('Legs', 'Squat'), routineRow('Pull', 'Row'));
  const list = (await pullRoutines(gym, []))!;
  demo.loseNextReply = true;
  await expect(pushRoutines(gym, [{ ...routine('Legs', 'Squat', 60), id: list[0].id }, list[1]])).rejects.toThrow();
  expect(sheetRoutines().map((r) => r[1])).toEqual(['Squat', 'Row']);
});

test('rows the app cannot read stay when routines are sent', async () => {
  giveRoutines(
    routineRow('Legs', 'Squat'),
    ['Legs', '', 'weight', '3 sets of something'],
    ['', 'Lunge', 'weight', '20x8'],
    routineRow('Pull', 'Row', '3 hard sets'),
  );
  const list = (await pullRoutines(gym, []))!;
  await pushRoutines(gym, [{ ...routine('Legs', 'Squat', 60), id: list[0].id }, list[1]]);
  expect(sheetRoutines().map((r) => r.slice(0, 4))).toEqual([
    ['Legs', 'Squat', 'weight', '60x8'],
    ['Legs', '', 'weight', '3 sets of something'],
    ['', 'Lunge', 'weight', '20x8'],
    ['Pull', 'Row', 'weight', '3 hard sets'],
  ]);
});

test('saving one routine keeps what changed in the sheet for the others', async () => {
  giveRoutines(routineRow('Legs', 'Squat'), routineRow('Pull', 'Row'), routineRow('Old', 'Curl'));
  const list = (await pullRoutines(gym, []))!;
  giveRoutines(routineRow('Legs', 'Squat', '55x8'), routineRow('Pull', 'Row', '70x8'), routineRow('Push', 'Press'));
  const mine = [{ ...routine('Legs', 'Squat', 60), id: list[0].id }, list[1], list[2], routine('New', 'Dip')];
  for (let i = 0; i < 2; i += 1) {
    await pushRoutines(gym, mine);
    expect(sheetRoutines().map((r) => [r[0], r[3]])).toEqual([
      ['Legs', '60x8'],
      ['Pull', '70x8'],
      ['Push', '50x8'],
      ['New', '50x8'],
    ]);
  }
});

test('a routine renamed or shortened in the app replaces its old rows', async () => {
  giveRoutines([...routineRow('Legs', 'Squat'), 'my own note'], routineRow('Legs', 'Lunge'), [...routineRow('Pull', 'Row'), 'other note']);
  const list = (await pullRoutines(gym, []))!;
  await pushRoutines(gym, [{ ...list[0], title: 'Leg day', exercises: [list[0].exercises[0]] }, list[1]]);
  expect(sheetRoutines().map((r) => [r[0], r[1], r[10]])).toEqual([
    ['Leg day', 'Squat', 'my own note'],
    ['Pull', 'Row', 'other note'],
  ]);
});

test('lost phone data never clears the routines tab', async () => {
  giveRoutines(routineRow('Legs', 'Squat'), routineRow('Pull', 'Row'));
  await pullRoutines(gym, []);
  await pushRoutines(gym, seedRoutines);
  expect(sheetRoutines().map((r) => r[0])).toEqual(['Legs', 'Pull', 'Full body', 'Full body', 'Full body']);
});

test('waiting workouts are never trimmed from the phone', async () => {
  const f = squats([['60', '5']]);
  await store.saveFinished([f, ...Array.from({ length: 250 }, (_, i) => ({ ...f, id: `s${i}`, synced: true }))]);
  const kept = await store.loadFinished();
  expect(kept).toHaveLength(31);
  expect(kept[0].id).toBe(f.id);
  expect(kept[30].id).toBe('s249');
});

test('a failed read does not let the next save wipe older workouts', async () => {
  const f = squats([['60', '5']]);
  await store.saveFinished([f]);
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('busy'));
  const seen = await store.loadFinished();
  await store.saveFinished([...seen, { ...f, id: 'next' }]);
  await store.saveFinished([...seen, { ...f, id: 'next', synced: true }]);
  expect((await store.loadFinished()).map((x) => x.id)).toEqual([f.id, 'next']);
});

test('a failed read of the running workout does not delete it', async () => {
  const w = startWorkout(seedRoutines[0], emptyBrain());
  await store.saveActive(w);
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('busy'));
  await store.saveActive(await store.loadActive());
  expect((await store.loadActive())?.id).toBe(w.id);
});

test('unreadable storage is set aside before it is replaced', async () => {
  await AsyncStorage.setItem('pb.finished', '[{"id":"app-1"');
  expect(await store.loadFinished()).toEqual([]);
  await store.saveFinished([]);
  expect(await AsyncStorage.getItem('pb.finished.broken')).toBe('[{"id":"app-1"');
});

test('the running workout stays until the finished one is saved', async () => {
  const w = startWorkout(seedRoutines[0], emptyBrain());
  const { done } = finishWorkout(w, emptyBrain(), false);
  await store.saveActive(w);
  jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
  const saving = store.saveFinished([done]).catch(() => {});
  await store.saveActive(null);
  await saving;
  expect((await store.loadActive())?.id).toBe(w.id);
  await store.saveFinished([done]);
  expect(await store.loadActive()).toBeNull();
  await store.saveActive(null);
  expect(await AsyncStorage.getItem('pb.active')).toBeNull();
});

test('two waiting workouts land in order and keep the best of both records', async () => {
  const first = squats([['90', '1']]);
  const second = squats([['80', '8']]);
  for (const f of [first, second, first, second]) await push(gym, f);
  expect(demo.rows(gym, 'sessions').slice(6).map((r) => r[9])).toEqual([first.id, second.id]);
  expect(demo.rows(gym, 'sets').slice(6).map((r) => r[1])).toEqual([first.id, second.id]);
  expect(demo.rows(gym, 'prs').slice(1).map((r) => r.slice(0, 5))).toEqual([['Squat (Barbell)', 90, 1, 101.3, '80x8']]);
});

test('a routine saved from a workout keeps a decimal comma', () => {
  const w = startWorkout(seedRoutines[0], emptyBrain());
  const sets = w.exercises[0].sets.map((s, i) => (i === 0 ? { ...s, weight: '52,5', reps: '8' } : s));
  const r = routineOf({ ...w, exercises: [{ ...w.exercises[0], sets }, ...w.exercises.slice(1)] });
  expect([r.exercises[0].sets[0].weight, r.exercises[0].sets[0].reps]).toEqual([52.5, 8]);
});

test('every set reads the same way', () => {
  expect(setWords(55, 8)).toBe('55 kg × 8');
  expect(fmtSet({ type: 'normal', weight: 62.5, reps: 8, meters: null, seconds: null }, 'weight')).toBe('62.5 kg × 8');
  expect(fmtSet({ type: 'normal', weight: 40, reps: null, meters: 20, seconds: null }, 'carry')).toBe('40 kg × 20 m');
  expect([recordWords('61.25x5'), recordWords('')]).toEqual(['61.25 kg × 5', '']);
  expect(findPrs(squats([['60', '8']]).sets, {}, '2026-01-01', 'a').lines).toEqual(['Squat (Barbell): first record 60 kg × 8']);
});

test('the week goal reads as workouts left of the goal', () => {
  expect([weekWords(0), weekWords(2), weekWords(3), weekWords(4)]).toEqual(['3 left of 3 workouts', '1 left of 3 workouts', 'Week goal done, 3 workouts', 'Week goal done, 4 workouts']);
});
