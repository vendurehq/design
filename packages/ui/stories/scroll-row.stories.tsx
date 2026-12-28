import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';
import { DirectionProvider } from '../src/components/atoms/direction.tsx';
import { ScrollArea } from '../src/components/atoms/scroll-area.tsx';
import { ScrollRow, ScrollRowViewport } from '../src/components/molecules/scroll-row.tsx';

const meta = {
  title: 'Molecules/ScrollRow',
  component: ScrollRow,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A row that scrolls sideways and shows that it does. The edge that hides content fades out. With a mouse or trackpad, a scroll button shows at that edge while the pointer is over the row. A row that fits shows neither, and the row has no scrollbar. TabsNav, TabsList, ScrollArea, CodeBlock and SecretValue scroll sideways with it.',
      },
    },
  },
} satisfies Meta<typeof ScrollRow>;

export default meta;
type Story = StoryObj<typeof meta>;

const categories = [
  'All products',
  'Apparel',
  'Footwear',
  'Accessories',
  'Outdoor',
  'Home and garden',
  'Electronics',
  'Books',
  'Toys',
  'Sports',
  'Beauty',
  'Grocery',
];

function Categories({ count = categories.length }: { count?: number }) {
  return (
    <ScrollRow>
      <ScrollRowViewport className="flex items-center gap-2 p-1">
        {categories.slice(0, count).map((category) => (
          <Button key={category} variant="outline" size="sm">
            {category}
          </Button>
        ))}
      </ScrollRowViewport>
    </ScrollRow>
  );
}

// The buttons show on a real :hover, which synthetic events do not set, so
// the tests skip user-event's pointer-events check.
const user = userEvent.setup({ pointerEventsCheck: 0 });

function rowParts(canvasElement: HTMLElement) {
  const viewport = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-row-viewport"]');
  const start = canvasElement.querySelector<HTMLElement>('[data-edge="start"] button');
  const end = canvasElement.querySelector<HTMLElement>('[data-edge="end"] button');
  if (!viewport || !start || !end) throw new Error('ScrollRow parts are missing');
  return { viewport, start, end };
}

/**
 * Hover the row to show the scroll button. At rest only the end fades: the
 * row starts at its first item. Scroll, and the start fades too.
 */
export const Default: Story = {
  render: () => (
    <div className="w-80 max-w-full">
      <Categories />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const { viewport, start, end } = rowParts(canvasElement);
    await expect(viewport).toHaveAttribute('data-overflow-end');
    await expect(viewport).not.toHaveAttribute('data-overflow-start');
    // The buttons are for a fine pointer only.
    await expect(end.closest('[data-edge]')?.className).toContain('pointer-fine:flex');
    await expect(end).toHaveAttribute('tabindex', '-1');
    await expect(end.closest('[aria-hidden="true"]')).not.toBeNull();
    await expect(start).toHaveAttribute('aria-disabled', 'true');
    await user.click(end);
    await waitFor(() => expect(viewport.scrollLeft).toBeGreaterThan(0));
    await waitFor(() => expect(viewport).toHaveAttribute('data-overflow-start'));
  },
};

/**
 * The scroll buttons step most of a width at a time. When the last item comes
 * into view under the pointer, the button stays where it is, disabled, until
 * the pointer leaves it, so a second click does not land on that item.
 */
export const EndOfTheRow: Story = {
  render: () => (
    <div className="w-80 max-w-full">
      <Categories />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const { viewport, end } = rowParts(canvasElement);
    const place = end.getBoundingClientRect();
    await user.hover(end);
    // Click the end button until the row is at its end, as a reader would.
    // Each click waits for its smooth scroll to end, as a reader's would.
    for (let step = 0; step < 10 && viewport.hasAttribute('data-overflow-end'); step++) {
      const ended = new Promise((resolve) => {
        viewport.addEventListener('scrollend', resolve, { once: true });
        setTimeout(resolve, 2000);
      });
      await user.click(end);
      await ended;
    }
    await expect(viewport).not.toHaveAttribute('data-overflow-end');
    // Still shown, disabled and where it was, so another click lands on it.
    await expect(end).toHaveAttribute('data-shown');
    await expect(end).toHaveAttribute('aria-disabled', 'true');
    await expect(end.getBoundingClientRect().x).toBe(place.x);
    const scrolled = viewport.scrollLeft;
    await user.click(end);
    await expect(viewport.scrollLeft).toBe(scrolled);
    await user.unhover(end);
    await waitFor(() => expect(end).not.toHaveAttribute('data-shown'));
  },
};

/**
 * A row that starts out fitting gets its fade and buttons when items are
 * added, and loses them when the items go again.
 */
export const ContentChanges: Story = {
  render: function Render() {
    const [count, setCount] = React.useState(3);
    return (
      <div className="flex w-80 max-w-full flex-col gap-3">
        <Categories count={count} />
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setCount(categories.length)}>
            Add items
          </Button>
          <Button size="sm" variant="outline" onClick={() => setCount(3)}>
            Remove items
          </Button>
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const viewport = canvasElement.querySelector('[data-slot=scroll-row-viewport]');
    await expect(viewport).not.toHaveAttribute('data-overflow-end');
    await expect(canvasElement.querySelector('[data-slot=scroll-row-edge]')).toBeNull();
    await user.click(canvas.getByRole('button', { name: 'Add items' }));
    await waitFor(() => expect(viewport).toHaveAttribute('data-overflow-end'));
    await expect(canvasElement.querySelector('[data-slot=scroll-row-edge]')).not.toBeNull();
    await user.click(canvas.getByRole('button', { name: 'Remove items' }));
    await waitFor(() => expect(viewport).not.toHaveAttribute('data-overflow-end'));
    await expect(canvasElement.querySelector('[data-slot=scroll-row-edge]')).toBeNull();
  },
};

