import type { Meta, StoryObj } from '@storybook/react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { FormatProvider } from '../src/components/molecules/format-provider.tsx';
import { useState } from 'react';
import { ToggleGroup, ToggleGroupItem } from '../src/components/atoms/toggle-group.tsx';
import { SecretValue } from '../src/components/molecules/secret-value.tsx';
import {
  DATABASE_URL,
  LOADS,
  type Load,
  VARIABLES,
  VariablesTable,
  copyName,
  hideName,
  showName,
} from './secret-value-fixtures.tsx';

// Mounted interaction tests for SecretValue. The test runner (CI step
// "Storybook a11y smoke test") runs each `play` in a real browser, so these
// fail when the component stops calling `loadValue`, dispatching its result,
// or wiring its buttons.

const SECRET = 'postgres://shop:p4ssw0rd@db.internal:5432/shop';

/** A `loadValue` whose promise the test settles by hand. */
function deferredLoader() {
  let settle: { resolve: (value: string) => void; reject: (error: Error) => void } | undefined;
  const load = fn(
    () =>
      new Promise<string>((resolve, reject) => {
        settle = { resolve, reject };
      }),
  );
  return {
    load,
    resolve: (value: string) => settle?.resolve(value),
    reject: () => settle?.reject(new Error('Forbidden')),
    reset: () => {
      load.mockClear();
      settle = undefined;
    },
  };
}

/** Fails when the secret appears anywhere in the rendered markup. */
function expectSecretAbsent(canvasElement: HTMLElement) {
  expect(canvasElement.innerHTML).not.toContain(SECRET);
}

const meta = {
  title: 'Molecules/SecretValue/Interactions',
  component: SecretValue,
  args: { loadValue: async () => SECRET },
  render: (args) => <SecretValue data-testid="secret" {...args} />,
} satisfies Meta<typeof SecretValue>;

export default meta;
type Story = StoryObj<typeof meta>;

const revealLoader = deferredLoader();

