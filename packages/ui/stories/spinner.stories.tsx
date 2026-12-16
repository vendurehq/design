import type { Meta, StoryObj } from '@storybook/react';
import { EllipsisIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../src/components/atoms/dropdown-menu.tsx';
import { RefreshIcon, Spinner } from '../src/components/atoms/spinner.tsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '../src/components/atoms/tooltip.tsx';

const meta = {
  title: 'Atoms/General/Spinner',
  component: Spinner,
  subcomponents: { RefreshIcon },
  tags: ['autodocs'],
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const Default: Story = {
  render: () => <Spinner />,
  play: async ({ canvasElement }) => {
    const spinner = within(canvasElement).getByRole('status', { name: 'Loading' });
    expect(spinner.getAttribute('class')).toContain('lucide-loader-circle');
    expect(getComputedStyle(spinner).width).toBe('16px');
    if (!reducedMotion()) expect(getComputedStyle(spinner).animationDuration).toBe('1s');
  },
};

type ControlProps = { refreshing: boolean; onRefresh?: () => void };

/** A toolbar button with an icon only. Its tooltip gives the same name. */
function ToolbarRefresh({ refreshing, onRefresh }: ControlProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Refresh orders"
            aria-busy={refreshing}
            disabled={refreshing}
            focusableWhenDisabled
            onClick={onRefresh}
          />
        }
      >
        <RefreshIcon spinning={refreshing} />
      </TooltipTrigger>
      <TooltipContent>Refresh orders</TooltipContent>
    </Tooltip>
  );
}

/** A page action, named by its label. */
function PageRefresh({ refreshing, onRefresh }: ControlProps) {
  return (
    <Button
      variant="outline"
      aria-busy={refreshing}
      disabled={refreshing}
      focusableWhenDisabled
      onClick={onRefresh}
    >
      <RefreshIcon spinning={refreshing} />
      Refresh
    </Button>
  );
}

