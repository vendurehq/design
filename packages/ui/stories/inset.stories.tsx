import type { Meta, StoryObj } from '@storybook/react';
import { Inset } from '../src/components/molecules/inset.tsx';
import { Stack } from '../src/components/molecules/stack.tsx';
import { Surface } from '../src/components/molecules/surface.tsx';
import { Text } from '../src/components/molecules/text.tsx';

const meta = {
  title: 'Molecules/Inset',
  component: Inset,
  tags: ['autodocs'],
} satisfies Meta<typeof Inset>;

export default meta;
type Story = StoryObj<typeof meta>;

// Every step of the scale around the same text.
export const Scale: Story = {
  render: () => (
    <div className="max-w-sm">
      <Stack gap="control">
        {(['none', 'tight', 'control', 'item', 'field', 'group', 'section'] as const).map(
          (padding) => (
            <Surface key={padding} bordered>
              <Inset padding={padding}>
                <Text as="p">{padding}</Text>
              </Inset>
            </Surface>
          ),
        )}
      </Stack>
    </div>
  ),
};
