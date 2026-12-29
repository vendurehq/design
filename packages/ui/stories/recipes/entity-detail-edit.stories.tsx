import type { Meta, StoryObj } from '@storybook/react';
import { CustomerDetailPage } from './entity-detail-edit.tsx';
import { customer } from './fixtures.ts';

/**
 * The entity detail/edit recipe of the `vendure-ui` skill. The skill reference
 * is generated from the same file, `entity-detail-edit.tsx`. One entity has no
 * empty state: a missing one is "Not found".
 */
const meta = {
  title: 'Guidance/Screen Recipes/Entity Detail and Edit',
  component: CustomerDetailPage,
  args: {
    query: { status: 'ready', customer },
    onRetry: () => {},
    submission: 'idle',
    onSave: () => {},
    onDelete: async () => {},
  },
} satisfies Meta<typeof CustomerDetailPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = { args: { query: { status: 'loading' } } };

export const LoadFailed: Story = { name: 'Error', args: { query: { status: 'failed' } } };

export const NotFound: Story = { args: { query: { status: 'not-found' } } };

export const AccessDenied: Story = { args: { query: { status: 'denied' } } };

export const Invalid: Story = { args: { errors: { email: 'Enter a valid email address.' } } };

export const Saving: Story = { args: { submission: 'pending' } };

export const SaveFailed: Story = { args: { submission: 'failed' } };
