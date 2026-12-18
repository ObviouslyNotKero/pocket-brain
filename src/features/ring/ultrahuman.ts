import { request } from '../../lib/net';
import { metricsUrl, parseDays, problemFor, RingError } from './logic';
import { RingSource } from './types';

const patience = 20000;

async function load(token: string, now: Date): Promise<unknown> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), patience);
  try {
    const res = await request(metricsUrl(now), { signal: ctl.signal, headers: { Authorization: token } });
    if (!res.ok) throw new RingError(problemFor(res.status));
    return await res.json();
  } catch (e) {
    if (e instanceof RingError) throw e;
    throw new RingError(e instanceof SyntaxError ? 'odd' : 'offline');
  } finally {
    clearTimeout(timer);
  }
}

export const ultrahuman: RingSource = {
  credit: 'Ultrahuman',
  fetchDays: async (token, now) => parseDays(await load(token, now)),
};
