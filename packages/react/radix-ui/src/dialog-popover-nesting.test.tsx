import * as React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as Dialog from '@radix-ui/react-dialog';
import * as Popover from '@radix-ui/react-popover';

async function flushTimers() {
  await act(async () => {
    await new Promise((resolve) => window.setTimeout(resolve, 0));
  });
}

function firePointerMouseClick(target: Element) {
  fireEvent.pointerDown(target, { pointerType: 'mouse' });
  fireEvent.mouseDown(target);
  fireEvent.pointerUp(target, { pointerType: 'mouse' });
  fireEvent.mouseUp(target);
  fireEvent.click(target);
}

// End-to-end coverage for a Dialog with a Popover mounted in the same frame
// (both open initially). The layer registry inserts the nested Popover first
// (child effects run first), which used to make the outer Dialog claim the
// outside click and dismiss together with the Popover, leaving the body
// pointer-events lock stuck and focus without a surviving target.
describe('Dialog with a same-frame nested Popover', () => {
  afterEach(() => {
    cleanup();
    document.body.style.pointerEvents = '';
  });

  it('dismisses only the topmost Popover and keeps the Dialog alive', async () => {
    const onDialogOpenChange = vi.fn();
    const onPopoverOpenChange = vi.fn();

    function App() {
      const [dialogOpen, setDialogOpen] = React.useState(true);
      const [popoverOpen, setPopoverOpen] = React.useState(true);

      return (
        <div>
          <Dialog.Root
            open={dialogOpen}
            onOpenChange={(open) => {
              onDialogOpenChange(open);
              setDialogOpen(open);
            }}
          >
            <Dialog.Trigger data-testid="dialog-trigger">open dialog</Dialog.Trigger>
            <button type="button" data-testid="page-button">
              page button
            </button>
            <Dialog.Portal>
              <Dialog.Overlay data-testid="dialog-overlay" />
              <Dialog.Content data-testid="dialog-content">
                <Dialog.Title>Dialog title</Dialog.Title>
                <Dialog.Description>Dialog description</Dialog.Description>
                <Popover.Root
                  open={popoverOpen}
                  onOpenChange={(open) => {
                    onPopoverOpenChange(open);
                    setPopoverOpen(open);
                  }}
                >
                  <Popover.Trigger data-testid="popover-trigger">open popover</Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Content data-testid="popover-content">
                      <input aria-label="popover input" />
                      <button type="button">popover action</button>
                    </Popover.Content>
                  </Popover.Portal>
                </Popover.Root>
                <Dialog.Close data-testid="dialog-close">close dialog</Dialog.Close>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      );
    }

    render(<App />);
    await flushTimers();
    await flushTimers();

    expect(screen.getByTestId('dialog-content')).toBeInTheDocument();
    expect(screen.getByTestId('popover-content')).toBeInTheDocument();
    expect(document.body.style.pointerEvents).toBe('none');

    firePointerMouseClick(screen.getByTestId('page-button'));
    await flushTimers();
    await flushTimers();

    expect(onPopoverOpenChange).toHaveBeenCalledWith(false);
    expect(onDialogOpenChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('dialog-content')).toBeInTheDocument();

    await waitFor(() => expect(screen.queryByTestId('popover-content')).not.toBeInTheDocument());

    // The surviving Dialog still holds the body pointer-events lock.
    expect(document.body.style.pointerEvents).toBe('none');

    // Closing the Dialog afterwards releases the lock and returns focus to its
    // trigger, which remained mounted throughout.
    fireEvent.click(screen.getByTestId('dialog-close'));
    await flushTimers();
    await waitFor(() => expect(onDialogOpenChange).toHaveBeenCalledWith(false));
    await flushTimers();

    expect(document.body.style.pointerEvents).toBe('');
    expect(screen.getByTestId('dialog-trigger')).toHaveFocus();
  });
});