/** Reveal loads on click, shows a spinner while pending, then the value. */
export const RevealLoadsOnClick: Story = {
  args: { loadValue: revealLoader.load },
  beforeEach: () => revealLoader.reset(),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const root = canvas.getByTestId('secret');
    await expect(revealLoader.load).not.toHaveBeenCalled();

    await userEvent.click(canvas.getByRole('button', { name: 'Show value' }));
    await expect(revealLoader.load).toHaveBeenCalledTimes(1);
    await expect(root).toHaveAttribute('data-state', 'loading');
    await expect(canvas.getByRole('button', { name: 'Show value' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expectSecretAbsent(canvasElement);
    // The status announces the English text by default.
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading');

    revealLoader.resolve(SECRET);
    await waitFor(() => expect(root).toHaveAttribute('data-state', 'revealed'));
    await waitFor(() => expect(canvas.getByText(SECRET)).toBeVisible());
    await expect(canvas.getByRole('button', { name: 'Hide value' })).toBeInTheDocument();
  },
};

const retryLoader = deferredLoader();

/** A failed load shows the error; a second click retries and reveals. */
export const LoadFailsThenRetries: Story = {
  args: { loadValue: retryLoader.load },
  beforeEach: () => retryLoader.reset(),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const root = canvas.getByTestId('secret');

    await userEvent.click(canvas.getByRole('button', { name: 'Show value' }));
    retryLoader.reject();
    await waitFor(() => expect(root).toHaveAttribute('data-state', 'error'));
    await expect(canvas.getByRole('alert')).toHaveTextContent("Couldn't load the value.");
    expectSecretAbsent(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Show value' }));
    await expect(retryLoader.load).toHaveBeenCalledTimes(2);
    await expect(root).toHaveAttribute('data-state', 'loading');
    await expect(canvas.queryByRole('alert')).not.toBeInTheDocument();

    retryLoader.resolve(SECRET);
    await waitFor(() => expect(root).toHaveAttribute('data-state', 'revealed'));
    await waitFor(() => expect(canvas.getByText(SECRET)).toBeVisible());
  },
};

const hideLoader = deferredLoader();

/** Hide masks the value again and removes it from the DOM once it has blurred out. */
export const HideClearsValue: Story = {
  args: { loadValue: hideLoader.load },
  beforeEach: () => hideLoader.reset(),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const root = canvas.getByTestId('secret');

    await userEvent.click(canvas.getByRole('button', { name: 'Show value' }));
    hideLoader.resolve(SECRET);
    await waitFor(() => expect(canvas.getByText(SECRET)).toBeVisible());

    await userEvent.click(canvas.getByRole('button', { name: 'Hide value' }));
    await expect(root).toHaveAttribute('data-state', 'hidden');
    // While it closes, screen readers no longer read it.
    await expect(root.querySelector('[data-slot=secret-value-layer]')).toHaveAttribute('aria-hidden', 'true');
    await expect(canvas.getByText('••••••••')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Show value' })).toBeInTheDocument();
    await waitFor(() => expectSecretAbsent(canvasElement));
  },
};

const copyLoader = deferredLoader();
const copied: string[] = [];

/** Copy while hidden loads and copies the value without revealing it. */
export const CopyWhileHidden: Story = {
  args: { loadValue: copyLoader.load },
  beforeEach: () => {
    copyLoader.reset();
    copied.length = 0;
    // Records what reaches the clipboard instead of writing to it.
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          copied.push(text);
        },
        write: async (items: ClipboardItem[]) => {
          const blob = await items[0]?.getType('text/plain');
          if (blob) copied.push(await blob.text());
        },
      },
    });
    return () => {
      // Drops the own property, so the prototype's real clipboard is back.
      Reflect.deleteProperty(navigator, 'clipboard');
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const root = canvas.getByTestId('secret');

    await userEvent.click(canvas.getByRole('button', { name: 'Copy value' }));
    await expect(copyLoader.load).toHaveBeenCalledTimes(1);
    copyLoader.resolve(SECRET);

    await waitFor(() => expect(copied).toEqual([SECRET]));
    await expect(root).toHaveAttribute('data-state', 'hidden');
    await expect(canvas.getByText('••••••••')).toBeInTheDocument();
    expectSecretAbsent(canvasElement);
  },
};

/** Centre of an element's border box. */
function centre(el: Element) {
  const box = el.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/**
 * Show and Copy each own a 24 x 24 px target that the other does not cover
 * (WCAG 2.5.8), while the icons stay 13px. Their centres are at least 24px
 * apart, and every corner of a 23 x 23 px square around each centre hits that
 * button.
 */
export const TargetsDoNotOverlap: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const show = canvas.getByRole('button', { name: 'Show value' });
    const copy = canvas.getByRole('button', { name: 'Copy value' });

    await expect(show.getBoundingClientRect().width).toBeLessThan(14);
    const a = centre(show);
    const b = centre(copy);
    await expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThanOrEqual(24);

    for (const [button, c] of [
      [show, a],
      [copy, b],
    ] as const) {
      for (const dx of [-11.5, 11.5]) {
        for (const dy of [-11.5, 11.5]) {
          const hit = document.elementFromPoint(c.x + dx, c.y + dy);
          await expect(button.contains(hit)).toBe(true);
        }
      }
    }
  },
};

const messagesLoader = deferredLoader();

/** `FormatProvider` `messages` translate the spinner text while the value loads. */
export const LoadingTextFromMessages: Story = {
  args: { loadValue: messagesLoader.load },
  beforeEach: () => messagesLoader.reset(),
  render: (args) => (
    <FormatProvider messages={{ secretValue: { loading: 'Wird geladen' } }}>
      <SecretValue data-testid="secret" {...args} />
    </FormatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Show value' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Wird geladen');
    messagesLoader.resolve(SECRET);
    await waitFor(() => expect(canvas.getByText(SECRET)).toBeVisible());
  },
};

const labelLoader = deferredLoader();

