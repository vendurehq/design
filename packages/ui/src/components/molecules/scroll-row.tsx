'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { Button } from '@vendure-io/ui/components/atoms/button';
import { cn } from '@vendure-io/ui/lib/utils';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import * as React from 'react';
import { hideScrollbar } from '../../lib/hide-scrollbar.ts';

type Edge = 'start' | 'end';

interface Overflow {
  start: boolean;
  end: boolean;
}

const NO_OVERFLOW: Overflow = { start: false, end: false };

// How far the content runs past each edge of the viewport, in px. Start and
// end follow the reading direction. Right to left, browsers report
// `scrollLeft` from 0 at the start down to a negative number at the end. An
// elastic overscroll past either end (Safari) is clamped, so it shows no fade.
function overflowAtEdges(viewport: HTMLElement, rtl: boolean) {
  const overflow = Math.max(viewport.scrollWidth - viewport.clientWidth, 0);
  const fromStart = rtl ? -viewport.scrollLeft : viewport.scrollLeft;
  const start = Math.min(Math.max(fromStart, 0), overflow);
  return { start, end: overflow - start };
}

function isRtl(viewport: HTMLElement) {
  return getComputedStyle(viewport).direction === 'rtl';
}

// A button scrolls by most of the visible width, so the item cut at the far
// edge is still in view after the scroll and the reader keeps their place.
const SCROLL_STEP = 0.8;

interface ScrollRowContextValue {
  setViewport: (viewport: HTMLElement | null) => void;
  overflow: Overflow;
  rtl: boolean;
}

const ScrollRowContext = React.createContext<ScrollRowContextValue | null>(null);

// Each part renders a <div> unless `render` names another element (a <nav>, a
// <code>, a Base UI part), so its props are those of any HTML element.
type ScrollRowPartProps = React.HTMLAttributes<HTMLElement> & {
  ref?: React.Ref<HTMLElement>;
  render?: useRender.ComponentProps<'div'>['render'];
};

type ScrollRowProps = ScrollRowPartProps;
type ScrollRowViewportProps = ScrollRowPartProps;

// The viewport scrolls sideways with no scrollbar: the fade and the buttons
// say that there is more. Each edge with content past it fades out over up to
// 32px, the length of the Table's scroll cue; the fade is a mask, so it needs
// no background colour and works on any surface. A row that fits has no mask.
// The row writes how far the content runs past each edge (`--scroll-row-start`,
// `--scroll-row-end`) on every scroll, so a fade grows over the first 32px of
// the scroll, shrinks over the last 32px and is gone at each end. This is not
// a scroll-driven animation on purpose: such an animation never finishes, so
// code that waits for `document.getAnimations()` to settle would wait forever.
// The viewport sets no transition or animation, so the part it renders keeps
// its own. `scroll-padding-inline` is the fade plus 4px, so a focused item
// stops clear of the fade and of the button inside it.
// Tailwind reads class names from this source as written, so each one is
// spelled out in full.
const viewportClass = [
  hideScrollbar,
  'overflow-x-auto overflow-y-hidden overscroll-x-contain [scroll-padding-inline:calc(var(--scroll-row-fade-size)+var(--spacing))]',
  '[--scroll-row-fade-size:calc(var(--spacing)*8)] [--scroll-row-to:right] data-rtl:[--scroll-row-to:left]',
  '[--scroll-row-fade-start:min(var(--scroll-row-start,0px),var(--scroll-row-fade-size))] [--scroll-row-fade-end:min(var(--scroll-row-end,0px),var(--scroll-row-fade-size))]',
  '[--scroll-row-fade:linear-gradient(to_var(--scroll-row-to),transparent,black_var(--scroll-row-fade-start),black_calc(100%_-_var(--scroll-row-fade-end)),transparent)]',
  'data-overflow-start:[mask-image:var(--scroll-row-fade)] data-overflow-end:[mask-image:var(--scroll-row-fade)]',
].join(' ');

function scrollBehavior(): ScrollBehavior {
  return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
}

/**
 * A row that scrolls sideways and shows that it does. Each edge with content
 * past it fades out, on every device. With a mouse or trackpad, a chevron
 * button at that edge scrolls by most of a width while the pointer is over
 * the row. A row that fits shows neither. The row has no scrollbar.
 *
 * Put the scrolling content in a `ScrollRowViewport`. `render` sets the
 * element of each part, for example `<ScrollRow render={<nav />}>`.
 *
 * The buttons are for the pointer only: they are out of the tab order and
 * hidden from assistive technology. A keyboard user scrolls by moving focus
 * through the items, and a focused item stops clear of the fade.
 */
