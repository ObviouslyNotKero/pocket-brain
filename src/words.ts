export const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const duration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

export const change = (from: number, to: number) => {
  if (!from) return null;
  const pct = Math.round(((to - from) / from) * 100);
  return `${pct > 0 ? '+' : ''}${pct === 0 ? 0 : pct}%`;
};

export const finishNote = (open: number, done: number) =>
  open > 0 ? `${count(open, 'set')} ${open === 1 ? "isn't" : "aren't"} ticked and won't be saved.` : `${count(done, 'set')} logged.`;
