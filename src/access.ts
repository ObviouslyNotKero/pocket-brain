export type Access = 'sheets' | 'docs' | 'calendar';

const root = 'https://www.googleapis.com/auth/';

export const scopes: Record<Access, string[]> = {
  sheets: [`${root}spreadsheets`],
  docs: [`${root}documents`],
  calendar: [`${root}calendar.events.readonly`, `${root}calendar.calendarlist.readonly`],
};

export const allAccess = (has: (a: Access) => boolean): Record<Access, boolean> => ({
  sheets: has('sheets'),
  docs: has('docs'),
  calendar: has('calendar'),
});

export const accessFor = (url: string): Access => (url.includes('//docs.') ? 'docs' : url.includes('//sheets.') ? 'sheets' : 'calendar');

export const noAccess = allAccess(() => false);
