import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Access } from './access';
import { Button } from './components/Button';
import { useApp } from './state';
import { space, type } from './theme';
import { LinkKey } from './types';

export const linkInfo: Record<LinkKey, { access: Access; file: string; title: string; about: string }> = {
  hub: { access: 'docs', file: 'Google Doc', title: 'Tasks and quick capture', about: 'A doc with a To-dos or Goals heading and a Quick capture heading.' },
  dayLog: { access: 'sheets', file: 'Google Sheet', title: 'Day log', about: 'Entries become rows that match your header row. An empty sheet gets headers.' },
  macros: { access: 'sheets', file: 'Google Sheet', title: 'Food', about: 'A targets tab with key and value columns, and a log tab for meals.' },
  journal: { access: 'docs', file: 'Google Doc', title: 'Journal', about: 'A doc with your morning briefs and evening debriefs.' },
  briefs: { access: 'docs', file: 'Google Doc', title: 'Morning briefs', about: 'Optional. A doc where each brief starts with a heading like "Morning brief 20 Dec 2026". They show beside your debriefs.' },
};

export type Source = { status: 'ready'; id: string } | { status: 'signin' } | { status: 'link' } | { status: 'access'; id: string };

export function useSource(key: LinkKey): Source {
  const { account, settings, access } = useApp();
  const id = settings.links[key];
  if (!account) return { status: 'signin' };
  if (!id) return { status: 'link' };
  return access[linkInfo[key].access] ? { status: 'ready', id } : { status: 'access', id };
}

export const readyId = (s: Source): string | null => (s.status === 'ready' ? s.id : null);

export function ConnectPrompt({ source, link, what }: { source: Source; link: LinkKey; what: string }) {
  const { signIn, allow } = useApp();
  const router = useRouter();
  const info = linkInfo[link];
  if (source.status === 'ready') return null;
  const step = {
    signin: { text: `Sign in with Google to ${what}.`, title: 'Sign in', go: signIn },
    link: { text: `Paste a link to your ${info.file} to ${what}.`, title: 'Add the link', go: () => router.push('/settings') },
    access: { text: `Allow Google access to ${what}.`, title: 'Allow access', go: () => allow(info.access) },
  }[source.status];
  return (
    <>
      <Text style={[type.dim, { marginBottom: space.m }]}>{step.text}</Text>
      <Button title={step.title} kind="ghost" onPress={step.go} />
    </>
  );
}
