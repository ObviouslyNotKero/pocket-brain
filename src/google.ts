import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import { Access, allAccess, noAccess, scopes } from './access';
import { config } from './config';

let configured = false;

const ensure = () => {
  if (configured) return;
  GoogleSignin.configure({ webClientId: config.webClientId || undefined, scopes: scopes.sheets, offlineAccess: false });
  configured = true;
};

export type Account = { email: string; name: string | null } | null;

export function granted(): Record<Access, boolean> {
  ensure();
  const have = GoogleSignin.getCurrentUser()?.scopes ?? [];
  return have.length === 0 ? noAccess : allAccess((a) => scopes[a].every((s) => have.includes(s)));
}

export async function askFor(a: Access): Promise<boolean> {
  ensure();
  if (granted()[a]) return true;
  try {
    await GoogleSignin.addScopes({ scopes: scopes[a] });
  } catch {
    return false;
  }
  return granted()[a];
}

export async function restore(): Promise<Account> {
  ensure();
  try {
    const r = await GoogleSignin.signInSilently();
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
}

let asking: Promise<string> | null = null;
let drops: Promise<unknown> = Promise.resolve();

export function token(): Promise<string> {
  ensure();
  asking ??= GoogleSignin.getTokens()
    .then((t) => t.accessToken)
    .finally(() => {
      asking = null;
    });
  return asking;
}

export async function dropToken(t: string) {
  const drop = drops.catch(() => {}).then(() => GoogleSignin.clearCachedAccessToken(t));
  drops = drop;
  await drop;
}
