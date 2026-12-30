import type { Meta, StoryObj } from '@storybook/react';
import { expect } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';
import { Inline } from '../src/components/molecules/inline.tsx';
import { Spacer } from '../src/components/molecules/spacer.tsx';

const meta = {
  title: 'Molecules/Spacer',
  component: Spacer,
  tags: ['autodocs'],
} satisfies Meta<typeof Spacer>;

export default meta;
type Story = StoryObj<typeof meta>;

// What follows the Spacer sits at the end of the row.
export const Default: Story = {
  render: () => (
    <Inline>
      <Button variant="ghost">Back</Button>
      <Spacer />
      <Button variant="outline">Save draft</Button>
      <Button>Publish</Button>
    </Inline>
  ),
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector('[data-slot="inline"]') as HTMLElement;
    const last = row.lastElementChild as HTMLElement;
    await expect(last.getBoundingClientRect().right).toBe(row.getBoundingClientRect().right);
  },
};
