import type { Meta, StoryObj } from '@storybook/react';
import { Grid } from '../src/components/molecules/grid.tsx';
import { Inset } from '../src/components/molecules/inset.tsx';
import { Surface } from '../src/components/molecules/surface.tsx';
import { Text } from '../src/components/molecules/text.tsx';

const meta = {
  title: 'Molecules/Surface',
  component: Surface,
  tags: ['autodocs'],
} satisfies Meta<typeof Surface>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Levels: Story = {
  render: () => (
    <Grid columns={3}>
      {(['inset', 'surface', 'raised'] as const).flatMap((level) =>
        [false, true].map((bordered) => (
          <Surface key={`${level}-${bordered}`} level={level} bordered={bordered}>
            <Inset>
              <Text as="p">{bordered ? `${level}, bordered` : level}</Text>
              <Text as="p" variant="caption" subdued>
                Secondary text on this level.
              </Text>
            </Inset>
          </Surface>
        )),
      )}
    </Grid>
  ),
};
