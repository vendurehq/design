import type { Meta, StoryObj } from '@storybook/react';
import { OverviewPage } from './dashboard-overview.tsx';
import { emptyMetrics, findings, metrics, recentOrders } from './fixtures.ts';

/**
 * The dashboard/overview recipe of the `vendure-ui` skill. The skill reference
 * is generated from the same file, `dashboard-overview.tsx`.
 */
const meta = {
  title: 'Guidance/Screen Recipes/Dashboard Overview',
  component: OverviewPage,
  args: {
    metrics: { status: 'ready', data: metrics },
    orders: { status: 'ready', data: recentOrders },
    findings: { status: 'ready', data: findings },
  },
} satisfies Meta<typeof OverviewPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = {
  args: {
    metrics: { status: 'loading' },
    orders: { status: 'loading' },
    findings: { status: 'loading' },
  },
};

/** One region fails. The others keep their data. */
export const PartialError: Story = {
  args: { orders: { status: 'failed', onRetry: () => {} } },
};

export const AllFailed: Story = {
  name: 'Error',
  args: {
    metrics: { status: 'failed', onRetry: () => {} },
    orders: { status: 'failed', onRetry: () => {} },
    findings: { status: 'failed', onRetry: () => {} },
  },
};

export const Empty: Story = {
  args: {
    metrics: { status: 'ready', data: emptyMetrics },
    orders: { status: 'ready', data: [] },
    findings: { status: 'ready', data: [] },
  },
};
