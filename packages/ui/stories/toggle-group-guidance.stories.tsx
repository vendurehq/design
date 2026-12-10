import type { Meta, StoryObj } from '@storybook/react';
import { WrapText } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '../src/components/atoms/button.tsx';
import { Toggle } from '../src/components/atoms/toggle.tsx';
import { ToggleGroup, ToggleGroupItem } from '../src/components/atoms/toggle-group.tsx';
import {
  SegmentedControl as SegmentedControlPart,
  SegmentedControlItem,
} from '../src/components/molecules/segmented-control.tsx';

/**
 * Guidance, not props. Toggles that combine are a ToggleGroup; one pressed
 * button is a Toggle. A pick of one option is a SegmentedControl. For the component API, see the ToggleGroup stories.
 */
const meta = {
  title: 'Atoms/Forms/ToggleGroup/Guidance',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

// ── shared primitives (duplicated per guidance file, by convention) ───────────

function Section({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-10">
      <h2 className="mb-1 text-lg font-semibold tracking-tight">{title}</h2>
      {intro ? <p className="text-muted-foreground mb-4 max-w-2xl text-sm">{intro}</p> : null}
      {children}
    </section>
  );
}

function Example({
  verdict,
  caption,
  children,
}: {
  verdict: 'do' | 'dont';
  caption: string;
  children: ReactNode;
}) {
  const isDo = verdict === 'do';
  return (
    <div className="rounded-lg border p-4">
      <p
        className={`mb-3 text-xs font-semibold uppercase tracking-wide ${
          isDo ? 'text-success-subtle-foreground' : 'text-destructive-subtle-foreground'
        }`}
      >
        {isDo ? 'Do' : "Don't"}
      </p>
      <div>{children}</div>
      <p className="text-muted-foreground mt-3 text-sm">{caption}</p>
    </div>
  );
}

// ── stories ──────────────────────────────────────────────────────────────────

export const SegmentedControl: Story = {
  name: '1 · Pick one is a SegmentedControl, combine is a ToggleGroup',
  render: () => (
    <Section
      title="Toggles that combine"
      intro="A ToggleGroup is for options that are on or off on their own, such as filters by status: pass multiple. When exactly one option is picked, such as a time range or a list or grid view, use a SegmentedControl: a radio group that keeps its pick."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Example verdict="do" caption="ToggleGroup multiple: each status filter is on or off.">
          <ToggleGroup variant="outline" spacing={0} multiple defaultValue={['open', 'failed']} aria-label="Status">
            <ToggleGroupItem value="open">Open</ToggleGroupItem>
            <ToggleGroupItem value="failed">Failed</ToggleGroupItem>
            <ToggleGroupItem value="done">Done</ToggleGroupItem>
          </ToggleGroup>
        </Example>
        <Example verdict="do" caption="SegmentedControl: one range is always picked.">
          <SegmentedControlPart aria-label="Time range" defaultValue="7d">
            <SegmentedControlItem value="24h">24h</SegmentedControlItem>
            <SegmentedControlItem value="7d">7 days</SegmentedControlItem>
            <SegmentedControlItem value="30d">30 days</SegmentedControlItem>
          </SegmentedControlPart>
        </Example>
        <Example verdict="dont" caption="Buttons that swap variants: no pressed state for assistive tech, no group.">
          <div className="flex gap-1">
            <Button size="sm" variant="outline">
              24h
            </Button>
            <Button size="sm">7 days</Button>
            <Button size="sm" variant="outline">
              30 days
            </Button>
          </div>
        </Example>
      </div>
    </Section>
  ),
};

export const OneToggle: Story = {
  name: '2 · One option on its own is a Toggle',
  render: () => (
    <Section
      title="A single on/off button in a toolbar"
      intro="A Toggle carries aria-pressed. A setting saved with a form is a Switch or a Checkbox instead."
    >
      <Example verdict="do" caption="Toggle: wrap lines in a log viewer.">
        <Toggle variant="outline" aria-label="Wrap lines">
          <WrapText />
        </Toggle>
      </Example>
    </Section>
  ),
};
