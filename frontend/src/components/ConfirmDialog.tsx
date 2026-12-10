import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './ui/Button';
import { Notice } from './ui/Notice';

export interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  closeLabel?: string;
  pending?: boolean;
  /** A failure from the last attempt. The dialog stays open so the person can read it. */
  error?: string | null;
  /** For a failure that retrying cannot fix: only a Close button is left. */
  hideConfirm?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

const FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled)';

/**
 * A modal that asks "are you sure?". It is mounted only while open. While it is open: focus
 * starts on the safe choice, Tab stays inside, Escape and the backdrop close it, and closing
 * hands focus back to whatever opened it. While the action is pending nothing can close it, so
 * a half-finished request is never abandoned on screen.
 */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  closeLabel = 'Cancel',
  pending = false,
  error = null,
  hideConfirm = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Read during the first render, before the dialog's own autofocus can move it.
  const [opener] = useState(() => document.activeElement as HTMLElement | null);

  // The latest values, so the one document listener below never goes stale.
  const live = useRef({ pending, onClose });
  useEffect(() => {
    live.current = { pending, onClose };
  });

  useEffect(() => {
    if (pending) dialogRef.current?.focus();
    else closeRef.current?.focus();
  }, [pending]);

  useEffect(() => () => opener?.focus(), [opener]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const dialog = dialogRef.current;
      if (!dialog) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        if (!live.current.pending) live.current.onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const active = document.activeElement;
      const outside = !dialog.contains(active) || active === dialog;
      if (outside || (event.shiftKey && active === first) || (!event.shiftKey && active === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return createPortal(
    <div
      data-testid="dialog-backdrop"
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink/60 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget && !pending) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="flex w-full max-w-md flex-col gap-4 rounded-xl border-2 border-ink bg-card p-6 shadow-[6px_6px_0_0_var(--color-ink)]"
      >
        <h2 id={titleId} className="font-display text-2xl font-bold">
          {title}
        </h2>
        <div id={descriptionId} className="text-base text-ink-soft">
          {children}
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button ref={closeRef} variant="secondary" disabled={pending} onClick={onClose}>
            {hideConfirm ? 'Close' : closeLabel}
          </Button>
          {!hideConfirm && (
            <Button disabled={pending} onClick={onConfirm}>
              {pending ? 'Working…' : confirmLabel}
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