function ScrollRow({ className, render, ref, children, ...props }: ScrollRowProps) {
  const [viewport, setViewport] = React.useState<HTMLElement | null>(null);
  const [overflow, setOverflow] = React.useState(NO_OVERFLOW);
  const [rtl, setRtl] = React.useState(false);
  // The button under the pointer. It stays while the pointer is on it, even
  // when its edge has nothing left to show: it goes disabled instead of away,
  // so the next click does not land on the item that was under it.
  const [hovered, setHovered] = React.useState<Edge | null>(null);

  // Measure before the first paint, so an overflowing row shows its fade from
  // the start. The scroll listener and the observers keep the marks, the
  // direction and the fade lengths current; the state changes only when an
  // edge starts or stops hiding content or the direction changes.
  React.useLayoutEffect(() => {
    if (!viewport) return;
    const update = () => {
      // Read before the style writes below, so the read forces no layout.
      // The direction is read on each update, so a `dir` that changes on an
      // ancestor is picked up by the next scroll, resize, content change or
      // pointer over the row.
      const nextRtl = isRtl(viewport);
      const { start, end } = overflowAtEdges(viewport, nextRtl);
      // The fade lengths follow the scroll. A style write, not state: it
      // changes on every scroll event and renders nothing.
      viewport.style.setProperty('--scroll-row-start', `${start}px`);
      viewport.style.setProperty('--scroll-row-end', `${end}px`);
      // `scrollWidth` and `clientWidth` are rounded, so at the end of the
      // scroll up to 1px can still seem hidden. That is not worth a cue.
      const next = { start: start > 1, end: end > 1 };
      setRtl(nextRtl);
      setOverflow((current) =>
        current.start === next.start && current.end === next.end ? current : next,
      );
      // A row that stops overflowing unmounts its buttons before the pointer
      // can leave them, so the hovered button is let go here.
      if (!next.start && !next.end) setHovered(null);
    };
    update();
    // A DOM without the observers (jsdom in a consumer's unit tests) gets the
    // first measure only.
    if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return;
    viewport.addEventListener('scroll', update, { passive: true });
    const row = viewport.closest('[data-scroll-row]');
    row?.addEventListener('pointerenter', update);
    // A web font that loads after the first measure widens the text without
    // resizing any observed box.
    document.fonts?.addEventListener('loadingdone', update);
    // The viewport and each item: an item that grows or shrinks changes the
    // overflow without changing the viewport. A wide part nested deeper than
    // an item is seen through the content changes and the fonts only.
    const resize = new ResizeObserver(update);
    const observe = () => {
      resize.disconnect();
      resize.observe(viewport);
      for (const child of viewport.children) resize.observe(child);
    };
    observe();
    // Content changes are measured once per frame: a streaming log changes
    // many times between two frames.
    let frame = 0;
    const mutations = new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        observe();
        update();
      });
    });
    mutations.observe(viewport, { childList: true, subtree: true, characterData: true });
    return () => {
      viewport.removeEventListener('scroll', update);
      row?.removeEventListener('pointerenter', update);
      document.fonts?.removeEventListener('loadingdone', update);
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
    };
  }, [viewport]);

  const scroll = (edge: Edge) => {
    if (!viewport) return;
    const towardsEnd = edge === 'end' ? 1 : -1;
    const sign = rtl ? -towardsEnd : towardsEnd;
    // On a narrow row, 80% would carry an item from under the end fade to
    // under the start fade, so the step leaves room for both: the width less
    // the scroll padding at each edge, but at least half the width.
    const width = viewport.clientWidth;
    const padding = Number.parseFloat(getComputedStyle(viewport).scrollPaddingInlineStart) || 0;
    const step = Math.max(Math.min(width * SCROLL_STEP, width - 2 * padding), width / 2);
    viewport.scrollBy({
      left: sign * step,
      behavior: scrollBehavior(),
    });
  };

  const context = React.useMemo(() => ({ setViewport, overflow, rtl }), [overflow, rtl]);

  // `data-slot` sits in the defaults of both parts, so an adopter can rename
  // it (`tabs-nav`, `scroll-area`); `data-scroll-row` always marks the row.
  const element = useRender({
    defaultTagName: 'div',
    render,
    ref,
    props: mergeProps<'div'>(
      {
        className: cn('relative min-w-0 overflow-clip', className),
        ...{ 'data-slot': 'scroll-row', 'data-scroll-row': '' },
        children: (
          <>
            {children}
            {/* A row that fits renders no buttons. */}
            {(overflow.start || overflow.end) &&
              (['start', 'end'] as const).map((edge) => (
                <ScrollRowButton
                  key={edge}
                  edge={edge}
                  rtl={rtl}
                  shown={overflow[edge] || hovered === edge}
                  disabled={!overflow[edge]}
                  onPointerEnter={() => setHovered(edge)}
                  onPointerLeave={() =>
                    setHovered((current) => (current === edge ? null : current))
                  }
                  onClick={() => scroll(edge)}
                />
              ))}
          </>
        ),
      },
      props,
    ),
  });

  return <ScrollRowContext.Provider value={context}>{element}</ScrollRowContext.Provider>;
}

