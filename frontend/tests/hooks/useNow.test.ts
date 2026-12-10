import { act, renderHook } from '@testing-library/react';
import { useNow } from '@/hooks/useNow';

describe('useNow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-03-01T10:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('starts at the current time', () => {
    const { result } = renderHook(() => useNow(1000));
    expect(result.current.toISOString()).toBe('2027-03-01T10:00:00.000Z');
  });

  it('moves forward on its own, so "already started" can appear while the page is open', () => {
    const { result } = renderHook(() => useNow(1000));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current.toISOString()).toBe('2027-03-01T10:00:03.000Z');
  });

  it('stops ticking when the component goes away', () => {
    const { unmount } = renderHook(() => useNow(1000));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
