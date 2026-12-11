import { useSyncExternalStore } from 'react';
import { useSlowRequestMonitor } from '@/api/ApiContext';
import { Notice } from './ui/Notice';

/** Tells the user the (sleeping) server is waking up when a request is slow. */
export function SlowServerNotice() {
  const monitor = useSlowRequestMonitor();
  const isSlow = useSyncExternalStore(monitor.subscribe, monitor.isSlow);
  if (!isSlow) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-50 mx-auto w-full max-w-xl p-3">
      <Notice tone="info">Waking up the server, this can take up to a minute…</Notice>
    </div>
  );
}
