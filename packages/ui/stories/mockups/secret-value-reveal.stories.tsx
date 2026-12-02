import type { Meta, StoryObj } from '@storybook/react';
import { EllipsisIcon, LockIcon } from 'lucide-react';
import { useState } from 'react';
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
import {
  type RevealLayout,
  type RevealVariant,
  SecretValueMockup,
} from './secret-value-reveal.tsx';

// Mockups for OSS-1493: how SecretValue shows a value in a table without moving
// a column. Delete this folder when the chosen one is built into SecretValue.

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

/** The server returns a value only on request. Without `kind`, one row is slower than the others. */
const load = (key: string, value: string, kind?: Load) => () =>
  new Promise<string>((resolve, reject) =>
    setTimeout(
      () => (kind === 'fails' ? reject(new Error('Forbidden')) : resolve(value)),
      kind ? LOADS[kind].ms : key === 'STOREFRONT_TOKEN' ? 600 : 120,
    ),
  );

function VariablesTable({
  variant,
  layout,
  shown,
  loads,
}: {
  variant: RevealVariant;
  layout: RevealLayout;
  loads?: Load;
  /** The keys whose values are shown at first. */
  shown?: string[];
}) {
  const valueOf = ({ key, value }: Variable) =>
    value === null ? (
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        Secret
        <LockIcon aria-hidden className="size-3.5" />
      </span>
    ) : (
      <SecretValueMockup
        variant={variant}
        layout={layout}
        name={key}
        loadValue={load(key, value, loads)}
        defaultValue={shown?.includes(key) ? value : null}
      />
    );
  const actionsOf = ({ key }: Variable) => (
    <TableCell data-cell="actions" className="w-12 text-end">
      <span data-dim="control" className="inline-flex">
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${key}`}>
          <EllipsisIcon />
        </Button>
      </span>
    </TableCell>
  );
  const keyOf = ({ key, badge }: Variable) => (
    <span data-key className="inline-flex items-center gap-2">
      <span className="text-style-code font-medium">{key}</span>
      {badge ? <Badge>{badge}</Badge> : null}
    </span>
  );

  if (layout === 'narrow') {
    // Below 960px the value has its own line under the key.
    return (
      <Card className="w-[420px]" data-testid={`${variant}-narrow`}>
        <CardTable>
          <Table>
            <TableBody>
              {VARIABLES.map((variable) => (
                <TableRow key={variable.key} className="[&>td]:align-top">
                  <TableCell className="w-full">
                    <div className="flex flex-col items-start gap-1.5 py-1">
                      {keyOf(variable)}
                      {valueOf(variable)}
                      <span data-dim className="text-foreground-secondary text-xs">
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
    <Card className="w-[1328px]" data-testid={`${variant}-wide`}>
      <CardTable>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-full">Key</TableHead>
              <TableHead>
                <span className="inline-block w-44">Value</span>
              </TableHead>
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
            {VARIABLES.map((variable) => (
              <TableRow key={variable.key}>
                <TableCell>{keyOf(variable)}</TableCell>
                <TableCell>{valueOf(variable)}</TableCell>
                <TableCell>
                  <span data-dim className="text-foreground-secondary inline-block">
                    {variable.usedBy}
                  </span>
                </TableCell>
                <TableCell>
                  <span data-dim className="text-foreground-secondary inline-block">
                    {variable.updated}
                  </span>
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

const MOCKUPS: Record<RevealVariant, { title: string; layout: string; motion: string; long: string }> = {
  e: {
    title: 'E. Fade edge, opens right',
    layout:
      'The chip gets longer over the next cells and its far end fades out. The buttons are at the front of the chip, so they keep their place.',
    motion:
      'The dots blur into the text while the chip grows. While the value loads, the eye blinks.',
    long: 'Two lines up to the actions, then an ellipsis. Copy always gives the full value.',
  },
  a: {
    title: 'A. Fade edge',
    layout:
      'The value opens towards the key, into the free part of the row. Its far edge fades out. The buttons keep their place after the value.',
    motion: 'A soft edge sweeps from the buttons and turns the dots into text.',
    long: 'One line up to the key, then an ellipsis.',
  },
  b: {
    title: 'B. Blur halo',
    layout:
      'The chip gets longer over the next cells. A soft blur around it hides the cut words. The buttons are at the front of the chip, so they keep their place.',
    motion: 'The dots blur into the text while the chip grows.',
    long: 'Two lines up to the actions, then it scrolls.',
  },
  c: {
    title: 'C. Row focus',
    layout:
      'The chip gets longer over the next cells, and the rest of the row blurs and steps back. The key stays sharp. The buttons are at the front of the chip.',
    motion: 'The dots run out to the full length, then each dot becomes its character.',
    long: 'One line up to the actions, then it scrolls sideways.',
  },
  d: {
    title: 'D. Lifted pill',
    layout:
      'The value lifts into a floating pill over the rows below. The buttons stay outside it, after the value. Escape or a click outside closes it.',
    motion: 'The pill grows out of the dots. The dots leave upwards and the text comes in from below.',
    long: 'Wraps up to six lines (three in a narrow table), then it scrolls.',
  },
};

function Section({ variant, layout, shown }: { variant: RevealVariant; layout?: RevealLayout; shown?: string[] }) {
  const { title, layout: place, motion, long } = MOCKUPS[variant];
  const [chosen, setChosen] = useState<Load>('typical');
  const loads = variant === 'e' ? chosen : undefined;
  return (
    <section className="flex flex-col gap-4">
      <header className="flex max-w-[80ch] flex-col gap-1 text-sm">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-foreground-secondary">{place}</p>
        <p className="text-foreground-secondary">Motion: {motion}</p>
        <p className="text-foreground-secondary">Long value: {long}</p>
      </header>
      {loads ? (
        <ToggleGroup
          aria-label="Simulated load"
          variant="outline"
          value={[loads]}
          onValueChange={(value) => {
            const next = value[0] as Load | undefined;
            if (next) setChosen(next);
          }}
        >
          {Object.entries(LOADS).map(([key, { label }]) => (
            <ToggleGroupItem key={key} value={key}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ) : null}
      {layout !== 'narrow' ? <VariablesTable variant={variant} layout="wide" shown={shown} loads={loads} /> : null}
      {layout !== 'wide' ? <VariablesTable variant={variant} layout="narrow" shown={shown} loads={loads} /> : null}
    </section>
  );
}

const VARIANTS = ['e', 'a', 'b', 'c', 'd'] as const;

/** E first, then the earlier four, at the 1440 layout. Two values are already shown; click any eye. */
export const Overview: Story = {
  render: () => (
    <div className="flex flex-col gap-14">
      {VARIANTS.map((variant) => (
        <Section key={variant} variant={variant} layout="wide" shown={['API_URL', 'DATABASE_URL']} />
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
      await expect(group(key).textContent).toContain(value);
      eye(key).scrollIntoView({ block: 'nearest' });
      await expectReachable(eye(key));
      await expectReachable(
        within(card).getByRole('button', { name: `Copy the value of ${key}` }),
      );
    }
  });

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
 * Showing the last row and the widest values never gives the table, the card or
 * the page something to scroll. A zoom puts the edges on parts of a pixel, which
 * is where a halo once reached past the last row.
 */
async function checkNoScroll(cards: HTMLElement[]) {
  const page = document.documentElement;
  const keys = ['WORKER_CONCURRENCY', 'DATABASE_URL', 'JWT_PUBLIC_KEY', 'VENDURE_LICENSE_KEY'];
  const buttons = cards.flatMap((card) =>
    keys.map((key) => card.querySelector<HTMLElement>(`[aria-label="Show the value of ${key}"]`)!),
  );
  const boxes = [
    page,
    ...cards,
    ...cards.map((card) => card.querySelector<HTMLElement>('[data-slot=table-container]')!),
  ];
  const press = () => {
    for (const button of buttons) button.click();
  };
  const open = () => cards.flatMap((card) => [...card.querySelectorAll('[data-open]')]).length;
  for (const zoom of ['1', '1.1']) {
    page.style.zoom = zoom;
    await frame();
    await frame();
    const rest = scrollState(boxes);
    const seen = new Set<string>();
    let running = true;
    const sampling = (async () => {
      while (running) {
        seen.add(scrollState(boxes));
        await frame();
      }
    })();
    press();
    await waitFor(() => expect(open()).toBe(cards.length * keys.length));
    for (const card of cards) await settled(card);
    press();
    await waitFor(() =>
      expect(cards.some((card) => card.querySelector('.reveal-layer'))).toBe(false),
    );
    running = false;
    await sampling;
    await expect([...seen]).toEqual([rest]);
  }
  page.style.zoom = '';
}

/** The eye of E during fast, slow, cancelled and failed loads, in the last row. */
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

const mockupStory = (variant: RevealVariant): Story => ({
  render: () => <Section variant={variant} />,
});

export const FadeEdgeOpensRight = mockupStory('e');
export const FadeEdge = mockupStory('a');
export const BlurHalo = mockupStory('b');
export const RowFocus = mockupStory('c');
export const LiftedPill = mockupStory('d');

/** The checks run in stories of their own, so opening a mockup does not play them. */
const checkStory = (variant: RevealVariant): Story => ({
  ...mockupStory(variant),
  tags: ['!dev', '!autodocs'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await document.fonts.ready;
    if (variant === 'e') await userEvent.click(canvas.getByRole('button', { name: /^Fast/ }));
    for (const layout of ['wide', 'narrow']) {
      await checkReveal(canvas.getByTestId(`${variant}-${layout}`));
    }
    canvasElement.ownerDocument.defaultView?.scrollTo(0, 0);
  },
});

export const FadeEdgeOpensRightCheck = checkStory('e');
export const FadeEdgeCheck = checkStory('a');
export const BlurHaloCheck = checkStory('b');
export const RowFocusCheck = checkStory('c');
export const LiftedPillCheck = checkStory('d');

const noScrollStory = (layout: RevealLayout): Story => ({
  tags: ['!dev', '!autodocs'],
  render: () => (
    <div className="flex flex-col gap-14">
      {VARIANTS.map((variant) => (
        <Section key={variant} variant={variant} layout={layout} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await document.fonts.ready;
    await checkNoScroll(VARIANTS.map((variant) => canvas.getByTestId(`${variant}-${layout}`)));
  },
});

export const NoScrollbarCheck = noScrollStory('wide');
export const NoScrollbarNarrowCheck = noScrollStory('narrow');

export const LoadingCheck: Story = {
  ...mockupStory('e'),
  tags: ['!dev', '!autodocs'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await document.fonts.ready;
    await checkLoading(canvas, canvas.getByTestId('e-wide'));
  },
};
