import * as React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as Menu from './menu';

vi.setConfig({ testTimeout: 20000, hookTimeout: 20000 });

// Platform keymap for the admin header: vim-style vertical navigation
// (`j` next / `k` previous), `l` expands a submenu and `h` closes it, with a
// deliberately slow 400ms hover-open wait.
const platformKeyboard: Menu.MenuKeyboardConfig = {
  nextKeys: ['j'],
  prevKeys: ['k'],
  openSubmenuKeys: ['l'],
  closeSubmenuKeys: ['h'],
  hoverOpenDelay: 400,
  pointerGraceDelay: 300,
};

const FIRST_ITEM_TEXT = 'First item';
const SUB_TRIGGER_TEXT = 'Sub trigger';
const AFTER_SUB_TEXT = 'After sub';
const SUB_ITEM_ONE_TEXT = 'Sub item one';
const SUB_ITEM_TWO_TEXT = 'Sub item two';

function PlatformMenu(props: { keyboard?: Menu.MenuKeyboardConfig }) {
  const [rootOpen, setRootOpen] = React.useState(true);
  const [subOpen, setSubOpen] = React.useState(false);

  return (
    <Menu.Root open={rootOpen} onOpenChange={setRootOpen} keyboard={props.keyboard}>
      <Menu.Content aria-label="Platform menu">
        <Menu.Item>{FIRST_ITEM_TEXT}</Menu.Item>
        <Menu.Sub open={subOpen} onOpenChange={setSubOpen}>
          <Menu.SubTrigger>{SUB_TRIGGER_TEXT}</Menu.SubTrigger>
          <Menu.Portal>
            <Menu.SubContent aria-label="Platform submenu">
              <Menu.Item>{SUB_ITEM_ONE_TEXT}</Menu.Item>
              <Menu.Item>{SUB_ITEM_TWO_TEXT}</Menu.Item>
            </Menu.SubContent>
          </Menu.Portal>
        </Menu.Sub>
        <Menu.Item>{AFTER_SUB_TEXT}</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

const triggerRect = {
  x: 100,
  y: 200,
  top: 200,
  left: 100,
  right: 320,
  bottom: 240,
  width: 220,
  height: 40,
  toJSON: () => ({}),
} as DOMRect;

describe('Menu unified keyboard and timing config', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('moves focus with the remapped next key (j) through the shared table', async () => {
    render(<PlatformMenu keyboard={platformKeyboard} />);

    const firstItem = await screen.findByText(FIRST_ITEM_TEXT);
    const subTrigger = screen.getByText(SUB_TRIGGER_TEXT);

    firstItem.focus();
    fireEvent.keyDown(firstItem, { key: 'j' });

    await waitFor(() => expect(document.activeElement).toBe(subTrigger));
  });

  it('opens the submenu with the remapped expand key (l) and makes roving yield', async () => {
    render(<PlatformMenu keyboard={platformKeyboard} />);

    const subTrigger = await screen.findByText(SUB_TRIGGER_TEXT);
    const afterSubItem = screen.getByText(AFTER_SUB_TEXT);
    subTrigger.focus();

    fireEvent.keyDown(subTrigger, { key: 'l' });

    const subItemOne = await screen.findByText(SUB_ITEM_ONE_TEXT);
    await waitFor(() => expect(subItemOne).toHaveFocus());
    expect(afterSubItem).not.toHaveFocus();
  });

  it('keeps the pending hover-open alive on a diagonal move when the wait is 400ms', async () => {
    render(<PlatformMenu keyboard={platformKeyboard} />);

    const subTrigger = await screen.findByText(SUB_TRIGGER_TEXT);
    vi.spyOn(subTrigger, 'getBoundingClientRect').mockReturnValue(triggerRect);

    // Pointer enters the trigger and arms the 400ms open timer.
    fireEvent.pointerMove(subTrigger, { pointerType: 'mouse', clientX: 200, clientY: 220 });
    // It leaves the trigger first, diagonally toward where the submenu appears.
    fireEvent.pointerLeave(subTrigger, { pointerType: 'mouse', clientX: 325, clientY: 220 });
    // Continues the diagonal approach through the predicted grace corridor.
    fireEvent.pointerMove(document, {
      pointerType: 'mouse',
      clientX: 400,
      clientY: 225,
    });

    const subItem = await screen.findByText(SUB_ITEM_ONE_TEXT, undefined, { timeout: 3000 });
    expect(subItem).toBeInTheDocument();
  }, 15000);

  it('revokes the pending hover-open when the pointer veers away from the corridor', async () => {
    render(<PlatformMenu keyboard={platformKeyboard} />);

    const subTrigger = await screen.findByText(SUB_TRIGGER_TEXT);
    vi.spyOn(subTrigger, 'getBoundingClientRect').mockReturnValue(triggerRect);

    fireEvent.pointerMove(subTrigger, { pointerType: 'mouse', clientX: 200, clientY: 220 });
    // Leave at the corridor entry so the pending trigger becomes revocable.
    fireEvent.pointerLeave(subTrigger, { pointerType: 'mouse', clientX: 325, clientY: 220 });
    // Then move away to the left, outside the predicted corridor.
    fireEvent.pointerMove(document, {
      pointerType: 'mouse',
      clientX: 60,
      clientY: 220,
    });

    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(screen.queryByText(SUB_ITEM_ONE_TEXT)).not.toBeInTheDocument();
  }, 15000);

  it('keeps the default arrow and Enter behavior without a config', async () => {
    render(<PlatformMenu />);

    const firstItem = await screen.findByText(FIRST_ITEM_TEXT);
    const subTrigger = screen.getByText(SUB_TRIGGER_TEXT);

    firstItem.focus();
    fireEvent.keyDown(firstItem, { key: 'ArrowDown' });
    await waitFor(() => expect(document.activeElement).toBe(subTrigger));

    subTrigger.focus();
    fireEvent.keyDown(subTrigger, { key: 'ArrowRight' });
    const subItem = await screen.findByText(SUB_ITEM_ONE_TEXT);
    expect(subItem).toBeInTheDocument();
  });
});