/**
 * The part of a `ScrollRow` that scrolls. It takes the row's fade, hides its
 * scrollbar and keeps a focused item clear of the fade.
 */
function ScrollRowViewport({ className, render, ref, ...props }: ScrollRowViewportProps) {
  const row = React.useContext(ScrollRowContext);
  if (!row) {
    throw new Error('ScrollRowViewport must be used inside a ScrollRow.');
  }
  return useRender({
    defaultTagName: 'div',
    render,
    ref: ref ? [row.setViewport, ref] : row.setViewport,
    props: mergeProps<'div'>(
      {
        className: cn(viewportClass, className),
        ...{
          'data-slot': 'scroll-row-viewport',
          'data-overflow-start': row.overflow.start ? '' : undefined,
          'data-overflow-end': row.overflow.end ? '' : undefined,
          'data-rtl': row.rtl ? '' : undefined,
        },
      },
      props,
    ),
  });
}

interface ScrollRowButtonProps {
  edge: Edge;
  rtl: boolean;
  shown: boolean;
  disabled: boolean;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  onClick: () => void;
}

// A button shows with a fine pointer only (`pointer-fine:flex`): a touch
// screen swipes, and the fade is its cue. It fades in while the pointer is
// over the row, in `quick` on the soft curve, and switches at once under
// reduced motion. Disabled, it keeps the Button's disabled look (50%).
// The edge strip lets the pointer through; only a shown button takes it. The
// strip clips the Button's wider click area to the row, so a row shorter than
// that area never makes a scrolling parent scroll. It is a <span>, so a row
// rendered as a <span> stays valid inline markup.
// A press keeps the focus where it was. The chevron points at its edge in
// either direction. The direction is read from the viewport, so a
// left-to-right code area in a right-to-left page keeps its buttons on the
// sides its text starts and ends.
function ScrollRowButton({
  edge,
  rtl,
  shown,
  disabled,
  onPointerEnter,
  onPointerLeave,
  onClick,
}: ScrollRowButtonProps) {
  const pointsLeft = (edge === 'start') !== rtl;
  return (
    <span
      aria-hidden="true"
      data-slot="scroll-row-edge"
      data-edge={edge}
      data-shown={shown ? '' : undefined}
      // On the strip, not the Button: a disabled Button drops its handlers,
      // and the pointer leaving it is what lets it go. The strip lets the
      // pointer through, so it sees the events of the Button only.
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      className={cn(
        'pointer-events-none absolute inset-y-0 z-10 hidden items-center overflow-clip px-1 pointer-fine:flex',
        'opacity-0 transition-opacity duration-quick ease-soft motion-reduce:transition-none [[data-scroll-row]:hover>&]:data-shown:opacity-100',
        // Placed by the viewport's direction, which can differ from the row's.
        pointsLeft ? 'left-0' : 'right-0',
      )}
    >
      <Button
        type="button"
        variant="outline"
        size="icon-xs"
        tabIndex={-1}
        disabled={disabled}
        focusableWhenDisabled
        data-slot="scroll-row-button"
        data-shown={shown ? '' : undefined}
        className="[[data-scroll-row]:hover>[data-slot=scroll-row-edge]>&]:data-shown:pointer-events-auto"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
      >
        {pointsLeft ? <ChevronLeftIcon /> : <ChevronRightIcon />}
      </Button>
    </span>
  );
}

export { ScrollRow, ScrollRowViewport };
export type { ScrollRowProps, ScrollRowViewportProps };