/** `loadingLabel` wins over `messages`. */
export const LoadingTextFromProp: Story = {
  args: { loadValue: labelLoader.load, loadingLabel: 'Chargement' },
  beforeEach: () => labelLoader.reset(),
  render: (args) => (
    <FormatProvider messages={{ secretValue: { loading: 'Wird geladen' } }}>
      <SecretValue data-testid="secret" {...args} />
    </FormatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Show value' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Chargement');
    labelLoader.resolve(SECRET);
    await waitFor(() => expect(canvas.getByText(SECRET)).toBeVisible());
  },
};

// In a table. These checks run in the browser on every frame of the motion.

/** The variables table, wide and narrow, with a switch for how the load behaves. */
function TableHarness() {
  const [loads, setLoads] = useState<Load>('typical');
  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        aria-label="Simulated load"
        variant="outline"
        value={[loads]}
        onValueChange={(value) => {
          const next = value[0] as Load | undefined;
          if (next) setLoads(next);
        }}
      >
        {Object.entries(LOADS).map(([key, { label }]) => (
          <ToggleGroupItem key={key} value={key}>
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <VariablesTable loads={loads} className="w-[1328px]" testId="wide" />
      <VariablesTable layout="narrow" loads={loads} className="w-[420px]" testId="narrow" />
    </div>
  );
}

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const CHIP = '[data-slot=secret-value]';
const LAYER = '[data-slot=secret-value-layer]';
const TEXT = `${LAYER} [data-slot=secret-value-value]`;

/** Runs `action` and checks on every frame that nothing but the value moves. */
async function expectStill(card: HTMLElement, action: () => Promise<void>) {
  const container = card.querySelector<HTMLElement>('[data-slot=table-container]')!;
  // The value's scroll buttons leave with the value, so only the chip's own count.
  const parts = [
    ...card.querySelectorAll(`th, td, tr, ${CHIP}, ${CHIP} button:not([data-slot=scroll-row-button])`),
  ];
  const measure = () => {
    const { left, top } = container.getBoundingClientRect();
    return parts.map((part) => {
      const box = part.getBoundingClientRect();
      // The press scale of a button is feedback, not a move: compare its centre.
      return part.matches('button')
        ? [box.left + box.width / 2 - left, box.top + box.height / 2 - top]
        : [box.left - left, box.top - top, box.width, box.height];
    });
  };
  const rest = measure();
  let worst = 0;
  let frames = 0;
  let running = true;
  const sample = () => {
    measure().forEach((box, part) =>
      box.forEach((edge, side) => {
        worst = Math.max(worst, Math.abs(edge - rest[part]![side]!));
      }),
    );
    // No scrollbar, no extra tab stop on the table.
    worst = Math.max(
      worst,
      container.scrollWidth - container.clientWidth,
      container.scrollHeight - container.clientHeight,
    );
    frames++;
  };
  const sampling = (async () => {
    while (running) {
      sample();
      await frame();
    }
  })();
  await action();
  running = false;
  await sampling;
  sample();
  await expect(frames).toBeGreaterThan(5);
  await expect(worst).toBeLessThan(0.1);
}

/** Every finite animation in the card is over. */
const settled = (card: HTMLElement) =>
  waitFor(() =>
    expect(
      card
        .getAnimations({ subtree: true })
        .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime)),
    ).toHaveLength(0),
  );

/** A press at the centre of the button lands on the button, not on a value over it. */
async function expectReachable(button: HTMLElement) {
  const box = button.getBoundingClientRect();
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  await expect(button.contains(hit)).toBe(true);
}

const rowHeights = (card: HTMLElement) =>
  [...card.querySelectorAll('tbody tr')].map((row) => row.getBoundingClientRect().height);

const contentsOf = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect();
};

