import type { Meta, StoryObj } from '@storybook/react';
import { EllipsisIcon, LockIcon } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Badge } from '../../src/components/atoms/badge.tsx';
import { Button } from '../../src/components/atoms/button.tsx';
import { Card, CardTable } from '../../src/components/atoms/card.tsx';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../src/components/atoms/table.tsx';
import { ToggleGroup, ToggleGroupItem } from '../../src/components/atoms/toggle-group.tsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../src/components/atoms/tooltip.tsx';
import { cn } from '../../src/lib/utils.ts';
import { SecretValueMockup } from './secret-value-reveal.tsx';

// Mockup for OSS-1493: how SecretValue shows a value in a table without moving
// a column. Delete this folder when it is built into SecretValue.

const meta = {
  title: 'Mockups/SecretValue reveal',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Variable {
  key: string;
  /** `null`: a secret that nobody can read back. */
  value: string | null;
  usedBy: string;
  updated: string;
  badge?: string;
}

const DATABASE_URL =
  'postgres://shop_app:correct-horse-battery@db-primary.eu-central.mirabel.internal:5432/shop?sslmode=verify-full&pool=20';

const VARIABLES: Variable[] = [
  {
    key: 'API_URL',
    value: 'https://api.mirabel-ceramics.example/shop-api',
    usedBy: 'Build & Runtime',
    updated: '12 minutes ago',
  },
  { key: 'DATABASE_URL', value: DATABASE_URL, usedBy: 'Runtime only', updated: '3 hours ago' },
  {
    key: 'JWT_PUBLIC_KEY',
    value:
      '-----BEGIN PUBLIC KEY-----\nMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEexample0mirabel0ceramics0key\nexample0only0not0a0real0key0example0only0not0a0real0key==\n-----END PUBLIC KEY-----',
    usedBy: 'Runtime only',
    updated: '2 days ago',
  },
  { key: 'LOG_LEVEL', value: 'info', usedBy: 'Runtime only', updated: '2 days ago' },
  { key: 'PAYMENT_WEBHOOK_SECRET', value: null, usedBy: 'Runtime only', updated: '5 days ago' },
  {
    key: 'STOREFRONT_TOKEN',
    value: 'example-7c1e4b90d2f84a6f9be35d21c8a07f64',
    usedBy: 'Build & Runtime',
    updated: '3 weeks ago',
  },
  {
    key: 'VENDURE_LICENSE_KEY',
    value: 'example-license-mirabel-ceramics-2026',
    usedBy: 'Runtime only',
    updated: '2 months ago',
    badge: 'Vendure Platform',
  },
  {
    key: 'WORKER_CONCURRENCY',
    value: '8',
    usedBy: 'Runtime only',
    updated: '2 months ago',
  },
];

const LOADS = {
  typical: { label: 'Typical load (400 ms)', ms: 400 },
  fast: { label: 'Fast (50 ms)', ms: 50 },
  slow: { label: 'Slow (1.5 s)', ms: 1500 },
  fails: { label: 'Fails', ms: 600 },
} as const;
type Load = keyof typeof LOADS;

/** The server returns a value only on request. */
const load = (value: string, kind: Load) => () =>
  new Promise<string>((resolve, reject) =>
    setTimeout(
      () => (kind === 'fails' ? reject(new Error('Forbidden')) : resolve(value)),
      LOADS[kind].ms,
    ),
  );

/** The name of a variable. A name that is cut shows in full in a tooltip, also on focus. */
function KeyName({ name }: { name: string }) {
  const text = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const element = text.current;
    if (!element) return;
    const measure = () => setCut(element.scrollWidth > element.clientWidth + 0.5);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <Tooltip disabled={!cut}>
      <TooltipTrigger
        render={
          <span
            ref={text}
            tabIndex={cut ? 0 : undefined}
            className="min-w-0 truncate rounded-md text-style-code font-medium outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
          />
        }
      >
        {name}
      </TooltipTrigger>
      <TooltipContent className="font-mono break-all">{name}</TooltipContent>
    </Tooltip>
  );
}

/**
 * The key column is as wide as its longest key with its badge, from 160px to
 * 288px, and 24px of space after it. The value column takes the rest.
 */
