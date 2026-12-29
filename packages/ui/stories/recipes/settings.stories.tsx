import type { Meta, StoryObj } from '@storybook/react';
import { settings } from './fixtures.ts';
import { SettingsPage } from './settings.tsx';

/**
 * The settings recipe of the `vendure-ui` skill. The skill reference is
 * generated from the same file, `settings.tsx`. Settings always have a value,
 * so the page has no empty state.
 */
const meta = {
  title: 'Guidance/Screen Recipes/Settings',
  component: SettingsPage,
  args: {
    query: { status: 'ready', settings },
    onRetry: () => {},
    submission: 'idle',
    onSave: () => {},
    onDiscard: () => {},
    onCloseShop: async () => {},
  },
} satisfies Meta<typeof SettingsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = { args: { query: { status: 'loading' } } };

export const LoadFailed: Story = { name: 'Error', args: { query: { status: 'failed' } } };

export const Invalid: Story = {
  args: { errors: { supportEmail: 'Enter a valid email address.' } },
};

export const Saving: Story = { args: { submission: 'pending' } };

export const SaveFailed: Story = { args: { submission: 'failed' } };
