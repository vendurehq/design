import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { FormatProvider } from '../src/components/molecules/format-provider.tsx';
import { SecretValue } from '../src/components/molecules/secret-value.tsx';
import {
  LightAndDark,
  type Load,
  VARIABLES,
  VariablesTable,
  copyName,
  showName,
} from './secret-value-fixtures.tsx';

const DATABASE_URL = 'postgres://shop:p4ssw0rd@db.internal:5432/shop';

/** Resolves after `ms`, like a server read of a secret. */
function loadAfter(ms: number, value = DATABASE_URL) {
  return () => new Promise<string>((resolve) => setTimeout(() => resolve(value), ms));
}

function failAfter(ms: number) {
  return () =>
    new Promise<string>((_, reject) => setTimeout(() => reject(new Error('Forbidden')), ms));
}

/**
 * For secrets the server returns only on request. A fixed mask at rest; the
 * eye button loads and reveals the value, copy loads it without revealing.
 * A shown value is one line and moves nothing: if it is longer than its place,
 * the chip lies over the next cells and its end fades out, and a value that is
 * still too long scrolls sideways in the chip. Click the eye to see it.
 */
const meta = {
  title: 'Molecules/SecretValue',
  component: SecretValue,
  tags: ['autodocs'],
  args: {
    loadValue: loadAfter(600),
    copyable: true,
  },
  argTypes: {
    loadValue: { control: false },
    copyable: { control: 'boolean' },
    hiddenLabel: { control: 'text' },
    showLabel: { control: 'text' },
    hideLabel: { control: 'text' },
    copyLabel: { control: 'text' },
    copiedLabel: { control: 'text' },
    loadErrorMessage: { control: 'text' },
  },
} satisfies Meta<typeof SecretValue>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** The load never settles, so the eye keeps blinking after a click. */
export const Loading: Story = {
  args: { loadValue: loadAfter(600_000) },
};

/** The load fails: the message shows in the place of the value, and a click on the eye retries. */
export const LoadError: Story = {
  args: {
    loadValue: failAfter(400),
    loadErrorMessage: "Couldn't load the value. Try again.",
  },
};

/**
 * The texts read `FormatProvider`'s `messages.secretValue`: the hide button's
 * name after a reveal, and the load error. The own props win.
 */
export const Messages: Story = {
  tags: ['!autodocs'],
  render: () => (
    <FormatProvider
      messages={{ secretValue: { hide: 'Wert verbergen', loadError: 'Wert nicht ladbar.', copy: 'Wert kopieren' } }}
    >
      <div className="flex flex-col gap-3">
        <SecretValue loadValue={loadAfter(50)} />
        <SecretValue loadValue={failAfter(50)} showLabel="Anzeigen" copyable={false} />
      </div>
    </FormatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Wert kopieren' })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Show value' }));
    await expect(await canvas.findByRole('button', { name: 'Wert verbergen' })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Anzeigen' }));
    await waitFor(() => expect(canvas.getByText('Wert nicht ladbar.')).toBeVisible());
  },
};

/** Reveal stays; copy is gone. */
export const NotCopyable: Story = {
  args: { copyable: false },
};

/**
 * In a table, wide and narrow. Click the eyes: a value that fits stays in its
 * cell, a longer one covers the cells after it up to the actions, and the
 * longest scroll sideways. No column moves.
 */
export const InTable: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <VariablesTable className="w-[1100px]" />
      <VariablesTable layout="narrow" className="w-[420px]" />
    </div>
  ),
};

const STATE_ROWS = VARIABLES.filter(({ key }) =>
  ['API_URL', 'DATABASE_URL', 'JWT_PUBLIC_KEY', 'LOG_LEVEL', 'STOREFRONT_TOKEN', 'WORKER_CONCURRENCY'].includes(key),
);

/** The table of a state, once in light and once in dark. */
function StateTables({ loads = 'typical' }: { loads?: Load }) {
  return (
    <LightAndDark>
      {() => <VariablesTable variables={STATE_ROWS} loads={loads} className="w-[960px]" />}
    </LightAndDark>
  );
}

/** Every finite animation under `element` is over. */
const settled = (element: HTMLElement) =>
  waitFor(() =>
    expect(
      element
        .getAnimations({ subtree: true })
        .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime)),
    ).toHaveLength(0),
  );

/** Presses the eye of each key, in both themes, and waits for `state`. */
async function press(canvasElement: HTMLElement, keys: string[], state = 'revealed') {
  for (const frame of canvasElement.querySelectorAll<HTMLElement>('[data-theme-frame]')) {
    for (const key of keys) {
      await userEvent.click(within(frame).getByRole('button', { name: showName(key) }));
    }
    for (const key of keys) {
      await waitFor(() => expect(within(frame).getByTestId(key)).toHaveAttribute('data-state', state), {
        timeout: 3000,
      });
    }
  }
  await settled(canvasElement);
  // No tooltip left open by the last press.
  (document.activeElement as HTMLElement | null)?.blur();
  await userEvent.unhover(canvasElement);
}

const stateStory = (loads: Load, keys: string[], state?: string): Story => ({
  tags: ['!autodocs'],
  globals: { theme: 'light' },
  render: () => <StateTables loads={loads} />,
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    if (keys.length) await press(canvasElement, keys, state);
  },
});

/** At rest: a fixed mask, the eye and copy. */
export const StateHidden = stateStory('typical', []);

/** Short values fit in their cell: the chip is as long as the value and ends hard. */
export const StateRevealedFits = stateStory('fast', ['LOG_LEVEL', 'WORKER_CONCURRENCY', 'API_URL']);

/**
 * Longer values cover the Used by cell and fade before the next one. The
 * longest scroll sideways: the edge that hides text fades, and with a mouse,
 * hover the value for a scroll button.
 */
export const StateRevealedOverflows = stateStory('fast', ['STOREFRONT_TOKEN', 'DATABASE_URL', 'JWT_PUBLIC_KEY']);

/**
 * The tooltip of a button names its action. Here: the copy button of a shown
 * value. A cut value has no tooltip: it scrolls, and Copy gives all of it.
 */
export const StateButtonTooltip: Story = {
  ...stateStory('fast', []),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const frame of canvasElement.querySelectorAll<HTMLElement>('[data-theme-frame]')) {
      await userEvent.click(within(frame).getByRole('button', { name: showName('DATABASE_URL') }));
      await waitFor(() =>
        expect(within(frame).getByTestId('DATABASE_URL')).toHaveAttribute('data-state', 'revealed'),
      );
    }
    await settled(canvasElement);
    (document.activeElement as HTMLElement | null)?.blur();
    const light = canvasElement.querySelector<HTMLElement>('[data-theme-frame=light]')!;
    await userEvent.hover(within(light).getByRole('button', { name: copyName('DATABASE_URL') }));
    await waitFor(() =>
      expect(document.querySelector('[data-slot=tooltip-content]')).toHaveTextContent(
        copyName('DATABASE_URL'),
      ),
    );
  },
};

/** A slow load: after 150ms the eye blinks until the value arrives. This one never does. */
export const StateLoading = stateStory('never', ['API_URL', 'DATABASE_URL'], 'loading');

/** A failed load: the message opens in the place of the value. The eye tries again. */
export const StateLoadFails = stateStory('fails', ['API_URL', 'DATABASE_URL'], 'error');
