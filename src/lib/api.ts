import { accessFor } from '../access';
import { dropToken, lose, token } from '../google';
import { request } from './net';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
  ) {
    super(explain(status, detail));
  }
}

const lacksScope = (status: number, detail: string) => status === 403 && /authentication scopes|SCOPE_INSUFFICIENT|insufficientPermissions/i.test(detail);

function explain(status: number, detail: string): string {
  if (status === 403 && /rate ?limit|quotaExceeded/i.test(detail)) return 'Google is busy right now';
  if (lacksScope(status, detail)) return 'Google needs your permission for this. Allow it in Settings';
  if (status === 403 && /has not been used|disabled/i.test(detail)) return 'this Google API is not turned on in your Google Cloud project yet';
  if (status === 403) return 'this Google account has no access to that file';
  if (status === 404) return 'that file was not found. Check the link in Settings';
  if (status === 429 || status >= 500) return 'Google is busy right now';
  return `Google said ${status}: ${detail.slice(0, 160)}`;
}

export const isStale = (e: unknown) => e instanceof ApiError && e.status === 400 && /revision/i.test(e.detail);

export const isRefused = (e: unknown) => e instanceof ApiError && e.status === 400 && !isStale(e);

export const describe = (e: unknown): string => {
  if (e instanceof ApiError) return e.message;
  const text = e instanceof Error ? e.message : String(e);
  return /network|failed to fetch|timeout|abort/i.test(text) ? 'no connection' : text;
};

const patience = 60000;

export async function googleApi(url: string, init: RequestInit = {}): Promise<any> {
  const go = async (t: string) => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), patience);
    try {
      const res = await request(url, { ...init, signal: ctl.signal, headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' } });
      return res.ok ? { status: res.status, data: await res.json() } : { status: res.status, problem: await res.text() };
    } finally {
      clearTimeout(timer);
    }
  };
  const first = await token();
  let res = await go(first);
  if (res.status === 401) {
    await dropToken(first);
    res = await go(await token());
  }
  if (res.problem !== undefined) {
    if (lacksScope(res.status, res.problem)) lose(accessFor(url));
    throw new ApiError(res.status, res.problem);
  }
  return res.data;
}

export const post = (url: string, body: unknown) => googleApi(url, { method: 'POST', body: JSON.stringify(body) });