/** A row that fits has no fade and no buttons. */
export const Fits: Story = {
  render: () => (
    <div className="w-[1280px] max-w-full">
      <Categories count={4} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector('[data-slot=scroll-row-viewport]');
    await expect(viewport).not.toHaveAttribute('data-overflow-start');
    await expect(viewport).not.toHaveAttribute('data-overflow-end');
    await expect(canvasElement.querySelector('[data-slot=scroll-row-edge]')).toBeNull();
  },
};

/** The same row at 320px and at 1280px. */
export const Widths: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <div className="w-80 max-w-full">
        <Categories />
      </div>
      <div className="w-[1280px] max-w-full">
        <Categories />
      </div>
    </div>
  ),
};

/**
 * Tab through the items: a focused item scrolls into view and stops clear of
 * the fade at the edge.
 */
export const Keyboard: Story = {
  render: () => (
    <div className="w-80 max-w-full">
      <Categories />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const { viewport } = rowParts(canvasElement);
    const items = within(viewport).getAllByRole('button');
    const last = items.at(-1);
    if (!last) throw new Error('No items');
    last.focus();
    await waitFor(() => expect(viewport).not.toHaveAttribute('data-overflow-end'));
    const fade = 32;
    const viewportBox = viewport.getBoundingClientRect();
    const itemBox = last.getBoundingClientRect();
    await expect(viewportBox.right - itemBox.right).toBeGreaterThanOrEqual(0);
    items[0]?.focus();
    await waitFor(() => expect(viewport.scrollLeft).toBe(0));
    // An item in the middle stops at least the fade's length from the edge.
    const middle = items[6];
    if (!middle) throw new Error('No middle item');
    middle.focus();
    await waitFor(() => {
      const box = middle.getBoundingClientRect();
      const row = viewport.getBoundingClientRect();
      expect(row.right - box.right).toBeGreaterThanOrEqual(fade - 1);
    });
    // Scrolled to the end, an item hidden at the start stops clear of the
    // start fade too.
    last.focus();
    await waitFor(() => expect(viewport).not.toHaveAttribute('data-overflow-end'));
    const early = items[2];
    if (!early) throw new Error('No early item');
    early.focus();
    await waitFor(() => {
      const box = early.getBoundingClientRect();
      const row = viewport.getBoundingClientRect();
      expect(box.left - row.left).toBeGreaterThanOrEqual(fade - 1);
    });
  },
};

/**
 * On a narrow row a click steps less than 80% of the width, so the item
 * that was under the end fade lands clear of the start fade.
 */
export const NarrowRow: Story = {
  render: () => (
    <div className="w-52">
      <Categories />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const { viewport, end } = rowParts(canvasElement);
    const ended = new Promise((resolve) => {
      viewport.addEventListener('scrollend', resolve, { once: true });
      setTimeout(resolve, 2000);
    });
    await user.click(end);
    await ended;
    const width = viewport.clientWidth;
    const padding = Number.parseFloat(getComputedStyle(viewport).scrollPaddingInlineStart);
    await expect(viewport.scrollLeft).toBeLessThanOrEqual(width - 2 * padding + 1);
    await expect(viewport.scrollLeft).toBeGreaterThanOrEqual(width / 2 - 1);
  },
};

/**
 * A row inside a scrolling area shows its buttons only while the pointer is
 * over the row itself, not anywhere in the area around it.
 */
export const NestedInScrollArea: Story = {
  render: () => (
    <ScrollArea className="h-48 w-80 rounded-lg border">
      <div className="flex flex-col gap-4 p-4">
        <p className="text-muted-foreground text-sm">
          Hover this text: the row below shows no buttons. Hover the row: it does.
        </p>
        <Categories />
        <p className="text-muted-foreground text-sm">More content below the row.</p>
        <p className="text-muted-foreground text-sm">And more, so the area scrolls up and down.</p>
        <p className="text-muted-foreground text-sm">The last line.</p>
      </div>
    </ScrollArea>
  ),
  play: async ({ canvasElement }) => {
    // The outer area is a row too. Its button rule names the row it sits in,
    // so a hover on the area does not reach the buttons of the inner row.
    const rows = canvasElement.querySelectorAll('[data-scroll-row]');
    await expect(rows.length).toBe(2);
    const inner = rows[1];
    const edge = inner?.querySelector(':scope > [data-slot=scroll-row-edge]');
    await expect(edge).not.toBeNull();
    await expect(edge?.className).toContain('[[data-scroll-row]:hover>&]');
  },
};

/**
 * Right to left, the row starts at the right: the end fade and button are on
 * the left, and the chevrons point at their own edge.
 */
export const RightToLeft: Story = {
  render: () => (
    <DirectionProvider direction="rtl">
      <div dir="rtl" className="w-80 max-w-full">
        <Categories />
      </div>
    </DirectionProvider>
  ),
  play: async ({ canvasElement }) => {
    const { viewport, end } = rowParts(canvasElement);
    await expect(viewport).toHaveAttribute('data-rtl');
    await expect(viewport).toHaveAttribute('data-overflow-end');
    await expect(end.closest('[data-edge]')?.className).toContain('left-0');
    await user.click(end);
    await waitFor(() => expect(viewport.scrollLeft).toBeLessThan(0));
    await waitFor(() => expect(viewport).toHaveAttribute('data-overflow-start'));
    // At the end of the row, on the left, the end edge stops fading.
    viewport.scrollTo({ left: -viewport.scrollWidth, behavior: 'instant' });
    await waitFor(() => expect(viewport).not.toHaveAttribute('data-overflow-end'));
    await expect(viewport).toHaveAttribute('data-overflow-start');
  },
};
