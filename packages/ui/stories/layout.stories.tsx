import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from 'storybook/test';
import { Badge } from '../src/components/atoms/badge.tsx';
import { Button } from '../src/components/atoms/button.tsx';
import { Grid } from '../src/components/molecules/grid.tsx';
import { Inline } from '../src/components/molecules/inline.tsx';
import { Inset } from '../src/components/molecules/inset.tsx';
import { Spacer } from '../src/components/molecules/spacer.tsx';
import { Stack } from '../src/components/molecules/stack.tsx';
import { Surface } from '../src/components/molecules/surface.tsx';
import { Text } from '../src/components/molecules/text.tsx';

const meta = {
  title: 'Molecules/Layout',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const figures = [
  { label: 'Open orders', value: '128' },
  { label: 'Awaiting payment', value: '7' },
  { label: 'To ship today', value: '31' },
];

// All seven primitives: a Surface with its padding, a header row with a Spacer,
// a Grid of figures and a wrapping row of tags.
function Overview() {
  return (
    <Surface bordered>
      <Inset padding="group">
        <Stack gap="group">
          <Inline wrap>
            <Stack gap="tight">
              <Text as="h2" variant="heading">
                Fulfilment
              </Text>
              <Text as="p" variant="caption" subdued>
                All channels, today
              </Text>
            </Stack>
            <Spacer />
            <Button variant="outline">Export</Button>
          </Inline>
          <Grid columns={3}>
            {figures.map((figure) => (
              <Surface key={figure.label} level="raised" bordered>
                <Inset>
                  <Stack gap="tight">
                    <Text as="p" variant="caption" subdued>
                      {figure.label}
                    </Text>
                    <Text as="p" variant="heading">
                      {figure.value}
                    </Text>
                  </Stack>
                </Inset>
              </Surface>
            ))}
          </Grid>
          <Surface level="inset">
            <Inset padding="item">
              <Inline wrap>
                {['Europe', 'North America', 'Wholesale', 'Marketplace'].map((channel) => (
                  <Badge key={channel} variant="outline">
                    {channel}
                  </Badge>
                ))}
              </Inline>
            </Inset>
          </Surface>
        </Stack>
      </Inset>
    </Surface>
  );
}

// The figures of the first row of the Grid.
async function expectFiguresInARow(canvasElement: HTMLElement, count: number) {
  const canvas = within(canvasElement);
  const grid = canvasElement.querySelector('[data-slot="grid"]') as HTMLElement;
  const children = Array.from(grid.children) as HTMLElement[];
  const firstRow = children.filter((child) => child.offsetTop === children[0]?.offsetTop);
  await expect(canvas.getByRole('heading', { level: 2, name: 'Fulfilment' })).toBeVisible();
  await expect(firstRow).toHaveLength(count);
  await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth);
}

export const Composed: Story = {
  render: () => (
    <div className="w-272">
      <Overview />
    </div>
  ),
  play: async ({ canvasElement }) => expectFiguresInARow(canvasElement, 3),
};

export const ComposedNarrow: Story = {
  render: () => (
    <div className="w-80">
      <Overview />
    </div>
  ),
  play: async ({ canvasElement }) => expectFiguresInARow(canvasElement, 1),
};
