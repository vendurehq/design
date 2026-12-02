// Mockups for OSS-1664. Delete this folder before design#491 is merged.
import type { Meta, StoryObj } from '@storybook/react';
import { MockupBlock } from './copy-options-mockup.tsx';

const meta = { title: 'Mockups/CodeBlock copy options' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const MOCKUPS = [
  { variant: 'A', name: 'Check beside the name', note: 'A check appears beside the chosen name, then fades. The names do not move.' },
  { variant: 'B', name: 'Name changes to Copied', note: 'The chosen name changes to "Copied" and back. The strip eases to the new width.' },
  { variant: 'C', name: 'Fill slides to choice', note: 'The fill slides to the chosen name and shows a check when it arrives.' },
  { variant: 'D', name: 'One icon follows pointer', note: 'One copy icon goes to the name under the pointer and changes to a check there.' },
] as const;

const mockup = (index: 0 | 1 | 2 | 3): Story => {
  const { variant, name, note } = MOCKUPS[index];
  return {
    name: `${variant} · ${name}`,
    render: () => (
      <div className="text-foreground flex max-w-2xl flex-col gap-4">
        <p className="text-muted-foreground text-sm">{note}</p>
        <MockupBlock variant={variant} command="npm install @vendure/core" />
        <MockupBlock variant={variant} command="npx @vendure/create my-shop" />
      </div>
    ),
  };
};

/** The four mockups, at rest and held open. All of them work. */
export const Overview: Story = {
  render: () => (
    <div className="text-foreground flex max-w-5xl flex-col gap-6">
      {MOCKUPS.map(({ variant, name, note }) => (
        <section key={variant} className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">
            {variant} · {name}
          </h2>
          <p className="text-muted-foreground text-sm">{note}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <MockupBlock variant={variant} command="npm install @vendure/core" />
            <MockupBlock variant={variant} command="npm install @vendure/core" pinned />
          </div>
        </section>
      ))}
    </div>
  ),
};

export const MockupA = mockup(0);
export const MockupB = mockup(1);
export const MockupC = mockup(2);
export const MockupD = mockup(3);
