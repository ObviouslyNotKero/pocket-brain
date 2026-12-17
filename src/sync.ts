import { useEffect } from 'react';
import { AppState } from 'react-native';
import { sendCapture } from './features/capture/send';
import { sendDayLog } from './features/daylog/send';
import { sendDebrief } from './features/debrief/send';
import { sendMeal } from './features/macros/send';
import { sendTask } from './features/tasks/send';
import { outbox } from './lib/queue';
import { useApp } from './state';

const handlers = { capture: sendCapture, task: sendTask, dayLog: sendDayLog, meal: sendMeal, debrief: sendDebrief };

export function useSync() {
  const { ready, account, access, settings, syncAll } = useApp();

  useEffect(() => {
    if (!ready) return;
    outbox.start(handlers, () => (account ? settings : null));
    outbox.flush();
  }, [ready, account, access, settings]);

  useEffect(() => {
    if (!ready || !account) return;
    const send = () => {
      outbox.flush();
      syncAll();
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
  }, [ready, account, syncAll]);
}
