import type { Meta, StoryObj } from '@storybook/react';
import { CalendarDays, Kanban, LayoutGrid, List, Rows3 } from 'lucide-react';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';
import { Label } from '../src/components/atoms/label.tsx';
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '../src/components/atoms/card.tsx';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '../src/components/molecules/segmented-control.tsx';

const meta = {
  title: 'Molecules/SegmentedControl',
  component: SegmentedControl,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A short row of options on a track, one always picked. The track is drawn like an outline Button; the picked segment is a plain accent fill, flush with the inside of the edge. The picked fill moves to the new pick. A radio group: one tab stop, arrow keys move the pick. `fullWidth` shares the container width equally. Modelled on the Stealth UI segmented control (MIT).',
      },
    },
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

const THRESHOLDS = ['5', '10', '20', '50'];

export const Default: Story = {
  render: () => (
    <SegmentedControl aria-label="Low stock threshold" defaultValue="10">
      {THRESHOLDS.map((value) => (
        <SegmentedControlItem key={value} value={value}>
          ≤ {value}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  ),
};

/**
 * 28, 34 and 40px: level with a small, default and large Button. The track
 * takes the outline Button's edge, fill, shadow and radius.
 */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {(['sm', 'default', 'lg'] as const).map((size) => (
        <div key={size} className="flex items-center gap-2">
          <SegmentedControl aria-label={`Range, ${size}`} size={size} defaultValue="7d">
            <SegmentedControlItem value="24h">24h</SegmentedControlItem>
            <SegmentedControlItem value="7d">7 days</SegmentedControlItem>
            <SegmentedControlItem value="30d">30 days</SegmentedControlItem>
          </SegmentedControl>
          <Button variant="outline" size={size}>
            Export
          </Button>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buttons = canvas.getAllByRole('button', { name: 'Export' });
    const tracks = canvas.getAllByRole('radiogroup');
    const look = (element: Element) => {
      const style = getComputedStyle(element);
      return [
        style.height,
        style.borderTopWidth,
        style.borderTopColor,
        style.borderTopLeftRadius,
        style.backgroundColor,
        style.boxShadow,
      ];
    };
    for (const [index, track] of tracks.entries()) {
      const button = buttons[index];
      if (!button) throw new Error('missing button');
      await expect(look(track)).toEqual(look(button));
    }
  },
};

/** An icon before the label, or an icon alone with `iconOnly` and an `aria-label`. */
export const WithIcons: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <SegmentedControl aria-label="View" defaultValue="grid">
        <SegmentedControlItem value="grid">
          <LayoutGrid />
          Grid
        </SegmentedControlItem>
        <SegmentedControlItem value="list">
          <List />
          List
        </SegmentedControlItem>
        <SegmentedControlItem value="calendar">
          <CalendarDays />
          Calendar
        </SegmentedControlItem>
      </SegmentedControl>
      {(['sm', 'default', 'lg'] as const).map((size) => (
        <SegmentedControl key={size} aria-label={`View, ${size}`} size={size} defaultValue="grid">
          <SegmentedControlItem value="grid" iconOnly aria-label="Grid">
            <LayoutGrid />
          </SegmentedControlItem>
          <SegmentedControlItem value="list" iconOnly aria-label="List">
            <List />
          </SegmentedControlItem>
          <SegmentedControlItem value="rows" iconOnly aria-label="Rows">
            <Rows3 />
          </SegmentedControlItem>
        </SegmentedControl>
      ))}
    </div>
  ),
};

/**
 * A label can be an element, such as a translated string. It is laid out
 * like a plain string.
 */
export const ElementLabels: Story = {
  render: () => {
    const Trans = ({ children }: { children: string }) => <span>{children}</span>;
    return (
      <div className="flex flex-col items-start gap-4">
        <SegmentedControl aria-label="Combine filters, string labels" defaultValue="and">
          <SegmentedControlItem value="and">AND</SegmentedControlItem>
          <SegmentedControlItem value="or">OR</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl aria-label="Combine filters, element labels" defaultValue="and">
          <SegmentedControlItem value="and">
            <Trans>AND</Trans>
          </SegmentedControlItem>
          <SegmentedControlItem value="or">
            <Trans>OR</Trans>
          </SegmentedControlItem>
        </SegmentedControl>
      </div>
    );
  },
};

/** The whole control, or one segment. */
export const Disabled: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <SegmentedControl aria-label="Variables, disabled" defaultValue="all" disabled>
        <SegmentedControlItem value="all">All</SegmentedControlItem>
        <SegmentedControlItem value="secrets">Secrets</SegmentedControlItem>
        <SegmentedControlItem value="plain">Plain</SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl aria-label="Token lifetime" defaultValue="30">
        <SegmentedControlItem value="7">7 days</SegmentedControlItem>
        <SegmentedControlItem value="30">30 days</SegmentedControlItem>
        <SegmentedControlItem value="90" disabled>
          90 days
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  ),
};

