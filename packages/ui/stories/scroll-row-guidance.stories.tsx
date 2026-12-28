import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { Button } from '../src/components/atoms/button.tsx';
import { ScrollRow, ScrollRowViewport } from '../src/components/molecules/scroll-row.tsx';

/**
 * Guidance, not props. ScrollRow is the one way a row scrolls sideways: an
 * edge fade where content is hidden, scroll buttons for a mouse, and no
 * scrollbar. TabsNav, TabsList, ScrollArea, CodeBlock and SecretValue use it.
 */
const meta = { title: 'Molecules/ScrollRow/Guidance' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const filters = ['All', 'Draft', 'Active', 'Archived', 'Out of stock', 'Low stock', 'Discounted', 'New'];

export const OneRow: Story = {
  name: '1 · A row that scrolls sideways is a ScrollRow',
  render: () => (
    <div className="max-w-3xl space-y-10">
      <Section title="The row says that there is more">
        <div className="w-80 max-w-full">
          <ScrollRow>
            <ScrollRowViewport className="flex items-center gap-2 p-1">
              {filters.map((filter) => (
                <Button key={filter} variant="outline" size="sm">
                  {filter}
                </Button>
              ))}
            </ScrollRowViewport>
          </ScrollRow>
        </div>
      </Section>
      <Section title="Use the part that has it built in">
        <div className="grid gap-3 sm:grid-cols-2">
          <p className="rounded-lg border p-4 text-sm">
            <strong>Do:</strong> use TabsNav or TabsList for tabs, CodeBlock for code and ScrollArea for
            a region that scrolls both ways. Reach for ScrollRow for any other one-line row.
          </p>
          <p className="rounded-lg border p-4 text-sm">
            <strong>Don&apos;t:</strong> hide the scrollbar of a row of your own that scrolls sideways. Without the fade and the
            buttons, a mouse user cannot tell that the row scrolls, or reach what is past the edge.
          </p>
        </div>
      </Section>
    </div>
  ),
};
