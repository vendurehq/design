import type { Meta, StoryObj } from '@storybook/react';
import { PanelLeftIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../src/components/atoms/command.tsx';
import { SearchTrigger } from '../src/components/molecules/search-trigger.tsx';
import { expectPx } from './pixel.ts';

const meta = {
  title: 'Molecules/SearchTrigger',
  component: SearchTrigger,
  tags: ['autodocs'],
  args: { label: 'Search', shortcutKey: 'K', collapse: 'never' },
  argTypes: {
    collapse: { control: 'inline-radio', options: ['md', 'never', 'always'] },
    shortcutKey: { control: 'text' },
  },
} satisfies Meta<typeof SearchTrigger>;

export default meta;
type Story = StoryObj<typeof meta>;

function labelTextRect(label: HTMLElement) {
  const range = label.ownerDocument.createRange();
  range.selectNodeContents(label);
  return range.getBoundingClientRect();
}

// The consumer binds the shortcut and opens the palette; the trigger only
// shows the shortcut and calls `onClick`.
function usePaletteShortcut(open: () => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);
}

function Palette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <Command>
        <CommandInput placeholder="Search" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          <CommandGroup heading="Pages">
            <CommandItem>Overview</CommandItem>
            <CommandItem>Deployments</CommandItem>
            <CommandItem>Logs</CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}

// The field alone: a button with the word, the shortcut at the end, and the
// palette on click or on the shortcut.
export const Default: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    usePaletteShortcut(() => setOpen(true));
    return (
      <>
        <SearchTrigger {...args} onClick={() => setOpen(true)} />
        <Palette open={open} onOpenChange={setOpen} />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Search (command palette)' });
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    const apple = /mac|iphone|ipad/i.test(navigator.platform);
    await expect(trigger).toHaveTextContent(apple ? '⌘K' : 'Ctrl K');
    const icon = trigger.querySelector('svg')?.getBoundingClientRect();
    const label = labelTextRect(canvas.getByText('Search'));
    await expectPx(icon && label.left - icon.right, 8, 'icon to label');
    await userEvent.click(trigger);
    const body = within(canvasElement.ownerDocument.body);
    await waitFor(() => expect(body.getByRole('dialog')).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
  },
};

function visibleFraction(element: Element) {
  return new Promise<number>((resolve) => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      observer.disconnect();
      resolve(entry.intersectionRatio);
    });
    observer.observe(element);
  });
}

/** The shortcut leaves the field when its container narrows and returns when it grows. */
export const NarrowContainer: Story = {
  render: (args) => (
    <div className="flex items-start gap-4">
      <div className="w-13.5">
        <SearchTrigger {...args} width="full" />
      </div>
      <div className="w-55" dir="rtl">
        <SearchTrigger {...args} width="full" label="بحث" shortcutKey="ض" />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const narrow = canvas.getByRole('button', { name: 'Search (command palette)' });
    const expanded = canvas.getByRole('button', { name: 'بحث (command palette)' });
    const narrowShortcut = narrow.querySelector('kbd');
    const expandedShortcut = expanded.querySelector('kbd');
    if (!narrowShortcut || !expandedShortcut) throw new Error('Expected both shortcut hints');
    await expect(await visibleFraction(narrowShortcut)).toBe(0);
    await expect(await visibleFraction(expandedShortcut)).toBe(1);
    await expect(expandedShortcut).toHaveTextContent('ض');
    await expect(within(narrow).getByText('Search').getBoundingClientRect().width).toBeGreaterThan(0);

    await userEvent.tab();
    await expect(narrow).toHaveFocus();
    const apple = /mac|iphone|ipad/i.test(navigator.platform);
    await expect(narrow).toHaveAttribute('aria-keyshortcuts', apple ? 'Meta+K' : 'Control+K');
    try {
      narrow.style.width = '220px';
      await expect(await visibleFraction(narrowShortcut)).toBe(1);
      expanded.style.width = '54px';
      await expect(await visibleFraction(expandedShortcut)).toBe(0);
      for (const [trigger, shortcut, label] of [
        [narrow, narrowShortcut, within(narrow).getByText('Search')],
        [expanded, expandedShortcut, within(expanded).getByText('بحث')],
      ] as const) {
        const truncatedWidths = [];
        let fullLabelHasFit = false;
        let visibleShortcutCount = 0;
        for (let width = 54; width <= 150; width += 1) {
          trigger.style.width = `${width}px`;
          const labelFits = label.clientWidth === label.scrollWidth;
          const shortcutVisible =
            shortcut.getBoundingClientRect().top < trigger.getBoundingClientRect().bottom;
          if (shortcutVisible) visibleShortcutCount += 1;
          if (!labelFits && (fullLabelHasFit || shortcutVisible)) truncatedWidths.push(width);
          fullLabelHasFit ||= labelFits;
        }
        await expect(visibleShortcutCount).toBeGreaterThan(0);
        await expect(truncatedWidths).toEqual([]);
      }
    } finally {
      narrow.style.removeProperty('width');
      expanded.style.removeProperty('width');
      narrow.blur();
    }
  },
};

/**
 * `width="full"` fills its container, such as the top of a sidebar. While the
 * sidebar opens from its 48px icon rail to 256px, the field follows, and the
 * shortcut hint shows only once the label and the hint both fit.
 */
