import type { Meta, StoryObj } from '@storybook/react';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import {
  ConfirmedActionExample,
  OrderNavigationExample,
  OrderPaymentsExample,
  OrdersExample,
  ReversibleEditExample,
  type ServerResponse,
} from './loading-save-recovery-examples.tsx';

// Interaction tests for the loading, save and recovery examples. The simulated
// server holds each request until `respond`, so no assertion races a timer.
//
// Each `step` that is named after a rule checks that rule. The rules are in
// `skills/vendure-ui/references/interaction-review.md`. The stories in
// `interaction-regressions.stories.tsx` run the same checks on broken examples.

const meta = {
  title: 'Patterns/Loading, Save and Recovery/Interactions',
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;
type Canvas = ReturnType<typeof within>;

/** Answers the held request. `fireEvent` leaves the focus where the user has it. */
async function respond(canvas: Canvas, response: ServerResponse) {
  fireEvent.change(canvas.getByLabelText('Server response'), { target: { value: response } });
  const send = canvas.getByRole('button', { name: 'Send response' });
  await waitFor(() => expect(send).toBeEnabled());
  fireEvent.click(send);
}

const expectRequests = (canvas: Canvas, count: number) =>
  expect(canvas.getByText(/^Requests received:/)).toHaveTextContent(`Requests received: ${count}`);

/** The live region that holds `text`. It must be mounted before the text changes. */
const expectStatus = (canvas: Canvas, text: string | RegExp) =>
  waitFor(() =>
    expect(canvas.getAllByRole('status').map((status: HTMLElement) => status.textContent)).toContainEqual(
      expect.stringMatching(text),
    ),
  );

/**
 * Switches the page's `prefers-reduced-motion` rules on or off, as a play
 * function cannot emulate the media feature. Returns the undo function.
 */
function setReducedMotion(reduced: boolean) {
  const changed: Array<[MediaList, string]> = [];
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule && rule.media.mediaText.includes('prefers-reduced-motion')) {
        const text = rule.media.mediaText;
        changed.push([rule.media, text]);
        rule.media.mediaText = text.replace(
          /\(prefers-reduced-motion(?::\s*(reduce|no-preference))?\)/g,
          (_, value) =>
            (value !== 'no-preference') === reduced ? '(min-width: 0px)' : '(max-width: 0px)',
        );
      }
      if ('cssRules' in rule) visit(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of document.styleSheets) {
    // The rules of a font stylesheet from another origin cannot be read.
    if (!sheet.href || new URL(sheet.href).origin === location.origin) visit(sheet.cssRules);
  }
  return () => {
    for (const [media, text] of changed) media.mediaText = text;
  };
}

/** First load, refresh, failed refresh and retry. The rows never go away. */
export const RefreshKeepsRows: Story = {
  render: () => <OrdersExample latency="hold" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await expectStatus(canvas, 'Loading orders…');
    await expect(canvas.queryByRole('list', { name: 'Orders' })).toBeNull();
    await respond(canvas, 'success');
    const list = await canvas.findByRole('list', { name: 'Orders' });
    await expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    await expectStatus(canvas, /^Updated at /);

    const refresh = canvas.getByRole('button', { name: 'Refresh' });
    await userEvent.click(refresh);
    await step('refresh-keeps-content', async () => {
      await expect(list).toBeVisible();
      await expectStatus(canvas, 'Refreshing orders…');
    });
    await expect(refresh).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(refresh);
    await expectRequests(canvas, 2);

    await respond(canvas, 'failure');
    await step('failed-refresh-is-stale', async () => {
      await expect(await canvas.findByRole('alert')).toHaveTextContent(
        'These orders can be out of date',
      );
      await expectStatus(canvas, /^Last updated at /);
      await expect(list).toBeVisible();
    });
    await expect(refresh).toHaveFocus();

    // The alert keeps the focus during the retry, then gives it to the title.
    const retry = within(canvas.getByRole('alert')).getByRole('button', { name: 'Try again' });
    await userEvent.click(retry);
    await expectStatus(canvas, 'Refreshing orders…');
    await expect(retry).toHaveFocus();
    await expect(list).toBeVisible();
    await respond(canvas, 'success');
    await waitFor(() => expect(canvas.queryByRole('alert')).toBeNull());
    await expect(list).toBeVisible();
    await step('focus-has-a-place', async () => {
      await expect(canvas.getByRole('heading', { name: 'Recent orders' })).toHaveFocus();
    });
  },
};