/** Every shown value is one line, and the chip covers the text of a cell fully or not at all. */
async function checkCover(card: HTMLElement) {
  // The last row has no bottom line, which is half a pixel of its height.
  const heights = rowHeights(card);
  await expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(0.5);
  for (const group of card.querySelectorAll<HTMLElement>(`${CHIP}[data-open]`)) {
    const text = group.querySelector<HTMLElement>(TEXT)!;
    const layer = group.querySelector(LAYER)!.getBoundingClientRect();
    const fade = Number.parseFloat(group.style.getPropertyValue('--fade'));
    await expect(layer.height).toBe(group.getBoundingClientRect().height);
    // One line of text, and the area that scrolls is as high as the chip.
    await expect(contentsOf(text).height).toBeLessThan(20);
    await expect(text.offsetHeight).toBe(group.offsetHeight);
    let cell = group.closest('td')!.nextElementSibling;
    let covers = false;
    // The actions cell is never covered.
    for (; cell?.nextElementSibling; cell = cell.nextElementSibling) {
      const { left, right } = contentsOf(cell);
      const covered = right <= layer.right - fade + 0.5;
      covers ||= covered;
      await expect(covered || left >= layer.right).toBe(true);
    }
    if (cell) await expect(layer.right).toBeLessThanOrEqual(cell.getBoundingClientRect().left);
    // The end is soft only where the chip covers a cell or has more text.
    await expect(fade > 0).toBe(covers || text.hasAttribute('data-scrolls'));
    // Scrolled to the end, the last character is in front of the soft end.
    if (text.hasAttribute('data-scrolls')) {
      text.focus();
      await userEvent.keyboard('{End}');
      await expect(text.scrollLeft).toBeGreaterThan(0);
    }
    await expect(contentsOf(text).right).toBeLessThanOrEqual(layer.right - fade);
    if (text.hasAttribute('data-scrolls')) {
      await userEvent.keyboard('{Home}');
      await expect(text.scrollLeft).toBe(0);
    }
  }
}

async function checkReveal(card: HTMLElement) {
  card.scrollIntoView({ block: 'start' });
  const eye = (key: string) =>
    within(card).getByRole('button', { name: new RegExp(`(Show|Hide) the value of ${key}$`) });
  const group = (key: string) => within(card).getByTestId(key);
  const readable = VARIABLES.filter((variable) => variable.value !== null);
  const expectShown = (key: string, shown: boolean) =>
    waitFor(() => expect(group(key).hasAttribute('data-open')).toBe(shown));

  // Neighbours, long, short and multi-line values, and the last row.
  await expectStill(card, async () => {
    for (const { key } of readable) {
      await userEvent.click(eye(key));
      await expectShown(key, true);
    }
    await settled(card);
    for (const { key, value } of readable) {
      await expect(group(key).textContent).toContain(value!.replaceAll('\n', ' '));
      eye(key).scrollIntoView({ block: 'nearest' });
      await expectReachable(eye(key));
      await expectReachable(within(card).getByRole('button', { name: copyName(key) }));
    }
  });
  await checkCover(card);

  // A click during the motion turns it around from where it is.
  const progress = () =>
    Number(getComputedStyle(group('DATABASE_URL')).getPropertyValue('--secret-value-progress'));
  await expectStill(card, async () => {
    const button = eye('DATABASE_URL');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    button.click();
    await expectShown('DATABASE_URL', false);
    const closing = group('DATABASE_URL')
      .getAnimations()
      .find((animation) => (animation as CSSTransition).transitionProperty === '--secret-value-progress');
    if (!reduced) {
      // Hold the motion part way, so the check does not depend on the frame rate.
      await expect(closing).toBeDefined();
      closing!.pause();
      closing!.currentTime = 50;
    }
    const before = progress();
    button.click();
    // React renders the click in a microtask, before the next frame.
    await Promise.resolve();
    const after = progress();
    await expect(group('DATABASE_URL').hasAttribute('data-open')).toBe(true);
    if (!reduced) {
      await expect(before).toBeGreaterThan(0);
      await expect(before).toBeLessThan(1);
      await expect(Math.abs(after - before)).toBeLessThan(0.05);
    }
    await settled(card);
    await expectShown('DATABASE_URL', true);
  });

  // Hiding drops every value from the page once the motion is over.
  await expectStill(card, async () => {
    for (const { key } of readable) await userEvent.click(eye(key));
    await waitFor(() => expect(card.querySelector(LAYER)).toBeNull());
  });
  await expect(card.textContent).not.toContain(DATABASE_URL);

  // The keyboard shows it too. It stays shown for the accessibility scan.
  eye('DATABASE_URL').focus();
  await userEvent.keyboard('{Enter}');
  await expectShown('DATABASE_URL', true);
  await settled(card);
}