/** An item of a list settings menu. The menu stays open while the list reloads. */
function MenuRefresh({ refreshing, onRefresh, open }: ControlProps & { open?: boolean }) {
  return (
    <DropdownMenu modal={false} open={open}>
      <DropdownMenuTrigger
        render={<Button variant="outline" size="icon" aria-label="List settings" />}
      >
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem closeOnClick={false} aria-busy={refreshing} onClick={onRefresh}>
          <RefreshIcon spinning={refreshing} />
          Refresh list
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Where an icon is drawn: its box without the rotation, and what is in it. */
function placement(icon: Element) {
  const control = icon.closest('button, [role=menuitem]') as HTMLElement;
  const box = control.getBoundingClientRect();
  const turned = icon.getBoundingClientRect();
  const style = getComputedStyle(icon);
  const round = (value: number) => Math.round(value * 10) / 10;
  return {
    width: style.width,
    height: style.height,
    opacity: style.opacity,
    strokeWidth: style.strokeWidth,
    // A turn keeps the centre where it is.
    x: round(turned.x + turned.width / 2 - box.x),
    y: round(turned.y + turned.height / 2 - box.y),
    control: [round(box.width), round(box.height)],
    glyph: icon.innerHTML,
  };
}

const iconIn = (control: HTMLElement) =>
  control.querySelector('[data-slot=refresh-icon]') as SVGSVGElement;
const turns = (icon: Element) => getComputedStyle(icon).animationName !== 'none';

/** The angle the icon is drawn at, in degrees. */
function rotation(icon: Element) {
  const { transform } = getComputedStyle(icon);
  const { a, b } = new DOMMatrix(transform === 'none' ? undefined : transform);
  return (Math.atan2(b, a) * 180) / Math.PI;
}

const states = [
  { label: 'Idle', refreshing: false },
  { label: 'Refreshing', refreshing: true },
  { label: 'Done', refreshing: false },
];

/**
 * A refresh control keeps its icon. Give it `RefreshIcon`, set `spinning` while
 * the reload runs, and put `aria-busy` on the control. The icon is the same in
 * every state: same shape, size, strength and place. Only the turn says that
 * the reload runs.
 */
export const RefreshStates: Story = {
  // The open menus sit in a portal: on the docs page the story gets its own frame.
  parameters: { docs: { story: { inline: false, height: '260px' } } },
  render: () => (
    // Stacked on a small screen, with room under each trigger for its open menu.
    <div className="grid w-full max-w-[860px] content-start gap-x-8 gap-y-16 p-4 pb-16 min-[892px]:h-60 min-[892px]:grid-cols-3 min-[892px]:pb-4">
      {states.map(({ label, refreshing }) => (
        <section key={label} aria-label={label} className="flex flex-col items-start gap-4">
          <h3 className="text-style-card-title">{label}</h3>
          <div className="flex items-center gap-3">
            <PageRefresh refreshing={refreshing} />
            <ToolbarRefresh refreshing={refreshing} />
          </div>
          <MenuRefresh refreshing={refreshing} open />
        </section>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await waitFor(() =>
      expect(body.getAllByRole('menuitem', { name: 'Refresh list' })).toHaveLength(3),
    );
    const rows = [
      body.getAllByRole('button', { name: 'Refresh' }),
      body.getAllByRole('button', { name: 'Refresh orders' }),
      body.getAllByRole('menuitem', { name: 'Refresh list' }),
    ];
    for (const controls of rows) {
      const [idle, busy, done] = controls.map(iconIn);
      if (!idle || !busy || !done) throw new Error('Expected one control per state');
      await waitFor(() => expect(placement(busy)).toEqual(placement(idle)));
      expect(placement(done)).toEqual(placement(idle));
      expect(controls.map((control) => control.getAttribute('aria-busy'))).toEqual([
        'false',
        'true',
        'false',
      ]);
      expect([idle, busy, done].map(turns)).toEqual([false, !reducedMotion(), false]);
      if (reducedMotion()) continue;
      const style = getComputedStyle(busy);
      expect(style.animationDuration).toBe('0.7s');
      expect(style.animationTimingFunction).toBe('linear');
      expect(style.animationIterationCount).toBe('infinite');
    }
    expect(body.queryByRole('status')).toBeNull();
  },
};

const RELOAD_MS = 1600;

const orderCount = (reloads: number) =>
  reloads === 0 ? '24 orders' : `24 orders, refreshed ${reloads}×`;

function RefreshableOrders() {
  const [refreshing, setRefreshing] = useState(false);
  const [reloads, setReloads] = useState(0);
  useEffect(() => {
    if (!refreshing) return;
    const timer = setTimeout(() => {
      setRefreshing(false);
      setReloads((count) => count + 1);
    }, RELOAD_MS);
    return () => clearTimeout(timer);
  }, [refreshing]);
  const control = { refreshing, onRefresh: () => setRefreshing(true) };
  return (
    <div className="flex h-40 w-full max-w-[480px] flex-col items-start gap-3 p-4 sm:flex-row sm:justify-between">
      <div>
        <h3 className="text-style-card-title">Orders</h3>
        <p role="status" className="text-style-caption text-muted-foreground">
          {refreshing ? 'Refreshing orders' : orderCount(reloads)}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <PageRefresh {...control} />
        <ToolbarRefresh {...control} />
        <MenuRefresh {...control} />
      </div>
    </div>
  );
}

/**
 * Press a control to reload for 1.6 seconds. The control is free as soon as the
 * reload ends. The icon finishes the turn it is in, so it never jumps back.
 *
 * `aria-busy` alone is not always spoken. Where the reload needs an
 * announcement, use one status text outside the controls, like the line under
 * the title here, in the language of the app. The icon stays silent, so nothing
 * is announced twice and no control changes its name.
 */
export const RefreshInteraction: Story = {
  render: () => <RefreshableOrders />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: 'Refresh' });
    const icon = iconIn(button);
    const atRest = placement(icon);
    const animation = () =>
      icon
        .getAnimations()
        .find((item) => item instanceof CSSAnimation && item.animationName === 'spin') as Animation;

    // One live region, outside the controls, says what happens.
    const status = canvas.getByRole('status');
    expect(status).toHaveTextContent('24 orders');

    button.focus();
    await userEvent.keyboard('{Enter}');
    expect(canvas.getAllByRole('status')).toEqual([status]);
    expect(status).toHaveTextContent('Refreshing orders');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAccessibleName('Refresh');
    expect(button).toHaveFocus();
    expect(iconIn(button)).toBe(icon);
    expect(turns(icon)).toBe(!reducedMotion());

    await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'false'), { timeout: 3000 });
    expect(canvas.getByText('24 orders, refreshed 1×')).toBeVisible();
    // The control is free while the icon finishes its turn.
    expect(button).not.toHaveAttribute('aria-disabled', 'true');
    if (!reducedMotion()) {
      // 1.6s is 2.3 turns: the third turn is still under way.
      expect(turns(icon)).toBe(true);

      // A reload that starts in this last turn carries on from the same angle.
      const running = animation();
      const angle = Number(running.currentTime);
      await userEvent.keyboard('{Enter}');
      expect(animation()).toBe(running);
      expect(Number(running.currentTime)).toBeGreaterThanOrEqual(angle);
      // Another animation on the icon runs while the reload ends.
      const other = icon.animate([{ opacity: 1 }, { opacity: 0.5 }], {
        duration: 1000,
        iterations: 4,
      });
      await waitFor(() => expect(canvas.getByText('24 orders, refreshed 2×')).toBeVisible(), {
        timeout: 3000,
      });
      // Only the turn gets an end.
      await waitFor(() => expect(running.effect?.getTiming().iterations).toBeLessThan(10));
      expect(other.effect?.getTiming().iterations).toBe(4);

      // The last turn ends at rest. Cutting it short would turn the icon back.
      const steps: number[] = [];
      let before = rotation(icon);
      while (turns(icon)) {
        await new Promise(requestAnimationFrame);
        const now = rotation(icon);
        steps.push(((now - before + 540) % 360) - 180);
        before = now;
      }
      expect(steps.length).toBeGreaterThan(1);
      expect(Math.min(...steps)).toBeGreaterThan(-1);
      other.cancel();
    }
    expect(placement(icon)).toEqual(atRest);
    expect(button).toHaveFocus();
  },
};