/** A result that arrives while the user is elsewhere does not move the focus. */
export const RetryDoesNotStealFocus: Story = {
  render: () => <OrdersExample latency="hold" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await respond(canvas, 'success');
    await userEvent.click(await canvas.findByRole('button', { name: 'Refresh' }));
    await respond(canvas, 'failure');
    await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }));
    const elsewhere = canvas.getByLabelText('Server latency');
    elsewhere.focus();
    await respond(canvas, 'success');
    await waitFor(() => expect(canvas.queryByRole('alert')).toBeNull());
    await step('focus-is-not-stolen', async () => {
      await expect(elsewhere).toHaveFocus();
    });
  },
};

/** A failed first load recovers to a confirmed empty list. The two states differ. */
export const FirstLoadFailsThenEmpty: Story = {
  render: () => <OrdersExample latency="hold" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await respond(canvas, 'failure');
    await step('failure-is-not-empty', async () => {
      await expect(await canvas.findByRole('alert')).toHaveTextContent('Orders could not load');
      await expect(canvas.queryByText('No orders yet')).toBeNull();
    });

    await userEvent.click(within(canvas.getByRole('alert')).getByRole('button', { name: 'Try again' }));
    await expect(canvas.getByRole('heading', { name: 'Recent orders' })).toHaveFocus();
    await expectStatus(canvas, 'Loading orders…');
    await respond(canvas, 'empty');
    await expect(await canvas.findByText('No orders yet')).toBeVisible();
    await expect(canvas.queryByRole('alert')).toBeNull();
    await expectStatus(canvas, /^Updated at /);
  },
};

/** The retry of one section leaves the order and the unsaved note alone. */
export const PartialRetryKeepsDraft: Story = {
  render: () => <OrderPaymentsExample latency="hold" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const order = canvas.getByRole('heading', { name: 'Order V-1042' });
    const note = canvas.getByRole('textbox', { name: 'Internal note' });
    await userEvent.type(note, 'Call before delivery');

    await respond(canvas, 'failure');
    const alert = await canvas.findByRole('alert');
    await expect(alert).toHaveTextContent('Payments could not load');
    await expect(note).toHaveFocus();
    await expect(order).toBeVisible();

    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    await expect(canvas.getByRole('heading', { name: 'Payments' })).toHaveFocus();
    await expectStatus(canvas, 'Loading payments…');
    await step('partial-retry-keeps-page', async () => {
      await expect(order).toBeVisible();
      await expect(note).toBeVisible();
      await expect(note).toHaveValue('Call before delivery');
    });
    await respond(canvas, 'success');
    await expect(await canvas.findByRole('list', { name: 'Payments' })).toBeVisible();
    await expectStatus(canvas, 'Payments loaded');
    await expect(note).toHaveValue('Call before delivery');
    await expectRequests(canvas, 2);
  },
};

/** The switch changes at once, goes back on a failure, and the retry saves it. */
export const EditRollsBack: Story = {
  render: () => <ReversibleEditExample latency="hold" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const visible = canvas.getByRole('switch', { name: 'Show in the shop' });
    visible.focus();
    await userEvent.keyboard(' ');
    await expect(visible).not.toBeChecked();
    await expectStatus(canvas, 'Saving…');
    // A second change waits for the first one.
    await userEvent.keyboard(' ');
    await expect(visible).not.toBeChecked();
    await expectRequests(canvas, 1);

    await respond(canvas, 'failure');
    const alert = await canvas.findByRole('alert');
    await step('rollback-to-confirmed', async () => {
      await expect(visible).toBeChecked();
      await expect(alert).toHaveTextContent('The product is still visible in the shop.');
    });
    await expect(visible).toHaveFocus();

    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    await expect(visible).not.toBeChecked();
    await expect(visible).toHaveFocus();
    await respond(canvas, 'success');
    await expectStatus(canvas, 'Saved');
    await expect(visible).not.toBeChecked();
    await expect(canvas.queryByRole('alert')).toBeNull();
    await expectRequests(canvas, 2);
  },
};

/** One request per submit, no early success, and a failure keeps the draft. */
export const ActionSubmitsOnce: Story = {
  render: () => <ConfirmedActionExample latency="hold" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const note = canvas.getByRole('textbox', { name: 'Release note' });
    const deploy = canvas.getByRole('button', { name: 'Deploy' });

    await userEvent.click(deploy);
    await step('invalid-field-has-focus', async () => {
      await expect(note).toHaveFocus();
      await expect(note).toBeInvalid();
      await waitFor(() => expect(note).toHaveAccessibleDescription('Enter a release note.'));
    });
    await expectRequests(canvas, 0);

    await userEvent.type(note, 'Fix checkout');
    deploy.focus();
    // Two clicks in one task: the second comes before React can disable the button.
    deploy.click();
    deploy.click();
    await expectStatus(canvas, 'Request sent. Waiting for the server to confirm.');
    await expect(deploy).toHaveAttribute('aria-disabled', 'true');
    await expect(deploy).toHaveFocus();
    await userEvent.type(note, '{Enter}');
    await step('write-is-sent-once', () => expectRequests(canvas, 1));
    await step('success-is-confirmed', async () => {
      await expect(canvas.queryByText('Deployment started')).toBeNull();
    });

    await respond(canvas, 'failure');
    await expect(await canvas.findByRole('alert')).toHaveTextContent('The deployment did not start');
    await step('failure-keeps-draft', async () => {
      await expect(note).toHaveValue('Fix checkout');
    });

    await userEvent.click(deploy);
    await expect(canvas.queryByRole('alert')).toBeNull();
    await respond(canvas, 'success');
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Deployment started');
    await expect(note).toHaveValue('');
    await expect(deploy).toHaveFocus();
    await expectRequests(canvas, 2);
  },
};

