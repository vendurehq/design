import type { Meta, StoryObj } from '@storybook/react';
import { CalendarDays, LayoutGrid, List, Rows3 } from 'lucide-react';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';
import { Label } from '../src/components/atoms/label.tsx';
import { ToggleGroup, ToggleGroupItem } from '../src/components/atoms/toggle-group.tsx';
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
          'A short row of options in one outlined group, one always picked. It draws the joined outline ToggleGroup: segments flush with the edge, a divider between them, the accent fill on the picked segment. The fill moves to the new pick. A radio group: one tab stop, arrow keys move the pick. The moving selection follows the Stealth UI segmented control (MIT).',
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

/** 28, 34 and 40px: level with a small, default and large Button. */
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
 * The fill glides to a pointer pick and moves at once on an arrow-key pick.
 * It passes under the dividers and keeps the group's corners at the ends.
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
    if (!thumb) throw new Error('thumb missing');
    const customer = within(control).getByRole('radio', { name: 'Customer group' });
    await userEvent.click(customer);
    await expect(customer).toBeChecked();
    // Pressing the picked segment again keeps it picked.
    await userEvent.click(customer);
    await expect(customer).toBeChecked();
    // The thumb settles under the picked segment, at its width.
    await waitFor(() =>
      expect(Math.round(thumb.getBoundingClientRect().left)).toBe(
        Math.round(customer.getBoundingClientRect().left),
      ),
    );
    await expect(Math.round(thumb.getBoundingClientRect().width)).toBe(
      Math.round(customer.getBoundingClientRect().width),
    );
    // Arrow keys move the pick and the thumb.
    await userEvent.keyboard('{ArrowRight}');
    const grid = within(control).getByRole('radio', { name: 'Grid' });
    await expect(grid).toBeChecked();
    await waitFor(() =>
      expect(Math.round(thumb.getBoundingClientRect().left)).toBe(
        Math.round(grid.getBoundingClientRect().left),
      ),
    );
    // A key press during a glide stops it: the fill keeps the new segment's width.
    await expect(Math.round(thumb.getBoundingClientRect().width)).toBe(
      Math.round(grid.getBoundingClientRect().width),
    );
  },
};

const SIZES = ['sm', 'default', 'lg'] as const;

/**
 * The outline ToggleGroup above, the SegmentedControl below it, with the same
 * options at each size: text, icons alone, and labels of mixed widths. The
 * two draw the same group: edge, corners, height, dividers and picked fill.
 */
export const ComparedWithToggleGroup: Story = {
  name: 'Compared with ToggleGroup',
  render: () => (
    <div className="flex flex-col gap-6">
      {SIZES.map((size) => (
        <div key={size} className="grid grid-cols-3 items-start gap-x-8 gap-y-2">
          <ToggleGroup variant="outline" size={size} defaultValue={['and']} aria-label={`Operator, ${size}, ToggleGroup`}>
            <ToggleGroupItem value="and">AND</ToggleGroupItem>
            <ToggleGroupItem value="or">OR</ToggleGroupItem>
          </ToggleGroup>
          <ToggleGroup variant="outline" size={size} defaultValue={['grid']} aria-label={`View, ${size}, ToggleGroup`}>
            <ToggleGroupItem value="grid" aria-label="Grid">
              <LayoutGrid />
            </ToggleGroupItem>
            <ToggleGroupItem value="list" aria-label="List">
              <List />
            </ToggleGroupItem>
          </ToggleGroup>
          <ToggleGroup variant="outline" size={size} defaultValue={['total']} aria-label={`Metric, ${size}, ToggleGroup`}>
            <ToggleGroupItem value="count">Order count</ToggleGroupItem>
            <ToggleGroupItem value="total">Total</ToggleGroupItem>
            <ToggleGroupItem value="average">Average order value</ToggleGroupItem>
          </ToggleGroup>
          <SegmentedControl size={size} defaultValue="and" aria-label={`Operator, ${size}`}>
            <SegmentedControlItem value="and">AND</SegmentedControlItem>
            <SegmentedControlItem value="or">OR</SegmentedControlItem>
          </SegmentedControl>
          <SegmentedControl size={size} defaultValue="grid" aria-label={`View, ${size}`}>
            <SegmentedControlItem value="grid" iconOnly aria-label="Grid">
              <LayoutGrid />
            </SegmentedControlItem>
            <SegmentedControlItem value="list" iconOnly aria-label="List">
              <List />
            </SegmentedControlItem>
          </SegmentedControl>
          <SegmentedControl size={size} defaultValue="total" aria-label={`Metric, ${size}`}>
            <SegmentedControlItem value="count">Order count</SegmentedControlItem>
            <SegmentedControlItem value="total">Total</SegmentedControlItem>
            <SegmentedControlItem value="average">Average order value</SegmentedControlItem>
          </SegmentedControl>
        </div>
      ))}
    </div>
  ),
};
