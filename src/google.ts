import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import { config } from './config';

const scopes = ['https://www.googleapis.com/auth/spreadsheets'];

let configured = false;

const ensure = () => {
  if (configured) return;
  GoogleSignin.configure({ webClientId: config.webClientId || undefined, scopes, offlineAccess: false });
  configured = true;
};

export type Account = { email: string; name: string | null } | null;

export async function restore(): Promise<Account> {
  ensure();
  try {
    const r = await GoogleSignin.signInSilently();
    return r.type === 'success' ? { email: r.data.user.email, name: r.data.user.name } : null;
  } catch {
    return null;
  }
}

export async function signIn(): Promise<Account> {
  if (!config.webClientId) throw new Error('this build has no Google web client ID, so set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID and build again');
  ensure();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  try {
    const r = await GoogleSignin.signIn();
    if (r.type !== 'success') return null;
    if (!scopes.every((s) => r.data.scopes.includes(s))) await GoogleSignin.addScopes({ scopes });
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

export async function token(): Promise<string> {
  ensure();
  const t = await GoogleSignin.getTokens();
  return t.accessToken;
}

export async function dropToken(t: string) {
  await GoogleSignin.clearCachedAccessToken(t);
}
