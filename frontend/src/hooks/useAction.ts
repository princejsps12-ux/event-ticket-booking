import { useCallback, useState } from 'react';
import { messageFor } from '@/lib/errors';

/**
 * Runs an async action and tracks "in progress" and "failed with this message", which is all a
 * form or a button needs. Resolves to true on success so callers can react without try/catch.
 */
export function useAction<Args extends unknown[]>(action: (...args: Args) => Promise<void>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (...args: Args): Promise<boolean> => {
      setPending(true);
      setError(null);
      try {
        await action(...args);
        return true;
      } catch (caught) {
        setError(messageFor(caught));
        return false;
      } finally {
        setPending(false);
      }
    },
    [action],
  );

  const reset = useCallback(() => setError(null), []);

  return { run, pending, error, reset };
}
