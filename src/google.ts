import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import { Access, allAccess, noAccess, scopes } from './access';
import { config } from './config';

let configured = false;

const ensure = () => {
  if (configured) return;
  GoogleSignin.configure({ webClientId: config.webClientId || undefined, scopes: scopes.sheets, offlineAccess: false });
  configured = true;
};

type Held = 'unsure' | 'refused' | null;

const heldKey = 'pb.googleHeld';
const listeners = new Set<() => void>();
const lost = new Set<Access>();
let held: Held = null;
let confirmedAt = 0;
let checking: ReturnType<typeof GoogleSignin.signInSilently> | null = null;
let screen: Promise<unknown> = Promise.resolve();

const changed = () => listeners.forEach((l) => l());

const hold = (next: Held) => {
  if (held === next) return;
  held = next;
  (next ? AsyncStorage.setItem(heldKey, next) : AsyncStorage.removeItem(heldKey)).catch(() => {});
  changed();
};

const needed = () => new Error('Google needs your permission for this. Tap Allow access');
const passing = (e: unknown) => /network|timeout|unavailable|internal|interrupt|in_progress|did not settle|unregistered/i.test(String(e));
const justConfirmed = () => Date.now() - confirmedAt < 60000;

const check = () => {
  checking ??= (async () => {
    await screen;
    const before = GoogleSignin.getCurrentUser()?.idToken;
    const r = await GoogleSignin.signInSilently();
    if (r.type === 'success' && r.data.idToken && r.data.idToken !== before) {
      confirmedAt = Date.now();
      if (held === 'unsure') hold(null);
    }
    return r;
  })().finally(() => {
    checking = null;
  });
  return checking;
};

const onScreen = <T>(run: () => Promise<T>): Promise<T> => {
  const p = run();
  screen = p.catch(() => {});
  return p;
};

export function onAccess(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function lose(a: Access) {
  lost.add(a);
  changed();
}

export async function recheck() {
  if (held === 'unsure') await check().catch(() => {});
}

export function hasAccount(): boolean {
  ensure();
  return !!GoogleSignin.getCurrentUser();
}

export type Account = { email: string; name: string | null } | null;

export function granted(): Record<Access, boolean> {
  ensure();
  const have = GoogleSignin.getCurrentUser()?.scopes ?? [];
  return held || have.length === 0 ? noAccess : allAccess((a) => !lost.has(a) && scopes[a].every((s) => have.includes(s)));
}

async function renew(): Promise<boolean> {
  try {
    const { accessToken } = await GoogleSignin.getTokens();
    await GoogleSignin.clearCachedAccessToken(accessToken);
    await GoogleSignin.getTokens();
  } catch (e) {
    if (!passing(e)) hold('refused');
    return false;
  }
  confirmedAt = Date.now();
  hold(null);
  return true;
}

export async function askFor(a: Access): Promise<boolean> {
  ensure();
  if (granted()[a]) return true;
  return onScreen(async () => {
    await checking?.catch(() => {});
    const wasLost = lost.has(a);
    if ((held || wasLost) && !(await renew())) return false;
    lost.delete(a);
    if (granted()[a] && !wasLost) return true;
    try {
      await GoogleSignin.addScopes({ scopes: scopes[a] });
    } catch {
      if (wasLost) lost.add(a);
      return false;
    }
    return granted()[a];
  });
}

export async function restore(): Promise<Account> {
  ensure();
  held = (await AsyncStorage.getItem(heldKey).catch(() => null)) as Held;
  try {
    const r = await check();
    return r.type === 'success' ? { email: r.data.user.email, name: r.data.user.name } : null;
  } catch {
    const u = GoogleSignin.getCurrentUser();
    return u ? { email: u.user.email, name: u.user.name } : null;
  }
}

export async function signIn(): Promise<Account> {
  if (!config.webClientId) throw new Error('this build has no Google web client ID, so set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID and build again');
  ensure();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  try {
    const r = await GoogleSignin.signIn();
    if (r.type !== 'success') return null;
    confirmedAt = Date.now();
    lost.clear();
    hold(null);
    await askFor('sheets');
    return { email: r.data.user.email, name: r.data.user.name };
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return null;
    throw e;
  }
}

export async function signOut() {
  ensure();
  await GoogleSignin.signOut();
  confirmedAt = 0;
  lost.clear();
  hold(null);
}

let asking: Promise<string> | null = null;
let drops: Promise<unknown> = Promise.resolve();

export function token(): Promise<string> {
  ensure();
  asking ??= (async () => {
    if (held) throw needed();
    const r = await check();
    if (r.type !== 'success') hold('unsure');
    if (held) throw needed();
    try {
      return (await GoogleSignin.getTokens()).accessToken;
    } catch (e) {
      if (passing(e)) throw e;
      hold('refused');
      throw needed();
    }
  })().finally(() => {
    asking = null;
  });
  return asking;
}

export async function dropToken(t: string) {
  if (!held && !justConfirmed()) {
    await check();
    if (!justConfirmed()) hold('unsure');
  }
  if (held) throw needed();
  const drop = drops.catch(() => {}).then(() => GoogleSignin.clearCachedAccessToken(t));
  drops = drop;
  await drop;
}