/** Controlled, with a visible label. */
export const Controlled: Story = {
  render: function Render() {
    const [value, setValue] = useState('30');
    return (
      <div className="flex flex-col items-start gap-2">
        <Label id="lifetime-label">Token lifetime</Label>
        <SegmentedControl
          aria-labelledby="lifetime-label"
          value={value}
          onValueChange={(next) => setValue(next as string)}
        >
          <SegmentedControlItem value="7">7 days</SegmentedControlItem>
          <SegmentedControlItem value="30">30 days</SegmentedControlItem>
          <SegmentedControlItem value="90">90 days</SegmentedControlItem>
        </SegmentedControl>
        <p className="text-muted-foreground text-sm">Expires in {value} days.</p>
      </div>
    );
  },
};

/**
 * The picked fill glides to a pointer pick and moves at once on an arrow-key
 * pick. It keeps its rounded corners between segments of different widths.
 */
export const MovingSelection: Story = {
  name: 'Moving selection',
  render: () => (
    <SegmentedControl aria-label="Grouping" defaultValue="none" data-testid="control">
      <SegmentedControlItem value="none">None</SegmentedControlItem>
      <SegmentedControlItem value="day">Day</SegmentedControlItem>
      <SegmentedControlItem value="customer">Customer group</SegmentedControlItem>
      <SegmentedControlItem value="grid" iconOnly aria-label="Grid">
        <LayoutGrid />
      </SegmentedControlItem>
    </SegmentedControl>
  ),
  play: async ({ canvasElement }) => {
    const control = within(canvasElement).getByTestId('control');
    const thumb = control.querySelector<HTMLElement>('[data-slot=segmented-control-thumb]');
    const layer = thumb?.parentElement;
    if (!thumb || !layer) throw new Error('thumb missing');
    // The visible part of the fill: its layer clips it at the edge.
    const fill = () => {
      const { left, right } = thumb.getBoundingClientRect();
      return { left, width: Math.min(right, layer.getBoundingClientRect().right) - left };
    };
    const customer = within(control).getByRole('radio', { name: 'Customer group' });
    await userEvent.click(customer);
    await expect(customer).toBeChecked();
    // Pressing the picked segment again keeps it picked.
    await userEvent.click(customer);
    await expect(customer).toBeChecked();
    // The thumb settles under the picked segment, at its width.
    await waitFor(() =>
      expect(Math.round(fill().left)).toBe(
        Math.round(customer.getBoundingClientRect().left),
      ),
    );
    await expect(Math.round(fill().width)).toBe(
      Math.round(customer.getBoundingClientRect().width),
    );
    // Arrow keys move the pick and the thumb.
    await userEvent.keyboard('{ArrowRight}');
    const grid = within(control).getByRole('radio', { name: 'Grid' });
    await expect(grid).toBeChecked();
    await waitFor(() =>
      expect(Math.round(fill().left)).toBe(
        Math.round(grid.getBoundingClientRect().left),
      ),
    );
    await expect(Math.round(fill().width)).toBe(
      Math.round(grid.getBoundingClientRect().width),
    );

    // At the far end the fill runs past its layer, which clips it: no hairline
    // before the edge.
    await expect(
      thumb.getBoundingClientRect().right - layer.getBoundingClientRect().right,
    ).toBeGreaterThan(0.5);

    // A key press or a resize during a glide stops it: the next painted frame
    // has the fill under the picked segment, and it stays there.
    const none = within(control).getByRole('radio', { name: 'None' });
    const painted = () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => setTimeout(resolve));
      });
    const offset = (item: HTMLElement) => {
      const { left, width } = fill();
      const segment = item.getBoundingClientRect();
      return Math.max(Math.abs(left - segment.left), Math.abs(width - segment.width));
    };
    const glideTo = async (item: HTMLElement) => {
      await userEvent.click(item);
      await waitFor(() => expect(offset(item)).toBeGreaterThan(1));
      for (let frame = 0; frame < 4; frame += 1) await painted();
    };
    await glideTo(none);
    await userEvent.keyboard('{ArrowRight}');
    const day = within(control).getByRole('radio', { name: 'Day' });
    await expect(day).toBeChecked();
    for (let frame = 0; frame < 30; frame += 1) {
      await painted();
      await expect(offset(day)).toBeLessThan(0.5);
    }
    await glideTo(customer);
    none.style.width = '7.5rem';
    for (let frame = 0; frame < 30; frame += 1) {
      await painted();
      await expect(offset(customer)).toBeLessThan(0.5);
    }
    none.style.width = '';
  },
};

