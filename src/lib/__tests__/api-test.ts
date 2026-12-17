import { demo } from '../../demo/data';
import { describe as explain, googleApi } from '../api';

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('a connection that hangs gives up, so the queue behind it is not stuck', async () => {
  jest.useFakeTimers();
  jest.spyOn(demo, 'handle').mockImplementation(
    (_, init) => new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')))),
  );
  const failed = googleApi('https://docs.googleapis.com/v1/documents/x').then(
    () => 'sent',
    (e) => explain(e),
  );
  await jest.advanceTimersByTimeAsync(61000);
  expect(await Promise.race([failed, Promise.resolve('stuck')])).toBe('no connection');
});
