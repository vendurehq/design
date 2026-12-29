import type { Meta, StoryObj } from '@storybook/react';
import {
  ConfirmedActionExample,
  OrderNavigationExample,
  OrderPaymentsExample,
  OrdersExample,
  ReversibleEditExample,
} from './loading-save-recovery-examples.tsx';

/**
 * How a screen behaves while it waits, and after a request fails. The rules
 * are in `docs/interaction-standard.md`. The bar above each example controls a
 * simulated server: choose its latency and its next response, or hold the
 * response and send it yourself.
 */
const meta = {
  title: 'Patterns/Loading, Save and Recovery',
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The first load shows a skeleton. A refresh keeps the rows, also when it
 * fails: a warning then says that they can be out of date. Choose "Empty
 * result" to see a confirmed empty list.
 */
export const LoadAndRefresh: Story = {
  render: () => <OrdersExample />,
};

/** The first load fails. There is nothing to keep, so the error takes the region. */
export const FirstLoadFails: Story = {
  render: () => <OrdersExample response="failure" />,
};

/**
 * Only the payments fail. The order and the note stay usable, and the retry
 * loads only the payments. Choose "Success" before you try again.
 */
export const PartialFailure: Story = {
  render: () => <OrderPaymentsExample response="failure" />,
};

/**
 * The switch changes at once. When the server rejects the change, it goes back
 * to the confirmed value and the alert offers a retry.
 */
export const ReversibleEdit: Story = {
  render: () => <ReversibleEditExample response="failure" />,
};

/**
 * A deployment is not safe to show early: success appears only after the
 * server confirms it. A second click or Enter sends no second request, and a
 * failure keeps the release note.
 */
export const ServerConfirmedAction: Story = {
  render: () => <ConfirmedActionExample />,
};

/**
 * Open an order low in the list, then go back. The list shows the known orders
 * at once, at the same place, with the focus on the order that you opened. The
 * refresh runs in the background.
 */
export const ReturnToList: Story = {
  render: () => <OrderNavigationExample />,
};