/**
 * How far each box can scroll, and whether a scrollbar takes space in it. All
 * writes come before all reads, so a frame costs two layouts and not one per box.
 */
function scrollState(boxes: HTMLElement[]) {
  const before = boxes.map((box) => [box.scrollLeft, box.scrollTop] as const);
  // `scrollHeight` is rounded, and a scrollbar shows for a part of a pixel.
  // So scroll as far as it goes and read where it stopped.
  for (const box of boxes) box.scrollTo(1e6, 1e6);
  const state = boxes.map((box) => [
    box.scrollLeft,
    box.scrollTop,
    box.scrollWidth,
    box.scrollHeight,
    box.offsetWidth - box.clientWidth,
    box.offsetHeight - box.clientHeight,
  ]);
  boxes.forEach((box, index) => box.scrollTo(...before[index]!));
  return JSON.stringify(state);
}

/**
 * Showing the last row and the long values never gives the table, the card or
 * the page something to scroll. A zoom puts the edges on parts of a pixel.
 */
async function checkNoScroll(cards: HTMLElement[]) {
  const page = document.documentElement;
  const buttons = cards.flatMap((card) => [
    ...card.querySelectorAll<HTMLElement>('[aria-label^="Show the value of"]'),
  ]);
  const boxes = [
    page,
    ...cards,
    ...cards.map((card) => card.querySelector<HTMLElement>('[data-slot=table-container]')!),
  ];
  const press = () => {
    for (const button of buttons) button.click();
  };
  const all = (selector: string) =>
    cards.flatMap((card) => [...card.querySelectorAll<HTMLElement>(selector)]);
  for (const zoom of ['1', '1.1']) {
    page.style.zoom = zoom;
    await frame();
    await frame();
    const rest = scrollState(boxes);
    const heights = () => cards.map((card) => rowHeights(card));
    const restHeights = heights();
    const seen = new Set<string>();
    let running = true;
    const sampling = (async () => {
      while (running) {
        seen.add(scrollState(boxes));
        await frame();
      }
    })();
    press();
    await waitFor(() => expect(all(`${CHIP}[data-open]`)).toHaveLength(buttons.length));
    for (const card of cards) await settled(card);
    // A long value scrolls in its chip, only sideways, and moves nothing else.
    for (const text of all(`${TEXT}[data-scrolls]`)) {
      text.scrollTo(1e6, 1e6);
      await expect(text.scrollLeft).toBeGreaterThan(0);
      await expect(text.scrollTop).toBe(0);
      await expect(text.offsetHeight).toBe(text.clientHeight);
    }
    await frame();
    await expect(heights()).toEqual(restHeights);
    press();
    await waitFor(() => expect(all(LAYER)).toHaveLength(0));
    running = false;
    await sampling;
    await expect([...seen]).toEqual([rest]);
  }
  page.style.zoom = '';
}

