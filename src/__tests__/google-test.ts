import AsyncStorage from '@react-native-async-storage/async-storage';
import { scopes } from '../access';
import { askFor, granted, recheck, restore, signIn, signOut } from '../google';
import { ApiError, describe as say, googleApi } from '../lib/api';

type Phone = {
  scopes: string[];
  cached: string | null;
  minted: number;
  dead: string[];
  idToken: string;
  idExpired: boolean;
  revoked: boolean;
  decline: boolean;
  offline: boolean;
  screens: number;
  asked: number;
  refuse: string | null;
  waiting: Record<string, ((e: Error) => void) | undefined>;
};

const mockPhone: Phone = {
  scopes: [],
  cached: null,
  minted: 0,
  dead: [],
  idToken: 'id1',
  idExpired: false,
  revoked: false,
  decline: false,
  offline: false,
  screens: 0,
  asked: 0,
  refuse: null,
  waiting: {},
};

const mockNative = <T>(name: string, run: () => T) =>
  new Promise<T>((resolve, reject) => {
    mockPhone.waiting[name]?.(new Error('ASYNC_OP_IN_PROGRESS'));
    mockPhone.waiting[name] = reject;
    setTimeout(() => {
      if (mockPhone.waiting[name] !== reject) return;
      mockPhone.waiting[name] = undefined;
      try {
        resolve(run());
      } catch (e) {
        reject(e);
      }
    }, 5);
  });

const mockConsent = () => {
  mockPhone.screens += 1;
  if (mockPhone.decline) throw new Error('Failed authentication recovery attempt, probably user-rejected.');
  mockPhone.revoked = false;
};

jest.mock('../google', () => jest.requireActual('../google'));
jest.mock('../lib/net', () => ({
  request: async (url: string, init: { headers: { Authorization: string } }): Promise<object> => {
    if (mockPhone.refuse && url.includes('docs.')) return { ok: false, status: 403, text: async () => mockPhone.refuse };
    const ok = !mockPhone.dead.includes(init.headers.Authorization.replace('Bearer ', ''));
    return { ok, status: ok ? 200 : 401, text: async () => 'expired', json: async () => url };
  },
}));
jest.mock('@react-native-google-signin/google-signin', () => {
  const user = () => ({ user: { email: 'demo@example.com', name: 'Demo' }, scopes: mockPhone.scopes, idToken: mockPhone.idToken });
  return {
    isErrorWithCode: () => false,
    statusCodes: {},
    GoogleSignin: {
      configure: () => {},
      hasPlayServices: async () => true,
      getCurrentUser: user,
      signOut: async () => null,
      signIn: async () => {
        mockPhone.revoked = false;
        return { type: 'success', data: user() };
      },
      signInSilently: () =>
        mockNative('signInSilently', () => {
          if (!mockPhone.idExpired) return { type: 'success', data: user() };
          if (mockPhone.offline) throw new Error('NETWORK_ERROR');
          if (mockPhone.revoked) return { type: 'noSavedCredentialFound', data: null };
          mockPhone.idToken += '+';
          mockPhone.idExpired = false;
          return { type: 'success', data: user() };
        }),
      addScopes: async (o: { scopes: string[] }) => {
        if (mockPhone.decline) throw new Error('Failed to add scopes.');
        mockPhone.scopes = [...mockPhone.scopes, ...o.scopes];
        return { type: 'success', data: user() };
      },
      getTokens: () =>
        mockNative('getTokens', () => {
          mockPhone.asked += 1;
          if (!mockPhone.cached) {
            if (mockPhone.revoked) mockConsent();
            mockPhone.minted += 1;
            mockPhone.cached = `t${mockPhone.minted}`;
          }
          return { idToken: '', accessToken: mockPhone.cached };
        }),
      clearCachedAccessToken: (t: string) =>
        mockNative('clearCachedAccessToken', () => {
          if (mockPhone.cached === t) mockPhone.cached = null;
          return null;
        }),
    },
  };
});

const sheet = 'https://sheets.googleapis.com/a';
const doc = 'https://docs.googleapis.com/a';
const revoke = () => Object.assign(mockPhone, { revoked: true, dead: [...mockPhone.dead, mockPhone.cached ?? ''] });

beforeEach(async () => {
  await signOut();
  await AsyncStorage.clear();
  Object.assign(mockPhone, {
    scopes: ['email', ...scopes.sheets, ...scopes.docs],
    cached: 'old',
    minted: 0,
    dead: [],
    idToken: 'id1',
    idExpired: false,
    revoked: false,
    decline: false,
    offline: false,
    screens: 0,
    asked: 0,
    refuse: null,
    waiting: {},
  });
});

test('requests made at the same time all get a token', async () => {
  expect(await Promise.all(['a', 'b', 'c'].map((u) => googleApi(u)))).toEqual(['a', 'b', 'c']);
});

