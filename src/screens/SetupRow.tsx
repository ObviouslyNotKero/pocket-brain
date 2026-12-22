import { useRouter } from 'expo-router';
import { ListRow } from '../components/List';
import { linkInfo, Source } from '../source';
import { useApp } from '../state';
import { LinkKey } from '../types';

export function SetupRow({ source, link, label, file }: { source: Source; link: LinkKey; label: string; file: string }) {
  const { signIn, allow } = useApp();
  const router = useRouter();
  if (source.status === 'ready') return null;
  const step = {
    signin: { detail: 'Sign in with Google', go: signIn },
    link: { detail: `Add your ${file} link in Settings`, go: () => router.push('/settings') },
    access: { detail: 'Allow Google access', go: () => allow(linkInfo[link].access) },
  }[source.status];
  return <ListRow label={label} detail={step.detail} onPress={step.go} />;
}