/** The eye during fast, slow, stopped and failed loads, in the last row. */
async function checkLoading(canvas: ReturnType<typeof within>, card: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const key = 'WORKER_CONCURRENCY';
  const eye = within(card).getByRole('button', { name: new RegExp(`(Show|Hide) the value of ${key}$`) });
  const group = within(card).getByTestId(key);
  const icon = eye.querySelector<SVGElement>('[data-lids]')!;
  const choose = (name: RegExp) => userEvent.click(canvas.getByRole('button', { name }));
  const open = (value: boolean) =>
    waitFor(() => expect(group.hasAttribute('data-open')).toBe(value), { timeout: 3000 });
  let blinks = 0;
  const observer = new MutationObserver(() => {
    if (icon.dataset.lids === 'closed') blinks++;
  });
  observer.observe(icon, { attributeFilter: ['data-lids'] });
  // The text starts unseen each time the chip opens, so it can blur in.
  const starts: number[] = [];
  const opening = new MutationObserver(() => {
    const text = group.querySelector(TEXT);
    if (text && group.hasAttribute('data-open')) starts.push(Number(getComputedStyle(text).opacity));
  });
  opening.observe(group, { attributeFilter: ['data-open'] });
  const landed = async () => {
    await settled(card);
    await expect(icon.dataset.lids).toBe('open');
  };
  const hide = async () => {
    eye.click();
    await waitFor(() => expect(group.querySelector(LAYER)).toBeNull());
  };

  await choose(/^Slow/);
  await expectStill(card, async () => {
    eye.click();
    await waitFor(() => expect(eye).toHaveAttribute('aria-busy', 'true'));
    await waitFor(() => expect(canvas.getAllByRole("status").some((status: HTMLElement) => status.textContent === "Loading")).toBe(true));
    await open(true);
    await landed();
  });
  // A blink starts 150ms after the press and every 700ms after that, so the
  // 1.5s load sees two, or three when the timers drift on a slow runner.
  if (reduced) await expect(blinks).toBe(1);
  else {
    await expect(blinks).toBeGreaterThanOrEqual(2);
    await expect(blinks).toBeLessThanOrEqual(3);
  }
  await expect(icon.hasAttribute('data-struck')).toBe(true);
  await hide();

  // A second press stops the load. The value stays hidden.
  blinks = 0;
  eye.click();
  await waitFor(() => expect(blinks).toBe(1));
  eye.click();
  await waitFor(() => expect(eye).not.toHaveAttribute('aria-busy'));
  await landed();
  await expect(group.hasAttribute('data-open')).toBe(false);

  // The message opens in the place of the value, so nothing moves.
  await choose(/^Fails/);
  await expectStill(card, async () => {
    eye.click();
    await open(true);
    await landed();
  });
  await expect(within(group).getByRole('alert')).toHaveTextContent("Couldn't load the value.");
  await expect(icon.hasAttribute('data-struck')).toBe(false);

  // The next press tries again, here with a load too fast for a blink.
  await choose(/^Fast/);
  blinks = 0;
  eye.click();
  await waitFor(() => expect(group.querySelector(TEXT)).toHaveTextContent(/^8$/));
  await open(true);
  await landed();
  await expect(blinks).toBe(0);
  await hide();
  await expect(starts).toHaveLength(3);
  // The third is the retry: it turns the closing message around from where it is.
  await expect(Math.max(...starts.slice(0, 2))).toBeLessThan(0.2);
  observer.disconnect();
  opening.disconnect();
}

