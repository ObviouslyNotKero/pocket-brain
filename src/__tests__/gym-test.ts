import { demo, seed } from '../demo/data';
import { demoIds } from '../demo/ids';
import { e1rm, emptyBrain, fillFromHints, finishWorkout, nextRoutine, startWorkout } from '../logic';
import { docIdFrom, sheetIdFrom } from '../links';
import { rowsToRoutines, routinesToRows } from '../routineSheet';
import { seedRoutines } from '../data/routines';
import { pull, push } from '../sheets';

const gym = demoIds.gym;

const workout = () => {
  const w = startWorkout(seedRoutines[0], emptyBrain());
  const squat = w.exercises[0];
  squat.sets = squat.sets.map((s, i) => ({ ...fillFromHints({ ...s, weight: i === 0 ? '20' : '60', reps: '5' }), done: true }));
  return finishWorkout(w, emptyBrain(), false).done;
};

beforeEach(() => {
  seed(demo);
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
