import type { Meta, StoryObj } from '@storybook/react';
import { expect } from 'storybook/test';
import { Grid } from '../src/components/molecules/grid.tsx';
import { Inset } from '../src/components/molecules/inset.tsx';
import { Surface } from '../src/components/molecules/surface.tsx';
import { Text } from '../src/components/molecules/text.tsx';

const meta = {
  title: 'Molecules/Grid',
  component: Grid,
  tags: ['autodocs'],
} satisfies Meta<typeof Grid>;

export default meta;
type Story = StoryObj<typeof meta>;

const cells = [
  'Orders',
  'Customers',
  // One word that is wider than a narrow column.
  'https://shop.example.com/collections/outdoor-furniture-and-garden-accessories-2026',
  'Products',
];

const items = cells.map((cell) => (
  <Surface key={cell} bordered>
    <Inset>
      <Text as="p">{cell}</Text>
    </Inset>
  </Surface>
));

// The columns of the first row, and no child or word outside the grid.
async function expectColumns(canvasElement: HTMLElement, columns: number) {
  const grid = canvasElement.querySelector('[data-slot="grid"]') as HTMLElement;
  const children = Array.from(grid.children) as HTMLElement[];
  const firstRow = children.filter((child) => child.offsetTop === children[0]?.offsetTop);
  await expect(firstRow).toHaveLength(columns);
  await expect(grid.scrollWidth).toBeLessThanOrEqual(grid.clientWidth);
  for (const child of children) {
    await expect(child.scrollWidth).toBeLessThanOrEqual(child.clientWidth);
  }
}

// Three columns in a wide grid.
export const Wide: Story = {
  render: () => (
    <div className="w-272">
      <Grid columns={3}>{items}</Grid>
    </div>
  ),
  play: async ({ canvasElement }) => expectColumns(canvasElement, 3),
};

// The same grid in a narrow container on a wide window: one column.
export const Narrow: Story = {
  render: () => (
    <div className="w-80">
      <Grid columns={3}>{items}</Grid>
    </div>
  ),
  play: async ({ canvasElement }) => expectColumns(canvasElement, 1),
};

export const FourColumns: Story = {
  render: () => (
    <div className="w-272">
      <Grid columns={4} gap="item">
        {items}
      </Grid>
    </div>
  ),
  play: async ({ canvasElement }) => expectColumns(canvasElement, 4),
};
