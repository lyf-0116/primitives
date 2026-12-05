import * as React from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import * as RovingFocusGroup from './roving-focus-group';

const defaultKeyMap: RovingFocusGroup.RovingFocusKeyMap = {
  vertical: { prev: ['ArrowUp'], next: ['ArrowDown'] },
  horizontal: { prev: ['ArrowLeft'], next: ['ArrowRight'] },
  first: ['Home', 'PageUp'],
  last: ['End', 'PageDown'],
};

function RovingHarness(props: {
  orientation?: 'vertical' | 'horizontal';
  keyMap?: RovingFocusGroup.RovingFocusKeyMap;
}) {
  return (
    <RovingFocusGroup.Root orientation={props.orientation ?? 'vertical'} keyMap={props.keyMap}>
      <RovingFocusGroup.Item data-testid="item-1">One</RovingFocusGroup.Item>
      <RovingFocusGroup.Item data-testid="item-2">Two</RovingFocusGroup.Item>
      <RovingFocusGroup.Item data-testid="item-3">Three</RovingFocusGroup.Item>
    </RovingFocusGroup.Root>
  );
}

describe('RovingFocusGroup configurable key map', () => {
  afterEach(cleanup);

  it('keeps default vertical arrow navigation and ignores horizontal keys', async () => {
    const { getByTestId } = render(<RovingHarness />);
    const firstItem = getByTestId('item-1');
    const secondItem = getByTestId('item-2');

    firstItem.focus();
    fireEvent.keyDown(firstItem, { key: 'ArrowDown' });
    await waitFor(() => expect(document.activeElement).toBe(secondItem));

    fireEvent.keyDown(secondItem, { key: 'ArrowRight' });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.activeElement).toBe(secondItem);
  });

  it('keeps default horizontal arrow navigation and ignores vertical keys', async () => {
    const { getByTestId } = render(<RovingHarness orientation="horizontal" />);
    const firstItem = getByTestId('item-1');
    const secondItem = getByTestId('item-2');

    firstItem.focus();
    fireEvent.keyDown(firstItem, { key: 'ArrowRight' });
    await waitFor(() => expect(document.activeElement).toBe(secondItem));

    fireEvent.keyDown(secondItem, { key: 'ArrowDown' });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.activeElement).toBe(secondItem);
  });

  it('drives vertical navigation from the mapped intent (j / k)', async () => {
    const vimKeyMap: RovingFocusGroup.RovingFocusKeyMap = {
      ...defaultKeyMap,
      vertical: { prev: ['k'], next: ['j'] },
      first: ['g'],
      last: ['G'],
    };
    const { getByTestId } = render(<RovingHarness keyMap={vimKeyMap} />);
    const firstItem = getByTestId('item-1');
    const secondItem = getByTestId('item-2');
    const thirdItem = getByTestId('item-3');

    firstItem.focus();
    fireEvent.keyDown(firstItem, { key: 'j' });
    await waitFor(() => expect(document.activeElement).toBe(secondItem));

    fireEvent.keyDown(secondItem, { key: 'j' });
    await waitFor(() => expect(document.activeElement).toBe(thirdItem));

    fireEvent.keyDown(thirdItem, { key: 'k' });
    await waitFor(() => expect(document.activeElement).toBe(secondItem));

    // Arrow keys are no longer in the vertical mapping, so they must not move.
    fireEvent.keyDown(secondItem, { key: 'ArrowDown' });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.activeElement).toBe(secondItem);

    // Mapped first/last bindings resolve through the same table.
    fireEvent.keyDown(secondItem, { key: 'g' });
    await waitFor(() => expect(document.activeElement).toBe(firstItem));
  });

  it('does not move focus when a composed handler already prevented the key', async () => {
    const { getByTestId } = render(
      <RovingFocusGroup.Root orientation="vertical">
        <RovingFocusGroup.Item
          data-testid="item-1"
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') event.preventDefault();
          }}
        >
          One
        </RovingFocusGroup.Item>
        <RovingFocusGroup.Item data-testid="item-2">Two</RovingFocusGroup.Item>
      </RovingFocusGroup.Root>,
    );
    const firstItem = getByTestId('item-1');
    const secondItem = getByTestId('item-2');

    firstItem.focus();
    fireEvent.keyDown(firstItem, { key: 'ArrowDown' });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.activeElement).toBe(firstItem);
    expect(secondItem).toBeInTheDocument();
  });
});
