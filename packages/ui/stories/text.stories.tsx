import type { Meta, StoryObj } from '@storybook/react';
import { Stack } from '../src/components/molecules/stack.tsx';
import { Text } from '../src/components/molecules/text.tsx';

const meta = {
  title: 'Molecules/Text',
  component: Text,
  tags: ['autodocs'],
  args: { as: 'p' },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

// `variant` sets the look and `as` sets the element.
export const Variants: Story = {
  render: () => (
    <Stack gap="control">
      <Text as="h2" variant="heading">
        Shipping
      </Text>
      <Text as="p">Orders leave the warehouse on working days.</Text>
      <Text as="p" variant="caption">
        Updated today.
      </Text>
      <Text as="p" subdued>
        No carrier is connected yet.
      </Text>
      <Text as="p" variant="caption" subdued>
        Times are in your shop's time zone.
      </Text>
    </Stack>
  ),
};
