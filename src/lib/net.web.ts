import { demo } from '../demo/data';

export const request = (url: string, init?: RequestInit): Promise<Response> => (demo.owns(url) ? demo.handle(url, init) : fetch(url, init));
