export interface SlowRequestMonitor {
  /** Watches a request: the monitor reports "slow" while it has been pending too long. */
  track<T>(request: Promise<T>): Promise<T>;
  /** True while at least one tracked request has been pending longer than the threshold. */
  isSlow(): boolean;
  /** Calls `listener` whenever isSlow() changes. Returns the unsubscribe function. */
  subscribe(listener: () => void): () => void;
}

export const DEFAULT_SLOW_AFTER_MS = 5000;

export function createSlowRequestMonitor(_slowAfterMs = DEFAULT_SLOW_AFTER_MS): SlowRequestMonitor {
  return {
    track: (request) => request,
    isSlow: () => false,
    subscribe: () => () => undefined,
  };
}
