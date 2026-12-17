import { scopes } from '../access';
import { askFor, granted, signIn } from '../google';
import { googleApi } from '../lib/api';

const mockPhone = {
  scopes: [] as string[],
  token: 'old',
  expired: [] as string[],
  decline: false,
  waiting: {} as Record<string, ((e: Error) => void) | undefined>,
};

const mockNative = <T>(name: string, run: () => T) =>
  new Promise<T>((resolve, reject) => {
    mockPhone.waiting[name]?.(new Error('ASYNC_OP_IN_PROGRESS'));
    mockPhone.waiting[name] = reject;
    setTimeout(() => {
      if (mockPhone.waiting[name] !== reject) return;
      mockPhone.waiting[name] = undefined;
      resolve(run());
    }, 5);
  });

jest.mock('../google', () => jest.requireActual('../google'));
jest.mock('../lib/net', () => ({
  request: async (url: string, init: { headers: { Authorization: string } }) => {
    const ok = !mockPhone.expired.includes(init.headers.Authorization.replace('Bearer ', ''));
    return { ok, status: ok ? 200 : 401, text: async () => 'expired', json: async () => url };
  },
}));
jest.mock('@react-native-google-signin/google-signin', () => {
  const user = () => ({ user: { email: 'demo@example.com', name: 'Demo' }, scopes: mockPhone.scopes });
  return {
    isErrorWithCode: () => false,
    statusCodes: {},
    GoogleSignin: {
      configure: () => {},
      hasPlayServices: async () => true,
      getCurrentUser: user,
      signIn: async () => ({ type: 'success', data: user() }),
      addScopes: async (o: { scopes: string[] }) => {
        if (mockPhone.decline) throw new Error('Failed to add scopes.');
        mockPhone.scopes = [...mockPhone.scopes, ...o.scopes];
        return { type: 'success', data: user() };
      },
      getTokens: () => mockNative('getTokens', () => ({ idToken: '', accessToken: mockPhone.token })),
      clearCachedAccessToken: (t: string) =>
        mockNative('clearCachedAccessToken', () => {
          if (mockPhone.token === t) mockPhone.token = 'new';
          return null;
        }),
    },
  };
});

beforeEach(() => {
  Object.assign(mockPhone, { scopes: ['email'], token: 'old', expired: [], decline: false, waiting: {} });
});

test('requests made at the same time all get a token', async () => {
  expect(await Promise.all(['a', 'b', 'c'].map((u) => googleApi(u)))).toEqual(['a', 'b', 'c']);
});

test('requests made at the same time all recover from an expired token', async () => {
  mockPhone.expired = ['old'];
  expect(await Promise.all(['a', 'b', 'c'].map((u) => googleApi(u)))).toEqual(['a', 'b', 'c']);
});

test('unticking Sheets at sign-in still signs in, with Sheets off', async () => {
  mockPhone.decline = true;
  expect(await signIn()).toEqual({ email: 'demo@example.com', name: 'Demo' });
  expect(granted().sheets).toBe(false);
});

test('a permission is on only when every scope it needs was ticked', async () => {
  mockPhone.scopes = [...scopes.sheets, scopes.calendar[0]];
  expect(granted()).toEqual({ sheets: true, docs: false, calendar: false });
  mockPhone.decline = true;
  expect(await askFor('calendar')).toBe(false);
  mockPhone.decline = false;
  expect(await askFor('calendar')).toBe(true);
});