/**
 * Three controls on a card: icon and label, labels alone, and a full-width
 * time range whose segments share the width equally. The track is drawn like
 * an outline Button, the picked segment is an accent fill flush with the
 * inside of its edge.
 */
export const OnACard: Story = {
  name: 'On a card',
  render: function Render() {
    const [range, setRange] = useState('30');
    const days: Record<string, string> = { '7': '7 days', '30': '30 days', '90': '90 days', '365': '12 months' };
    return (
      <Card className="w-[34rem] max-w-full">
        <CardHeader>
          <CardTitle>Checkout issues</CardTitle>
          <CardAction>
            <SegmentedControl aria-label="Layout" defaultValue="board">
              <SegmentedControlItem value="list">
                <List />
                List
              </SegmentedControlItem>
              <SegmentedControlItem value="board">
                <Kanban />
                Board
              </SegmentedControlItem>
              <SegmentedControlItem value="timeline">
                <CalendarDays />
                Timeline
              </SegmentedControlItem>
            </SegmentedControl>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex items-center justify-between gap-4">
            <Label id="group-by">Group by</Label>
            <SegmentedControl aria-labelledby="group-by" defaultValue="status">
              <SegmentedControlItem value="status">Status</SegmentedControlItem>
              <SegmentedControlItem value="assignee">Assignee</SegmentedControlItem>
              <SegmentedControlItem value="cycle">Cycle</SegmentedControlItem>
            </SegmentedControl>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-4">
              <Label id="closed-in">Closed in the last</Label>
              <span className="text-muted-foreground text-sm">{days[range]}</span>
            </div>
            <SegmentedControl
              aria-labelledby="closed-in"
              fullWidth
              value={range}
              onValueChange={(next) => setRange(String(next))}
            >
              <SegmentedControlItem value="7">7d</SegmentedControlItem>
              <SegmentedControlItem value="30">30d</SegmentedControlItem>
              <SegmentedControlItem value="90">90d</SegmentedControlItem>
              <SegmentedControlItem value="365">12m</SegmentedControlItem>
            </SegmentedControl>
          </div>
        </CardContent>
      </Card>
    );
  },
  play: async ({ canvasElement }) => {
    // The full-width control shares the width equally.
    const control = within(canvasElement).getByRole('radiogroup', { name: 'Closed in the last' });
    const widths = within(control)
      .getAllByRole('radio')
      .map((radio) => Math.round(radio.getBoundingClientRect().width));
    await expect(new Set(widths).size).toBe(1);
  },
};

/**
 * The same controls on the page background, picked first (grid), in the
 * middle (board) and last (cycle).
 */
export const OnTheBackground: Story = {
  name: 'On the background',
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {(['sm', 'default', 'lg'] as const).map((size) => (
        <div key={size} className="flex flex-wrap items-center gap-4">
          <SegmentedControl aria-label={`Layout, ${size}`} size={size} defaultValue="board">
            <SegmentedControlItem value="list">
              <List />
              List
            </SegmentedControlItem>
            <SegmentedControlItem value="board">
              <Kanban />
              Board
            </SegmentedControlItem>
            <SegmentedControlItem value="timeline">
              <CalendarDays />
              Timeline
            </SegmentedControlItem>
          </SegmentedControl>
          <SegmentedControl aria-label={`View, ${size}`} size={size} defaultValue="grid">
            <SegmentedControlItem value="grid" iconOnly aria-label="Grid">
              <LayoutGrid />
            </SegmentedControlItem>
            <SegmentedControlItem value="list" iconOnly aria-label="List">
              <List />
            </SegmentedControlItem>
          </SegmentedControl>
          <SegmentedControl aria-label={`Group by, ${size}`} size={size} defaultValue="cycle">
            <SegmentedControlItem value="status">Status</SegmentedControlItem>
            <SegmentedControlItem value="assignee">Assignee</SegmentedControlItem>
            <SegmentedControlItem value="cycle">Cycle</SegmentedControlItem>
          </SegmentedControl>
        </div>
      ))}
    </div>
  ),
};
