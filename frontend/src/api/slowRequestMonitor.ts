export interface SlowRequestMonitor {
  /** Watches a request: the monitor reports "slow" while it has been pending too long. */
  track<T>(request: Promise<T>): Promise<T>;
  /** True while at least one tracked request has been pending longer than the threshold. */
  isSlow(): boolean;
  /** Calls `listener` whenever isSlow() changes. Returns the unsubscribe function. */
  subscribe(listener: () => void): () => void;
}

export const DEFAULT_SLOW_AFTER_MS = 5000;

/**
 * Counts the requests that have been pending longer than `slowAfterMs`. A free-tier backend that
 * went to sleep answers its first request after up to a minute; the UI uses this to say so
 * instead of looking broken.
 */
export function createSlowRequestMonitor(slowAfterMs = DEFAULT_SLOW_AFTER_MS): SlowRequestMonitor {
  let slowCount = 0;
  const listeners = new Set<() => void>();

  const adjustSlowCount = (change: 1 | -1) => {
    const wasSlow = slowCount > 0;
    slowCount += change;
    if (wasSlow !== slowCount > 0) listeners.forEach((listener) => listener());
  };

  return {
    track(request) {
      let isSlow = false;
      const timer = setTimeout(() => {
        isSlow = true;
        adjustSlowCount(1);
      }, slowAfterMs);
      const settle = () => {
        clearTimeout(timer);
        if (isSlow) adjustSlowCount(-1);
      };
      request.then(settle, settle);
      return request;
    },
    isSlow: () => slowCount > 0,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
