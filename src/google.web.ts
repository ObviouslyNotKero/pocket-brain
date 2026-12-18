import { Access, allAccess } from './access';

export type Account = { email: string; name: string | null } | null;

const demoUser = { email: 'demo@example.com', name: 'Demo' };

export const granted = () => allAccess(() => true);
export const onAccess = (_: () => void) => () => {};
export const lose = (_: Access) => {};
export const recheck = async () => {};
export const hasAccount = () => true;
export const askFor = async (_: Access) => true;
export const restore = async (): Promise<Account> => demoUser;
export const signIn = async (): Promise<Account> => demoUser;
export const signOut = async () => {};
export const token = async () => 'demo';
export const dropToken = async (_: string) => {};
