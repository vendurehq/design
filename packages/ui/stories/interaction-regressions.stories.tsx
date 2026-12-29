import type { Meta, StoryObj } from '@storybook/react';
import { expect } from 'storybook/test';
import {
  ConfirmedActionExample,
  OrderNavigationExample,
  OrderPaymentsExample,
  OrdersExample,
  ReversibleEditExample,
} from './loading-save-recovery-examples.tsx';
import * as checks from './loading-save-recovery-interactions.stories.tsx';

// Intentional regressions. Each story breaks one rule of an example and runs the
// check of that example. The story passes only if the check fails, and fails at
// the step of the broken rule. The sidebar hides these stories, because they
// show what not to do. See "Interaction checks" in docs/testing.md.

const meta = {
  title: 'Patterns/Loading, Save and Recovery/Regressions',
  tags: ['!dev'],
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Runs `check` and expects it to fail first at the step named `rule`. */
const failsAt =
  (check: Story, rule: string): Story['play'] =>
  async (context) => {
    let failedStep = 'none: the check passed or failed outside a rule step';
    try {
      await check.play?.({
        ...context,
        step: async (label, run) => {
          try {
            await run(context);
          } catch (error) {
            failedStep = label;
            throw error;
          }
        },
      });
    } catch (error) {
      // Shows the failure that a reviewer would see for this regression.
      console.info(`${rule}: ${error instanceof Error ? error.message : error}`);
    }
    await expect(failedStep).toBe(rule);
  };

export const RefreshClearsRows: Story = {
  render: () => <OrdersExample latency="hold" defect="refresh-clears-rows" />,
  play: failsAt(checks.RefreshKeepsRows, 'refresh-keeps-content'),
};

export const FailedRefreshIsSilent: Story = {
  render: () => <OrdersExample latency="hold" defect="failed-refresh-is-silent" />,
  play: failsAt(checks.RefreshKeepsRows, 'failed-refresh-is-stale'),
};

export const FailureLooksEmpty: Story = {
  render: () => <OrdersExample latency="hold" defect="failure-looks-empty" />,
  play: failsAt(checks.FirstLoadFailsThenEmpty, 'failure-is-not-empty'),
};

export const RetryReloadsPage: Story = {
  render: () => <OrderPaymentsExample latency="hold" defect="retry-reloads-page" />,
  play: failsAt(checks.PartialRetryKeepsDraft, 'partial-retry-keeps-page'),
};

export const RetryLosesFocus: Story = {
  render: () => <OrdersExample latency="hold" defect="retry-loses-focus" />,
  play: failsAt(checks.RefreshKeepsRows, 'focus-has-a-place'),
};

export const ResultStealsFocus: Story = {
  render: () => <OrdersExample latency="hold" defect="result-steals-focus" />,
  play: failsAt(checks.RetryDoesNotStealFocus, 'focus-is-not-stolen'),
};

export const InvalidFieldNotFocused: Story = {
  render: () => <ConfirmedActionExample latency="hold" defect="invalid-field-not-focused" />,
  play: failsAt(checks.ActionSubmitsOnce, 'invalid-field-has-focus'),
};

export const KeepsRejectedValue: Story = {
  render: () => <ReversibleEditExample latency="hold" defect="keeps-rejected-value" />,
  play: failsAt(checks.EditRollsBack, 'rollback-to-confirmed'),
};

export const SubmitsTwice: Story = {
  render: () => <ConfirmedActionExample latency="hold" defect="submits-twice" />,
  play: failsAt(checks.ActionSubmitsOnce, 'write-is-sent-once'),
};

export const EarlySuccess: Story = {
  render: () => <ConfirmedActionExample latency="hold" defect="early-success" />,
  play: failsAt(checks.ActionSubmitsOnce, 'success-is-confirmed'),
};

export const FailureDropsDraft: Story = {
  render: () => <ConfirmedActionExample latency="hold" defect="failure-drops-draft" />,
  play: failsAt(checks.ActionSubmitsOnce, 'failure-keeps-draft'),
};

export const SpinnerIgnoresReducedMotion: Story = {
  render: () => <ConfirmedActionExample latency="hold" defect="spinner-ignores-reduced-motion" />,
  play: failsAt(checks.ReducedMotionAction, 'reduced-motion'),
};

export const ReturnReloadsList: Story = {
  render: () => <OrderNavigationExample latency="hold" defect="return-reloads-list" />,
  play: failsAt(checks.BackReturnsToRow, 'return-shows-known-rows'),
};

export const ReturnLosesPlace: Story = {
  render: () => <OrderNavigationExample latency="hold" defect="return-loses-place" />,
  play: failsAt(checks.BackReturnsToRow, 'return-restores-place'),
};

/** No check: `scripts/measure-return.ts` compares its timing with `ReturnToList`. */
export const SlowReturn: Story = {
  render: () => <OrderNavigationExample defect="return-reloads-list" />,
};
