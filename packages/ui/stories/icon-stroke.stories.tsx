import type { Meta, StoryObj } from '@storybook/react';
import { PackageIcon, SearchIcon } from 'lucide-react';
import { expect } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';

const meta = {
  title: 'Foundations/Icon stroke',
  tags: ['!autodocs'],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const samples = [
  { label: 'An icon with no weight', expected: '1.75px', icon: <PackageIcon className="size-4" /> },
  {
    label: 'An icon in a Button',
    expected: '1.75px',
    icon: (
      <Button variant="outline">
        <SearchIcon />
        Search
      </Button>
    ),
  },
  { label: 'stroke-2 class', expected: '2px', icon: <PackageIcon className="size-4 stroke-2" /> },
  { label: 'stroke-[1.5] class', expected: '1.5px', icon: <PackageIcon className="size-4 stroke-[1.5]" /> },
  { label: 'strokeWidth={2.5}', expected: '2.5px', icon: <PackageIcon className="size-4" strokeWidth={2.5} /> },
  { label: 'strokeWidth={1.5}', expected: '1.5px', icon: <PackageIcon className="size-4" strokeWidth={1.5} /> },
  { label: 'absoluteStrokeWidth at 16px', expected: '3px', icon: <PackageIcon size={16} absoluteStrokeWidth /> },
  {
    label: 'An SVG that is not a Lucide icon',
    expected: '2px',
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
      </svg>
    ),
  },
];

/**
 * A Lucide icon draws at stroke 1.75. A `stroke-*` class, or a `strokeWidth`
 * other than 2, keeps its own weight.
 */
export const DefaultAndOverrides: Story = {
  render: () => (
    <ul className="flex flex-col gap-3 text-sm">
      {samples.map(({ label, expected, icon }) => (
        <li key={label} data-expected={expected} className="flex items-center gap-3">
          <span className="flex w-28 items-center">{icon}</span>
          <span>{label}</span>
          <span className="text-muted-foreground">{expected}</span>
        </li>
      ))}
    </ul>
  ),
  play: async ({ canvasElement }) => {
    const rows = canvasElement.querySelectorAll<HTMLElement>('[data-expected]');
    await expect(rows).toHaveLength(samples.length);
    for (const row of rows) {
      const svg = row.querySelector('svg') as SVGElement;
      await expect(getComputedStyle(svg).strokeWidth).toBe(row.dataset.expected);
    }
  },
};
