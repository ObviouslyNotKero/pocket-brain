import { demoIds } from './demo/ids';

const { gym, hub, journal, briefs, dayLog, macros } = demoIds;

export const config = { webClientId: 'demo', sheetId: gym, links: { hub, journal, briefs, dayLog, macros } };
