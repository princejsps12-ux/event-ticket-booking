import { afterEach, beforeEach } from 'vitest';
import { createSlowRequestMonitor } from '@/api/slowRequestMonitor';

/** A request the test settles by hand. */
function pendingRequest() {
  let finish: (value: string) => void = () => undefined;
  let fail: (reason: Error) => void = () => undefined;
  const promise = new Promise<string>((resolve, reject) => {
    finish = resolve;
    fail = reject;
  });
  return { promise, finish, fail };
}

describe('createSlowRequestMonitor', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is not slow before the threshold, and slow once a request is pending past it', async () => {
    const monitor = createSlowRequestMonitor(5000);
    const request = pendingRequest();
    void monitor.track(request.promise);

    await vi.advanceTimersByTimeAsync(4999);
    expect(monitor.isSlow()).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    expect(monitor.isSlow()).toBe(true);
  });

  it('never becomes slow for a request that settles in time', async () => {
    const monitor = createSlowRequestMonitor(5000);
    const request = pendingRequest();
    const tracked = monitor.track(request.promise);

    request.finish('done');
    await expect(tracked).resolves.toBe('done');
    await vi.advanceTimersByTimeAsync(10_000);

    expect(monitor.isSlow()).toBe(false);
  });

  it('stops being slow when the slow request succeeds', async () => {
    const monitor = createSlowRequestMonitor(5000);
    const request = pendingRequest();
    const tracked = monitor.track(request.promise);
    await vi.advanceTimersByTimeAsync(6000);
    expect(monitor.isSlow()).toBe(true);

    request.finish('done');
    await tracked;

    expect(monitor.isSlow()).toBe(false);
  });

  it('stops being slow when the slow request fails, and passes the failure on', async () => {
    const monitor = createSlowRequestMonitor(5000);
    const request = pendingRequest();
    const tracked = monitor.track(request.promise);
    const outcome = expect(tracked).rejects.toThrow('boom');
    await vi.advanceTimersByTimeAsync(6000);

    request.fail(new Error('boom'));
    await outcome;

    expect(monitor.isSlow()).toBe(false);
  });

  it('stays slow until every slow request has settled', async () => {
    const monitor = createSlowRequestMonitor(5000);
    const first = pendingRequest();
    const second = pendingRequest();
    const trackedFirst = monitor.track(first.promise);
    const trackedSecond = monitor.track(second.promise);
    await vi.advanceTimersByTimeAsync(6000);

    first.finish('a');
    await trackedFirst;
    expect(monitor.isSlow()).toBe(true);

    second.finish('b');
    await trackedSecond;
    expect(monitor.isSlow()).toBe(false);
  });

  it('notifies subscribers when slowness starts and ends, and not after unsubscribing', async () => {
    const monitor = createSlowRequestMonitor(5000);
    const listener = vi.fn();
    const unsubscribe = monitor.subscribe(listener);
    const request = pendingRequest();
    const tracked = monitor.track(request.promise);

    await vi.advanceTimersByTimeAsync(6000);
    expect(listener).toHaveBeenCalledTimes(1);

    request.finish('done');
    await tracked;
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    const another = pendingRequest();
    void monitor.track(another.promise);
    await vi.advanceTimersByTimeAsync(6000);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