export const FillContainer: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState(true);
    return (
      <div className="flex flex-col items-start gap-4">
        <Button variant="outline" size="sm" onClick={() => setOpen((last) => !last)}>
          {open ? 'Close the sidebar' : 'Open the sidebar'}
        </Button>
        <div
          data-testid="sidebar"
          className={`bg-sidebar border-sidebar-border overflow-hidden border p-2 transition-[width] duration-200 ease-linear ${open ? 'w-64' : 'w-12'}`}
        >
          <SearchTrigger {...args} width="full" />
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const sidebar = canvas.getByTestId('sidebar');
    const trigger = canvas.getByRole('button', { name: 'Search (command palette)' });
    const shortcut = trigger.querySelector('kbd');
    if (!shortcut) throw new Error('Expected the shortcut hint');
    // Open: the field fills the sidebar, less its 8px padding and 1px border.
    await expectPx(trigger.getBoundingClientRect().width, 256 - 18);
    await expect(await visibleFraction(shortcut)).toBe(1);
    // Every width from the rail to the open sidebar: the hint is either
    // fully inside the field or wrapped below it, out of sight.
    const sticksOut: number[] = [];
    let shownFrom: number | undefined;
    try {
      for (let width = 48; width <= 256; width += 1) {
        sidebar.style.width = `${width}px`;
        sidebar.style.transition = 'none';
        const field = trigger.getBoundingClientRect();
        const hint = shortcut.getBoundingClientRect();
        const shown = hint.top < field.bottom;
        if (shown && (hint.right > field.right || hint.left < field.left)) sticksOut.push(width);
        if (shown) shownFrom ??= Math.round(field.width);
      }
    } finally {
      sidebar.style.removeProperty('width');
      sidebar.style.removeProperty('transition');
    }
    await expect(sticksOut).toEqual([]);
    await expect(shownFrom).toBeDefined();
  },
};

const longLabel = 'Search products, collections and customers';

/** A long label can truncate in a fixed field and fill an intrinsically sized field. */
export const LongLabel: Story = {
  args: { label: longLabel, shortcutKey: 'PageDown' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: `${longLabel} (command palette)` });
    const label = canvas.getByText(longLabel);
    const shortcut = trigger.querySelector('kbd');
    if (!shortcut) throw new Error('Expected the shortcut hint');
    await expect(await visibleFraction(shortcut)).toBe(0);
    await expect(label.clientWidth).toBeGreaterThan(30);
    await expect(label.clientWidth).toBeLessThan(label.scrollWidth);
    try {
      for (const width of ['fit-content', 'auto']) {
        trigger.style.width = width;
        await expect(label.clientWidth).toBe(label.scrollWidth);
        await expect(await visibleFraction(shortcut)).toBe(1);
      }
    } finally {
      trigger.style.removeProperty('width');
    }
  },
};

// `collapse="always"`: the 28px icon button of a narrow top bar. The default
// `collapse="md"` turns into it below 768px.
/**
 * The 28px icon button. Plays: the 14px icon sits 7px from each side, in
 * left to right and in right to left.
 */
export const Collapsed: Story = {
  args: { collapse: 'always' },
  render: (args) => (
    <div className="flex gap-4">
      <SearchTrigger {...args} />
      <div dir="rtl">
        <SearchTrigger {...args} />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const triggers = within(canvasElement).getAllByRole('button', { name: 'Search (command palette)' });
    for (const trigger of triggers) {
      const box = trigger.getBoundingClientRect();
      const icon = trigger.querySelector('svg')?.getBoundingClientRect();
      await expectPx(box.width, 28);
      await expectPx(icon && icon.left - box.left, 7, 'icon to the left edge');
      await expectPx(icon && box.right - icon.right, 7, 'icon to the right edge');
    }
  },
};

// In a top bar, at the end, next to a ghost button. Narrow the canvas below
// 768px to see it shrink to the icon button.
export const InTopBar: Story = {
  parameters: { layout: 'fullscreen' },
  args: { collapse: 'md' },
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    usePaletteShortcut(() => setOpen(true));
    return (
      // biome-ignore lint/plugin/no-raw-shadow: copies the AppShell header hairline
      <header className="flex h-13 items-center gap-1.5 bg-background pr-5 pl-3 shadow-[inset_0_-1px_0_var(--border)]">
        <Button variant="ghost" size="icon-sm" aria-label="Toggle sidebar">
          <PanelLeftIcon />
        </Button>
        <span className="text-sm font-medium">Deployments</span>
        <div className="ml-auto flex items-center gap-1">
          <SearchTrigger {...args} onClick={() => setOpen(true)} />
        </div>
        <Palette open={open} onOpenChange={setOpen} />
      </header>
    );
  },
};

/**
 * Right to left: the icon sits at the start edge, now the right one, and the
 * shortcut at the end edge, the left one. Plays: the shortcut is 6px from the
 * left edge and the icon 10px from the right edge, the mirror of left to right.
 */
export const RightToLeft: Story = {
  render: (args) => (
    <div dir="rtl">
      <SearchTrigger {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Search (command palette)' });
    const box = trigger.getBoundingClientRect();
    const icon = trigger.querySelector('svg')?.getBoundingClientRect();
    const kbd = trigger.querySelector('[data-slot="kbd"]')?.getBoundingClientRect();
    const label = labelTextRect(canvas.getByText('Search'));
    await expect(icon && Math.round(box.right - icon.right)).toBe(10);
    await expect(kbd && Math.round(kbd.left - box.left)).toBe(6);
    await expectPx(icon && icon.left - label.right, 8, 'icon to label');
  },
};
