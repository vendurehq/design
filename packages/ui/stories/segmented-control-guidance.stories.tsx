import type { Meta, StoryObj } from '@storybook/react';
import { LayoutGrid, List } from 'lucide-react';
import type { ReactNode } from 'react';
import { Label } from '../src/components/atoms/label.tsx';
import { Tabs, TabsList, TabsTrigger } from '../src/components/atoms/tabs.tsx';
import { ToggleGroup, ToggleGroupItem } from '../src/components/atoms/toggle-group.tsx';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '../src/components/molecules/segmented-control.tsx';

/**
 * Guidance, not props. A pick of one short option is a SegmentedControl. For
 * the component API, see the SegmentedControl stories.
 */
const meta = {
  title: 'Molecules/SegmentedControl/Guidance',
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

export const PickOne: Story = {
  name: '1 · Two to five short options, one always picked',
  render: () => (
    <Section
      title="A choice that changes the view or a value at once"
      intro="A time range, a list or grid view, a token lifetime. Each segment has a text label, or an icon and an aria-label. The value is the picked option itself, and pressing the picked segment again keeps it."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Example verdict="do" caption="SegmentedControl: a radio group, arrow keys move the pick.">
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl aria-label="Low stock threshold" defaultValue="10">
              <SegmentedControlItem value="5">≤ 5</SegmentedControlItem>
              <SegmentedControlItem value="10">≤ 10</SegmentedControlItem>
              <SegmentedControlItem value="20">≤ 20</SegmentedControlItem>
              <SegmentedControlItem value="50">≤ 50</SegmentedControlItem>
            </SegmentedControl>
            <SegmentedControl aria-label="Layout" defaultValue="list">
              <SegmentedControlItem value="list" iconOnly aria-label="List">
                <List />
              </SegmentedControlItem>
              <SegmentedControlItem value="grid" iconOnly aria-label="Grid">
                <LayoutGrid />
              </SegmentedControlItem>
            </SegmentedControl>
          </div>
        </Example>
        <Example
          verdict="dont"
          caption="A single-select ToggleGroup: a press on the picked item clears it, and each screen needs a guard."
        >
          <ToggleGroup variant="outline" spacing={0} defaultValue={['10']} aria-label="Threshold">
            <ToggleGroupItem value="5">≤ 5</ToggleGroupItem>
            <ToggleGroupItem value="10">≤ 10</ToggleGroupItem>
            <ToggleGroupItem value="20">≤ 20</ToggleGroupItem>
          </ToggleGroup>
        </Example>
      </div>
    </Section>
  ),
};

export const NameIt: Story = {
  name: '2 · Name the control',
  render: () => (
    <Section
      title="A label a screen reader announces"
      intro="Give the control an aria-label, or point aria-labelledby at a visible Label."
    >
      <Example verdict="do" caption="A visible Label, linked with aria-labelledby.">
        <div className="flex flex-col items-start gap-2">
          <Label id="guidance-lifetime">Token lifetime</Label>
          <SegmentedControl aria-labelledby="guidance-lifetime" defaultValue="30">
            <SegmentedControlItem value="7">7 days</SegmentedControlItem>
            <SegmentedControlItem value="30">30 days</SegmentedControlItem>
            <SegmentedControlItem value="90">90 days</SegmentedControlItem>
          </SegmentedControl>
        </div>
      </Example>
    </Section>
  ),
};

export const NotTabs: Story = {
  name: '3 · Panels are Tabs, pages are TabsNav',
  render: () => (
    <Section
      title="Not for switching panels or pages"
      intro="When each option shows its own panel of content, use Tabs. When each option is a page with its own URL, use TabsNav. More than five options, or long labels, belong in a Select or a RadioGroup."
    >
      <Example verdict="do" caption="Tabs: each tab owns a panel below it.">
        <Tabs defaultValue="new">
          <TabsList aria-label="Setup path">
            <TabsTrigger value="new">New project</TabsTrigger>
            <TabsTrigger value="existing">Existing project</TabsTrigger>
          </TabsList>
        </Tabs>
      </Example>
    </Section>
  ),
};
