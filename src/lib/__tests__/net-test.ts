const native = jest.requireActual('../net') as typeof import('../net');

afterEach(() => {
  jest.restoreAllMocks();
});

test('a request on the phone asks Android not to keep a copy and keeps everything else', async () => {
  const sent = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
  const signal = new AbortController().signal;
  await native.request('https://sheets.googleapis.com/v4/spreadsheets/x', { method: 'POST', body: '{}', signal, headers: { Authorization: 'Bearer t' } });
  const [url, init] = sent.mock.calls[0];
  const headers = new Headers(init?.headers);
  expect(url).toBe('https://sheets.googleapis.com/v4/spreadsheets/x');
  expect([headers.get('cache-control'), headers.get('authorization')]).toEqual(['no-store', 'Bearer t']);
  expect(init).toMatchObject({ method: 'POST', body: '{}', signal });
  expect(init?.cache).toBeUndefined();
});