test('requests made at the same time all recover from an expired token', async () => {
  Object.assign(mockPhone, { dead: ['old'], idExpired: true });
  expect(await Promise.all(['a', 'b', 'c'].map((u) => googleApi(u)))).toEqual(['a', 'b', 'c']);
  expect(mockPhone.screens).toBe(0);
});

test('a token that keeps failing is renewed once for each request', async () => {
  Object.assign(mockPhone, { dead: ['old', 't1', 't2'], idExpired: true });
  await expect(googleApi(sheet)).rejects.toThrow('401');
  expect(mockPhone.minted).toBe(1);
});

test('unticking Sheets at sign-in still signs in, with Sheets off', async () => {
  Object.assign(mockPhone, { scopes: ['email'] });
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

test.each([true, false])('revoked access never opens a screen by itself and turns every card off (sign-in check due: %s)', async (idExpired) => {
  revoke();
  Object.assign(mockPhone, { idExpired, decline: true });
  for (let i = 0; i < 3; i += 1) await expect(googleApi(sheet)).rejects.toThrow('permission');
  expect(mockPhone.screens).toBe(0);
  expect(granted()).toEqual({ sheets: false, docs: false, calendar: false });
});

test('once access is known to be missing, Google is not asked again', async () => {
  revoke();
  await expect(googleApi(sheet)).rejects.toThrow('permission');
  const { asked } = mockPhone;
  await expect(googleApi(sheet)).rejects.toThrow('permission');
  expect(mockPhone.asked).toBe(asked);
});

test('a screen Google opens anyway is turned down once and does not come back, even after a restart', async () => {
  Object.assign(mockPhone, { revoked: true, cached: null, decline: true });
  await expect(googleApi(sheet)).rejects.toThrow('permission');
  expect(mockPhone.screens).toBe(1);
  await restore();
  await recheck();
  await expect(googleApi(sheet)).rejects.toThrow('permission');
  expect(mockPhone.screens).toBe(1);
});

test('a tap on Allow access brings everything back with one screen', async () => {
  revoke();
  await expect(googleApi(sheet)).rejects.toThrow('permission');
  expect(await askFor('docs')).toBe(true);
  expect(mockPhone.screens).toBe(1);
  expect(await googleApi(sheet)).toBe(sheet);
  expect(granted()).toMatchObject({ sheets: true, docs: true });
});

test('turning down the screen after a tap leaves access off', async () => {
  revoke();
  mockPhone.decline = true;
  await expect(googleApi(sheet)).rejects.toThrow('permission');
  expect(await askFor('docs')).toBe(false);
  expect(granted().docs).toBe(false);
});

test('a stale token that Google could not vouch for yet recovers without a tap', async () => {
  mockPhone.dead = ['old'];
  await expect(googleApi(sheet)).rejects.toThrow('permission');
  mockPhone.idExpired = true;
  await recheck();
  expect(await googleApi(sheet)).toBe(sheet);
  expect(mockPhone.screens).toBe(0);
});

test('being offline is not mistaken for missing access', async () => {
  Object.assign(mockPhone, { offline: true, idExpired: true });
  expect(say(await googleApi(sheet).catch((e) => e))).toBe('no connection');
  expect(granted().sheets).toBe(true);
});

test('a token without the Docs scope turns off Docs and leaves Sheets working', async () => {
  mockPhone.refuse = '{"error":{"message":"Request had insufficient authentication scopes.","status":"PERMISSION_DENIED"}}';
  await expect(googleApi(doc)).rejects.toThrow('permission');
  expect(granted()).toMatchObject({ docs: false, sheets: true });
  expect(await googleApi(sheet)).toBe(sheet);
  mockPhone.refuse = null;
  expect(await askFor('docs')).toBe(true);
  expect(await googleApi(doc)).toBe(doc);
});

test('a file the account cannot open does not turn off access', async () => {
  mockPhone.refuse = '{"error":{"message":"The caller does not have permission","status":"PERMISSION_DENIED"}}';
  await expect(googleApi(doc)).rejects.toThrow('no access to that file');
  expect(granted().docs).toBe(true);
});

test.each([
  ['{"error":{"errors":[{"reason":"rateLimitExceeded"}],"message":"Rate Limit Exceeded"}}', 'busy'],
  ['{"error":{"errors":[{"reason":"userRateLimitExceeded"}],"message":"User Rate Limit Exceeded"}}', 'busy'],
  ['{"error":{"errors":[{"reason":"quotaExceeded"}],"message":"Calendar usage limits exceeded."}}', 'busy'],
  ['{"error":{"errors":[{"reason":"insufficientPermissions"}],"message":"Insufficient Permission"}}', 'your permission'],
  ['{"error":{"errors":[{"reason":"insufficientFilePermissions"}],"message":"The user does not have sufficient permissions for this file."}}', 'no access to that file'],
])('a 403 says what is wrong: %s', (detail, text) => {
  expect(new ApiError(403, detail).message).toContain(text);
});
