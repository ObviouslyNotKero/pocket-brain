import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Access } from './access';
import { sendCapture } from './features/capture/send';
import { sendDayLog } from './features/daylog/send';
import { sendDebrief } from './features/debrief/send';
import { sendMeal } from './features/macros/send';
import { sendTask } from './features/tasks/send';
import { recheck } from './google';
import { outbox } from './lib/queue';
import { isMine } from './owner';
import { useApp } from './state';

const handlers = { capture: sendCapture, task: sendTask, dayLog: sendDayLog, meal: sendMeal, debrief: sendDebrief };
const needs: Record<string, Access> = { capture: 'docs', task: 'docs', dayLog: 'sheets', meal: 'sheets', debrief: 'docs' };

export function useSync() {
  const { ready, account, access, settings, syncQuietly, offerOthers } = useApp();
  const email = account?.email;

  useEffect(() => {
    if (!ready) return;
    outbox.start(handlers, (item) => (email && access[needs[item.kind]] && isMine(item.createdAt, email) ? settings : null));
    outbox.flush();
  }, [ready, email, access, settings]);

  useEffect(() => {
    if (ready && email && access.sheets) syncQuietly();
  }, [ready, email, access.sheets, syncQuietly]);

  useEffect(() => {
    if (ready && email) offerOthers();
  }, [ready, email, offerOthers]);

  useEffect(() => {
    if (!ready || !email) return;
    const send = async () => {
      await recheck();
      outbox.flush();
      syncQuietly();
    };
    const timer = setInterval(() => {
      if (AppState.currentState === 'active' && outbox.items().length > 0) outbox.flush();
    }, 30000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') send();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [ready, email, syncQuietly]);
}
