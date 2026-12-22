import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Access } from './access';
import { Button } from './components/Button';
import { useApp } from './state';
import { space, type } from './theme';
import { LinkKey } from './types';

export const linkInfo: Record<LinkKey, { access: Access; file: string; title: string; about: string }> = {
  hub: { access: 'docs', file: 'Google Doc', title: 'Tasks doc', about: 'A doc with To-dos, Tasks, Reminders or Goals headings. Captures go under Quick capture.' },
  dayLog: { access: 'sheets', file: 'Google Sheet', title: 'Day log sheet', about: 'Each entry adds a row under your column headers. A blank sheet gets headers.' },
  macros: { access: 'sheets', file: 'Google Sheet', title: 'Food sheet', about: 'Needs a log tab for meals and a targets tab with key and value columns.' },
  journal: { access: 'docs', file: 'Google Doc', title: 'Journal doc', about: 'Your debriefs and mood log. New debriefs go after your latest dated entry, or under an Entries heading.' },
  briefs: {
    access: 'docs',
    file: 'Google Doc',
    title: 'Briefs doc',
    about: 'Optional. Each day starts with a line like "=== 2026-12-20 ===" and has sections like "## Weather". Briefs show in Journal and on Today.',
  },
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
    link: { text: `Add your ${info.title} link in Settings to ${what}.`, title: 'Open Settings', go: () => router.push('/settings') },
    access: { text: `Allow Google access to ${what}.`, title: 'Allow access', go: () => allow(info.access) },
  }[source.status];
  return (
    <>
      <Text style={[type.caption, { marginBottom: space.s }]}>{step.text}</Text>
      <Button title={step.title} kind="ghost" onPress={step.go} />
    </>
  );
}