/** Tooltips are on the buttons only. A cut value has none: it scrolls, and Copy gives all of it. */
async function checkTooltips(card: HTMLElement) {
  const tooltip = () => document.querySelector<HTMLElement>('[data-slot=tooltip-content]');
  const hover = async (element: HTMLElement, text: string | RegExp) => {
    await userEvent.hover(element);
    await waitFor(() => expect(tooltip()).toHaveTextContent(text));
    await userEvent.unhover(element);
    await waitFor(() => expect(tooltip()).toBeNull());
  };
  await hover(within(card).getByRole('button', { name: showName('API_URL') }), showName('API_URL'));
  await hover(within(card).getByRole('button', { name: copyName('API_URL') }), copyName('API_URL'));
  await userEvent.click(within(card).getByRole('button', { name: showName('API_URL') }));
  await waitFor(() => expect(within(card).getByTestId('API_URL')).toHaveAttribute('data-state', 'revealed'));
  await hover(within(card).getByRole('button', { name: hideName('API_URL') }), hideName('API_URL'));

  for (const key of ['LOG_LEVEL', 'DATABASE_URL', 'JWT_PUBLIC_KEY']) {
    await userEvent.click(within(card).getByRole('button', { name: showName(key) }));
    await waitFor(() => expect(within(card).getByTestId(key)).toHaveAttribute('data-state', 'revealed'));
  }
  await settled(card);
  // A value that fits takes no focus and has no tooltip: it shows all of itself.
  const fits = within(card).getByTestId('LOG_LEVEL').querySelector<HTMLElement>(TEXT)!;
  await expect(fits).not.toHaveAttribute('tabindex');
  // A cut value takes focus so it can scroll, but opens no tooltip, on focus or on hover.
  for (const key of ['DATABASE_URL', 'JWT_PUBLIC_KEY']) {
    const cut = within(card).getByRole('group', { name: `Value of ${key}` });
    cut.focus();
    await userEvent.hover(cut);
    await new Promise((resolve) => setTimeout(resolve, 600));
    await expect(tooltip()).toBeNull();
    await userEvent.unhover(cut);
    cut.blur();
  }
}

const checkTags = ['!dev', '!autodocs'];

/** Showing values in a table moves no column, row or button, wide and narrow. */
export const InTableNothingMoves: Story = {
  render: () => <TableHarness />,
  tags: checkTags,
  play: async ({ canvas }) => {
    await document.fonts.ready;
    await userEvent.click(canvas.getByRole('button', { name: /^Fast/ }));
    await checkReveal(canvas.getByTestId('wide'));
    await checkReveal(canvas.getByTestId('narrow'));
  },
};

/** Nothing gets a scrollbar, also at a zoom. */
export const InTableNoScrollbar: Story = {
  render: () => <TableHarness />,
  tags: checkTags,
  play: async ({ canvas }) => {
    await document.fonts.ready;
    await userEvent.click(canvas.getByRole('button', { name: /^Fast/ }));
    await checkNoScroll([canvas.getByTestId('wide'), canvas.getByTestId('narrow')]);
  },
};

/** The blinking eye, a stopped load, a failure and a retry. */
export const InTableLoading: Story = {
  render: () => <TableHarness />,
  tags: checkTags,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await document.fonts.ready;
    await checkLoading(canvas, canvas.getByTestId('wide'));
  },
};

/** Tooltips on the buttons, none on a cut value. */
export const InTableTooltips: Story = {
  render: () => <TableHarness />,
  tags: checkTags,
  play: async ({ canvas }) => {
    await document.fonts.ready;
    await userEvent.click(canvas.getByRole('button', { name: /^Fast/ }));
    // In the narrow table a long value always scrolls, whatever the font.
    await checkTooltips(canvas.getByTestId('narrow'));
  },
};

/** Copy of a shown value that the chip cuts gives all of it, line breaks too. */
export const InTableCopyGivesFullValue: Story = {
  render: () => <TableHarness />,
  tags: checkTags,
  beforeEach: () => {
    copied.length = 0;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          copied.push(text);
        },
        write: async (items: ClipboardItem[]) => {
          const blob = await items[0]?.getType('text/plain');
          if (blob) copied.push(await blob.text());
        },
      },
    });
    return () => {
      Reflect.deleteProperty(navigator, 'clipboard');
    };
  },
  play: async ({ canvas }) => {
    await document.fonts.ready;
    await userEvent.click(canvas.getByRole('button', { name: /^Fast/ }));
    const card = canvas.getByTestId('wide');
    const key = 'JWT_PUBLIC_KEY';
    const value = VARIABLES.find((variable) => variable.key === key)!.value!;
    await userEvent.click(within(card).getByRole('button', { name: showName(key) }));
    await waitFor(() =>
      expect(within(card).getByTestId(key).querySelector(TEXT)).toHaveAttribute('data-scrolls'),
    );
    await userEvent.click(within(card).getByRole('button', { name: copyName(key) }));
    await waitFor(() => expect(copied).toEqual([value]));
  },
};
