import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ConfirmDialog, type ConfirmDialogProps } from '@/components/ConfirmDialog';

function renderDialog(props: Partial<ConfirmDialogProps> = {}) {
  const onConfirm = vi.fn();
  const onClose = vi.fn();
  render(
    <>
      <button>Outside before</button>
      <ConfirmDialog
        title="Cancel this booking?"
        confirmLabel="Yes, cancel it"
        closeLabel="Keep it"
        onConfirm={onConfirm}
        onClose={onClose}
        {...props}
      >
        This gives the seats back.
      </ConfirmDialog>
      <button>Outside after</button>
    </>,
  );
  return { onConfirm, onClose, user: userEvent.setup() };
}

describe('ConfirmDialog', () => {
  it('is a modal dialog named by its title and described by its message', () => {
    renderDialog();
    const dialog = screen.getByRole('dialog', { name: 'Cancel this booking?' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('This gives the seats back.');
  });

  it('puts focus on the safe choice (close), not on the destructive one', () => {
    renderDialog();
    expect(screen.getByRole('button', { name: 'Keep it' })).toHaveFocus();
  });

  it('calls the close button "Cancel" unless told otherwise', () => {
    renderDialog({ closeLabel: undefined });
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('keeps Tab inside the dialog, wrapping from the last button to the first', async () => {
    const { user } = renderDialog();
    expect(screen.getByRole('button', { name: 'Keep it' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Yes, cancel it' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Keep it' })).toHaveFocus();
  });

  it('keeps Shift+Tab inside the dialog, wrapping from the first button to the last', async () => {
    const { user } = renderDialog();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Yes, cancel it' })).toHaveFocus();
  });

  it('pulls focus back in if it somehow lands outside', async () => {
    const { user } = renderDialog();
    screen.getByRole('button', { name: 'Outside after' }).focus();
    await user.tab();
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
  });

  it('closes on Escape', async () => {
    const { user, onClose, onConfirm } = renderDialog();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('closes when the close button is clicked', async () => {
    const { user, onClose } = renderDialog();
    await user.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when the backdrop is clicked, but not when the dialog itself is', async () => {
    const { user, onClose } = renderDialog();
    await user.click(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByTestId('dialog-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('confirms when the confirm button is clicked', async () => {
    const { user, onConfirm, onClose } = renderDialog();
    await user.click(screen.getByRole('button', { name: 'Yes, cancel it' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('while pending: disables both buttons, says it is working and ignores Escape and the backdrop', async () => {
    const { user, onClose } = renderDialog({ pending: true });
    expect(screen.getByRole('button', { name: 'Working…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Keep it' })).toBeDisabled();
    await user.keyboard('{Escape}');
    await user.click(screen.getByTestId('dialog-backdrop'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('shows the failure inside the dialog as an alert', () => {
    renderDialog({ error: 'This booking has already been cancelled' });
    expect(screen.getByRole('dialog')).toContainElement(screen.getByRole('alert'));
    expect(screen.getByRole('alert')).toHaveTextContent('This booking has already been cancelled');
  });

  it('can drop the confirm button, leaving only a Close button that takes focus', () => {
    renderDialog({ hideConfirm: true, error: 'Already cancelled' });
    expect(screen.queryByRole('button', { name: 'Yes, cancel it' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Keep it' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('gives focus back to the button that opened it when it closes', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          {open && (
            <ConfirmDialog
              title="Sure?"
              confirmLabel="Yes"
              onConfirm={() => undefined}
              onClose={() => setOpen(false)}
            >
              Really?
            </ConfirmDialog>
          )}
        </>
      );
    }
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
  });
});
