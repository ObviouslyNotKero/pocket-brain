const idFrom = (kind: 'spreadsheets' | 'document') => (input: string) => {
  const s = input.trim();
  const m = s.match(new RegExp(`/${kind}/(?:u/\\d+/)?d/([a-zA-Z0-9_-]+)`));
  if (m) return m[1];
  return /^[a-zA-Z0-9_-]{20,}$/.test(s) ? s : '';
};

export const sheetIdFrom = idFrom('spreadsheets');
export const docIdFrom = idFrom('document');
