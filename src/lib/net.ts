export const request = (url: string, init?: RequestInit): Promise<Response> => fetch(url, init);
