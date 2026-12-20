export const request = (url: string, init: RequestInit = {}): Promise<Response> => {
  const headers = new Headers(init.headers);
  headers.set('Cache-Control', 'no-store');
  return fetch(url, { ...init, headers });
};