/** With reduced motion nothing turns or fades, and the text still says what happens. */
export const ReducedMotionRefresh: Story = {
  render: () => <OrdersExample latency="hold" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    let restore = setReducedMotion(false);
    try {
      await expectStatus(canvas, 'Loading orders…');
      const loading = canvasElement.querySelector('[data-slot=loading-state]') as HTMLElement;
      await expect(getComputedStyle(loading).animationDuration).not.toBe('0s');
      restore();
      restore = setReducedMotion(true);
      await expect(getComputedStyle(loading).animationDuration).toBe('0s');
      await respond(canvas, 'success');

      await userEvent.click(await canvas.findByRole('button', { name: 'Refresh' }));
      await expectStatus(canvas, 'Refreshing orders…');
      const icon = canvasElement.querySelector('[data-slot=refresh-icon]') as SVGElement;
      await step('reduced-motion', async () => {
        await expect(getComputedStyle(icon).animationName).toBe('none');
      });
      restore();
      restore = setReducedMotion(false);
      await expect(getComputedStyle(icon).animationName).toBe('spin');
      await respond(canvas, 'success');
      await expectStatus(canvas, /^Updated at /);
    } finally {
      restore();
    }
  },
};

/** The spinner of the pending action stands still, and its label and status stay. */
export const ReducedMotionAction: Story = {
  render: () => <ConfirmedActionExample latency="hold" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('textbox', { name: 'Release note' }), 'Fix checkout{Enter}');
    const deploy = await canvas.findByRole('button', { name: 'Requesting…' });
    const spinner = deploy.querySelector('svg') as SVGElement;
    let restore = setReducedMotion(false);
    try {
      await expect(getComputedStyle(spinner).animationName).toBe('spin');
      restore();
      restore = setReducedMotion(true);
      await step('reduced-motion', async () => {
        await expect(getComputedStyle(spinner).animationName).toBe('none');
        await expectStatus(canvas, 'Request sent. Waiting for the server to confirm.');
      });
    } finally {
      restore();
    }
  },
};

/**
 * Back shows the known rows while the refresh is still held, so the check needs
 * no time limit. A placeholder that shows for one frame also fails it.
 */
export const BackReturnsToRow: Story = {
  render: () => <OrderNavigationExample latency="hold" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await respond(canvas, 'success');
    const row = await canvas.findByRole('link', { name: 'V-1025' });
    row.scrollIntoView({ block: 'center' });
    const scrollTop = () =>
      canvas.getByRole('list', { name: 'Orders' }).parentElement?.scrollTop ?? 0;
    const before = scrollTop();
    await expect(before).toBeGreaterThan(0);
    await userEvent.click(row);
    await waitFor(() =>
      expect(canvas.getByRole('heading', { name: 'Order V-1025' })).toHaveFocus(),
    );

    let placeholders = 0;
    const observer = new MutationObserver((records) => {
      for (const node of records.flatMap((record) => [...record.addedNodes])) {
        if (!(node instanceof Element)) continue;
        if (node.matches('[data-slot=loading-state]')) placeholders += 1;
        placeholders += node.querySelectorAll('[data-slot=loading-state]').length;
      }
    });
    observer.observe(canvasElement, { childList: true, subtree: true });
    try {
      await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
      await step('return-shows-known-rows', async () => {
        await expect(await canvas.findByRole('list', { name: 'Orders' })).toBeVisible();
        await expectStatus(canvas, 'Refreshing orders…');
        await expect(placeholders).toBe(0);
      });
    } finally {
      observer.disconnect();
    }
    await step('return-restores-place', async () => {
      await expect(canvas.getByRole('link', { name: 'V-1025' })).toHaveFocus();
      await expect(scrollTop()).toBe(before);
    });
    await respond(canvas, 'success');
    await waitFor(() => expect(canvas.queryByText('Refreshing orders…')).toBeNull());
    await expect(canvas.getByRole('link', { name: 'V-1025' })).toHaveFocus();
    await expect(scrollTop()).toBe(before);
  },
};