const KEY_CLASS = 'flex h-6 w-max min-w-40 max-w-72 items-center gap-2';
const KEY_SPACE = 'pe-6';

function VariablesTable({
  variables = VARIABLES,
  layout,
  loads = 'typical',
  width,
  testId,
}: {
  variables?: Variable[];
  layout: 'wide' | 'narrow';
  loads?: Load;
  width: string;
  testId: string;
}) {
  const valueOf = ({ key, value }: Variable) =>
    value === null ? (
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        Secret
        <LockIcon aria-hidden className="size-3.5" />
      </span>
    ) : (
      <SecretValueMockup name={key} loadValue={load(value, loads)} />
    );
  const actionsOf = ({ key }: Variable) => (
    <TableCell data-cell="actions" className="w-12 text-end">
      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${key}`}>
        <EllipsisIcon />
      </Button>
    </TableCell>
  );
  const keyOf = ({ key, badge }: Variable) => (
    <span data-key className={KEY_CLASS}>
      <KeyName name={key} />
      {badge ? <Badge className="shrink-0">{badge}</Badge> : null}
    </span>
  );

  if (layout === 'narrow') {
    // Below 960px the value has its own line under the key.
    return (
      <Card className={width} data-testid={testId}>
        <CardTable>
          <Table>
            <TableBody>
              {variables.map((variable) => (
                <TableRow key={variable.key} className="[&>td]:align-top">
                  <TableCell className="w-full">
                    <div className="flex flex-col items-start gap-1.5 py-1">
                      {keyOf(variable)}
                      <span className="flex h-6 items-center">{valueOf(variable)}</span>
                      <span className="text-foreground-secondary text-xs">
                        {variable.usedBy} · Updated {variable.updated}
                      </span>
                    </div>
                  </TableCell>
                  {actionsOf(variable)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardTable>
      </Card>
    );
  }

  return (
    <Card className={width} data-testid={testId}>
      <CardTable>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={KEY_SPACE}>Key</TableHead>
              <TableHead className="w-full">Value</TableHead>
              <TableHead>
                <span className="inline-block w-36">Used by</span>
              </TableHead>
              <TableHead>
                <span className="inline-block w-32">Updated</span>
              </TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {variables.map((variable) => (
              <TableRow key={variable.key}>
                <TableCell className={KEY_SPACE}>{keyOf(variable)}</TableCell>
                <TableCell>{valueOf(variable)}</TableCell>
                <TableCell className="text-foreground-secondary">{variable.usedBy}</TableCell>
                <TableCell className="text-foreground-secondary">{variable.updated}</TableCell>
                {actionsOf(variable)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardTable>
    </Card>
  );
}

const note = 'max-w-[80ch] text-sm text-foreground-secondary';

function Mockup() {
  const [loads, setLoads] = useState<Load>('typical');
  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">E. Fade edge, opens right</h2>
        <p className={note}>
          A value is always one line. If it fits in its column, the chip is as long as the value. If
          not, the chip covers the next cells and its end fades out.
        </p>
        <p className={note}>
          A value that is still too long scrolls sideways in the chip: swipe, or focus it and use
          the arrow keys. Copy gives the full value.
        </p>
      </header>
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
      <VariablesTable layout="wide" loads={loads} width="w-[1328px]" testId="wide" />
      <VariablesTable layout="narrow" loads={loads} width="w-[420px]" testId="narrow" />
    </section>
  );
}

export const FadeEdgeOpensRight: Story = { render: () => <Mockup /> };

const pick = (...keys: string[]) => VARIABLES.filter(({ key }) => keys.includes(key));
const LONG_KEY: Variable = {
  key: 'STOREFRONT_CHECKOUT_PAYMENT_PROVIDER_WEBHOOK_SIGNING_KEY',
  value: 'example-signing-key-mirabel-ceramics',
  usedBy: 'Build & Runtime',
  updated: '59 minutes ago',
};
const KEY_TABLES = [
  {
    id: 'short',
    title: 'Only short keys: the column has its minimum width, 160px.',
    variables: pick('API_URL', 'LOG_LEVEL'),
    width: 'w-[1328px]',
  },
  {
    id: 'badge',
    title: 'A key with a badge: the column is as wide as both, and 24px of space.',
    variables: pick('LOG_LEVEL', 'VENDURE_LICENSE_KEY', 'DATABASE_URL'),
    width: 'w-[1328px]',
  },
  {
    id: 'long',
    title: 'One very long key: it is cut at 288px. Hover or focus it to read all of it.',
    variables: [LONG_KEY, { ...LONG_KEY, key: `${LONG_KEY.key}_2`, badge: 'Vendure Platform' }, ...pick('LOG_LEVEL', 'JWT_PUBLIC_KEY')],
    width: 'w-[1328px]',
  },
  {
    id: 'tight',
    title: 'The same at 960px, the narrowest table with columns.',
    variables: [LONG_KEY, ...pick('LOG_LEVEL', 'API_URL', 'JWT_PUBLIC_KEY')],
    width: 'w-[960px]',
  },
];

export const KeyColumn: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      {KEY_TABLES.map(({ id, title, variables, width }) => (
        <section key={id} className="flex flex-col gap-3">
          <p className={note}>{title}</p>
          <VariablesTable layout="wide" variables={variables} width={width} testId={id} />
        </section>
      ))}
    </div>
  ),
};

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Runs `action` and checks on every frame that nothing but the value moves. */
async function expectStill(card: HTMLElement, action: () => Promise<void>) {
  const container = card.querySelector<HTMLElement>('[data-slot=table-container]')!;
  const parts = [...card.querySelectorAll('th, td, tr, [data-reveal], [data-reveal] button')];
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

async function checkReveal(card: HTMLElement) {
  card.scrollIntoView({ block: 'start' });
  const eye = (key: string) =>
    within(card).getByRole('button', { name: new RegExp(`(Show|Hide) the value of ${key}$`) });
  const group = (key: string) => eye(key).closest<HTMLElement>('[data-reveal]')!;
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
      await expectReachable(
        within(card).getByRole('button', { name: `Copy the value of ${key}` }),
      );
    }
  });
  await checkCover(card);

  // A click during the motion turns it around from where it is.
  const progress = () => Number(getComputedStyle(group('DATABASE_URL')).getPropertyValue('--p'));
  await expectStill(card, async () => {
    const button = eye('DATABASE_URL');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    button.click();
    await expectShown('DATABASE_URL', false);
    const closing = group('DATABASE_URL')
      .getAnimations()
      .find((animation) => (animation as CSSTransition).transitionProperty === '--p');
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
    await waitFor(() => expect(card.querySelector('.reveal-layer')).toBeNull());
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
 * the page something to scroll. A zoom puts the edges on parts of a pixel, which
 * is where a halo once reached past the last row.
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
  const within = (selector: string) =>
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
    await waitFor(() => expect(within('[data-open]')).toHaveLength(buttons.length));
    for (const card of cards) await settled(card);
    // A long value scrolls in its chip, only sideways, and moves nothing else.
    for (const text of within('.reveal-text[data-scrolls]')) {
      text.scrollTo(1e6, 1e6);
      await expect(text.scrollLeft).toBeGreaterThan(0);
      await expect(text.scrollTop).toBe(0);
      await expect(text.offsetHeight).toBe(text.clientHeight);
    }
    await frame();
    await expect(heights()).toEqual(restHeights);
    press();
    await waitFor(() => expect(within('.reveal-layer')).toHaveLength(0));
    running = false;
    await sampling;
    await expect([...seen]).toEqual([rest]);
  }
  page.style.zoom = '';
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
  for (const group of card.querySelectorAll<HTMLElement>('[data-reveal][data-open]')) {
    const text = group.querySelector<HTMLElement>('.reveal-text')!;
    const layer = group.querySelector('.reveal-layer')!.getBoundingClientRect();
    const fade = Number.parseFloat(group.style.getPropertyValue('--fade'));
    await expect(layer.height).toBe(group.getBoundingClientRect().height);
    // One line of text, and the area that scrolls is as high as the chip.
    await expect(contentsOf(text).height).toBeLessThan(20);
    await expect(text.offsetHeight).toBe(group.offsetHeight);
    let cell = group.closest('td')!.nextElementSibling;
    let covers = false;
    for (; cell; cell = cell.nextElementSibling) {
      const { left, right } = contentsOf(cell);
      const covered = right <= layer.right - fade + 0.5;
      covers ||= covered;
      await expect(covered || left >= layer.right).toBe(true);
    }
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

/** The eye during fast, slow, cancelled and failed loads, in the last row. */
async function checkLoading(canvas: ReturnType<typeof within>, card: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const key = 'WORKER_CONCURRENCY';
  const eye = within(card).getByRole('button', { name: new RegExp(`(Show|Hide) the value of ${key}$`) });
  const group = eye.closest<HTMLElement>('[data-reveal]')!;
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
    const text = group.querySelector('.reveal-text');
    if (text && group.hasAttribute('data-open')) starts.push(Number(getComputedStyle(text).opacity));
  });
  opening.observe(group, { attributeFilter: ['data-open'] });
  const landed = async () => {
    await settled(card);
    await expect(icon.dataset.lids).toBe('open');
    await expect(getComputedStyle(icon.querySelector('.blink-lids')!).transform).toMatch(
      /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/,
    );
  };
  const hide = async () => {
    eye.click();
    await waitFor(() => expect(group.querySelector('.reveal-layer')).toBeNull());
  };

  await choose(/^Slow/);
  await expectStill(card, async () => {
    eye.click();
    await waitFor(() => expect(eye).toHaveAttribute('aria-busy', 'true'));
    await open(true);
    await landed();
  });
  await expect(blinks).toBe(reduced ? 1 : 2);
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
  await waitFor(() => expect(group.querySelector('code.reveal-text')).toHaveTextContent(/^8$/));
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

const checkTags = ['!dev', '!autodocs'];

/** The checks run in stories of their own, so opening the mockup does not play them. */
const revealCheck = (layout: 'wide' | 'narrow'): Story => ({
  ...FadeEdgeOpensRight,
  tags: checkTags,
  play: async ({ canvas }) => {
    await document.fonts.ready;
    await userEvent.click(canvas.getByRole('button', { name: /^Fast/ }));
    await checkReveal(canvas.getByTestId(layout));
  },
});
export const RevealCheck = revealCheck('wide');
export const RevealNarrowCheck = revealCheck('narrow');

export const NoScrollbarCheck: Story = {
  ...FadeEdgeOpensRight,
  tags: checkTags,
  play: async ({ canvas }) => {
    await document.fonts.ready;
    await userEvent.click(canvas.getByRole('button', { name: /^Fast/ }));
    await checkNoScroll([canvas.getByTestId('wide'), canvas.getByTestId('narrow')]);
  },
};

export const LoadingCheck: Story = {
  ...FadeEdgeOpensRight,
  tags: checkTags,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await document.fonts.ready;
    await checkLoading(canvas, canvas.getByTestId('wide'));
  },
};

export const KeyColumnCheck: Story = {
  ...KeyColumn,
  tags: checkTags,
  play: async ({ canvas }) => {
    await document.fonts.ready;
    const key = (id: string, row = 0) =>
      canvas.getByTestId(id).querySelectorAll<HTMLElement>('[data-key]')[row]!;
    await expect(key('short').offsetWidth).toBe(160);
    await expect(key('long').offsetWidth).toBe(288);
    await expect(key('badge', 2).offsetWidth).toBeLessThanOrEqual(288);
    const cards = KEY_TABLES.map(({ id }) => canvas.getByTestId(id));
    await checkNoScroll(cards);
    for (const card of cards) {
      for (const button of card.querySelectorAll<HTMLElement>('[aria-label^="Show the value of"]')) {
        button.click();
      }
      await waitFor(() => expect(card.querySelector('[data-reveal]:not([data-open])')).toBeNull());
      await settled(card);
      await checkCover(card);
    }
    // The full key is there on focus.
    const cut = key('long').querySelector<HTMLElement>('[tabindex="0"]')!;
    cut.focus();
    await waitFor(() =>
      expect(document.querySelector('[data-slot=tooltip-content]')).toHaveTextContent(LONG_KEY.key),
    );
  },
};
