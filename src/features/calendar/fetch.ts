import { ApiError, googleApi } from '../../lib/api';
import { CalEvent, CalendarMeta, RawEvent, collect, dayBounds } from './logic';

const root = 'https://www.googleapis.com/calendar/v3';
const listFields = 'nextPageToken,items(id,summary,summaryOverride,primary,selected,backgroundColor)';
const eventFields = 'nextPageToken,items(id,iCalUID,status,summary,location,start,end,attendees(self,responseStatus))';

async function pages(url: string): Promise<any[]> {
  const items: any[] = [];
  let token: string | undefined;
  do {
    const res = await googleApi(token ? `${url}&pageToken=${encodeURIComponent(token)}` : url);
    if (Array.isArray(res?.items)) items.push(...res.items);
    token = typeof res?.nextPageToken === 'string' && res.nextPageToken ? res.nextPageToken : undefined;
  } while (token);
  return items;
}

export async function fetchToday(now: Date): Promise<CalEvent[]> {
  const listed = await pages(`${root}/users/me/calendarList?fields=${encodeURIComponent(listFields)}`);
  const calendars: CalendarMeta[] = listed
    .filter((c) => c && typeof c.id === 'string' && (c.selected || c.primary))
    .map((c) => ({ id: c.id, color: typeof c.backgroundColor === 'string' ? c.backgroundColor : null }));
  const { from, to } = dayBounds(now);
  const query = `timeMin=${encodeURIComponent(from.toISOString())}&timeMax=${encodeURIComponent(to.toISOString())}&singleEvents=true&orderBy=startTime&fields=${encodeURIComponent(eventFields)}`;
  const settled = await Promise.allSettled(
    calendars.map(async (c) => ({ color: c.color, items: (await pages(`${root}/calendars/${encodeURIComponent(c.id)}/events?${query}`)) as RawEvent[] })),
  );
  const ok = settled.flatMap((s) => (s.status === 'fulfilled' ? [s.value] : []));
  const failures = settled.flatMap((s) => (s.status === 'rejected' ? [s.reason] : []));
  const dropped = failures.find((e) => !(e instanceof ApiError));
  if (dropped) throw dropped;
  if (failures.length > 0 && ok.length === 0) throw failures[0];
  return collect(ok, now);
}
