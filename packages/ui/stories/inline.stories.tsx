import type { Meta, StoryObj } from '@storybook/react';
import { Badge } from '../src/components/atoms/badge.tsx';
import { Button } from '../src/components/atoms/button.tsx';
import { Inline } from '../src/components/molecules/inline.tsx';

const meta = {
  title: 'Molecules/Inline',
  component: Inline,
  tags: ['autodocs'],
} satisfies Meta<typeof Inline>;

export default meta;
type Story = StoryObj<typeof meta>;

// The defaults: the control gap (8px), centered.
export const Default: Story = {
  render: (args) => (
    <Inline {...args}>
      <Button variant="outline">Export</Button>
      <Button>Create product</Button>
    </Inline>
  ),
};

// `wrap` moves what does not fit to the next line, with the same gap between
// the lines.
export const Wrap: Story = {
  args: { wrap: true },
  render: (args) => (
    <div className="w-64">
      <Inline {...args}>
        {['Apparel', 'Accessories', 'Footwear', 'Outdoor', 'New arrivals', 'Sale'].map((name) => (
          <Badge key={name} variant="outline">
            {name}
          </Badge>
        ))}
      </Inline>
    </div>
  ),
};
