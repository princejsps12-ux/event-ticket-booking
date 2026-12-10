import type { ReactNode } from 'react';

export interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  closeLabel?: string;
  pending?: boolean;
  /** A failure from the last attempt. The dialog stays open so the person can read it. */
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** Stub: behaviour comes after the failing tests. */
export function ConfirmDialog(_props: ConfirmDialogProps) {
  return null;
}
