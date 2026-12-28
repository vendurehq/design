'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { Button } from '@vendure-io/ui/components/atoms/button';
import { cn } from '@vendure-io/ui/lib/utils';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import * as React from 'react';

type Edge = 'start' | 'end';

interface Overflow {
  start: boolean;
  end: boolean;
}

const NO_OVERFLOW: Overflow = { start: false, end: false };

// How far the content runs past each edge of the viewport, in px. Start and
// end follow the reading direction. Right to left, browsers report
// `scrollLeft` from 0 at the start down to a negative number at the end, so
// the distance from the start is its absolute value.
function overflowAtEdges(viewport: HTMLElement) {
  const overflow = Math.max(viewport.scrollWidth - viewport.clientWidth, 0);
  const start = Math.min(Math.abs(viewport.scrollLeft), overflow);
  return { start, end: overflow - start };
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

// The fade lengths animate, and a custom property animates only when it is
// registered. The keyframes run on the viewport's own scroll timeline. The
// package ships no stylesheet, so the row renders this once; React hoists it
// into the head and keeps one copy for all rows.
const SCROLL_ROW_CSS = `
@property --scroll-row-fade-start { syntax: "<length>"; inherits: false; initial-value: 0px; }
@property --scroll-row-fade-end { syntax: "<length>"; inherits: false; initial-value: 0px; }
@keyframes scroll-row-fade-start { from { --scroll-row-fade-start: 0px; } to { --scroll-row-fade-start: var(--scroll-row-fade-size); } }
@keyframes scroll-row-fade-end { from { --scroll-row-fade-end: var(--scroll-row-fade-size); } to { --scroll-row-fade-end: 0px; } }
`;

// The viewport scrolls sideways with no scrollbar: the fade and the buttons
// say that there is more. Each edge with content past it fades out over 32px,
// the length of the Table's scroll cue; the fade is a mask, so it needs no
// background colour and works on any surface. A row that fits has no mask.
// Where the browser has scroll-driven animations, the fade grows over the
// first 32px of the scroll and shrinks over the last 32px, so it follows the
// scroll and is gone at each end. Elsewhere it switches with the
// `data-overflow-*` marks and eases in `moderate` (no transition under reduced
// motion). `scroll-padding-inline` is the fade plus 4px, so a focused item
// stops clear of the fade and of the button inside it.
// The focus ring of a focusable viewport is drawn inside it, where the mask
// would fade it, so while it shows, a 2px frame under it stays opaque.
// Tailwind reads class names from this source as written, so each one is
// spelled out in full.
const viewportClass = [
  'overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-px-9',
  '[--scroll-row-fade-size:calc(var(--spacing)*8)] [--scroll-row-to:right] data-rtl:[--scroll-row-to:left]',
  'data-overflow-start:[--scroll-row-fade-start:var(--scroll-row-fade-size)] data-overflow-end:[--scroll-row-fade-end:var(--scroll-row-fade-size)]',
  'motion-safe:[transition:--scroll-row-fade-start_var(--transition-duration-moderate)_var(--ease-soft),--scroll-row-fade-end_var(--transition-duration-moderate)_var(--ease-soft)]',
  'supports-[animation-timeline:scroll()]:[animation-name:scroll-row-fade-start,scroll-row-fade-end] supports-[animation-timeline:scroll()]:[animation-duration:auto] supports-[animation-timeline:scroll()]:[animation-timing-function:linear] supports-[animation-timeline:scroll()]:[animation-fill-mode:both]',
  'supports-[animation-timeline:scroll()]:[animation-timeline:scroll(self_inline),scroll(self_inline)] supports-[animation-timeline:scroll()]:[animation-range:0px_var(--scroll-row-fade-size),calc(100%_-_var(--scroll-row-fade-size))_100%]',
  '[--scroll-row-fade:linear-gradient(to_var(--scroll-row-to),transparent,black_var(--scroll-row-fade-start),black_calc(100%_-_var(--scroll-row-fade-end)),transparent)]',
  'data-overflow-start:[mask-image:var(--scroll-row-fade)] data-overflow-end:[mask-image:var(--scroll-row-fade)]',
  'focus-visible:data-overflow-start:[mask-image:var(--scroll-row-fade),var(--scroll-row-ring-strip),var(--scroll-row-ring-strip),var(--scroll-row-ring-strip),var(--scroll-row-ring-strip)] focus-visible:data-overflow-end:[mask-image:var(--scroll-row-fade),var(--scroll-row-ring-strip),var(--scroll-row-ring-strip),var(--scroll-row-ring-strip),var(--scroll-row-ring-strip)] [--scroll-row-ring-strip:linear-gradient(black,black)]',
  'focus-visible:[mask-position:0_0,left,right,top,bottom] focus-visible:[mask-size:100%_100%,2px_100%,2px_100%,100%_2px,100%_2px] focus-visible:[mask-repeat:no-repeat]',
].join(' ');

function scrollBehavior(): ScrollBehavior {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'instant'
    : 'smooth';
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
function ScrollRow({ className, render, ref, children, ...props }: ScrollRowPartProps) {
  const [viewport, setViewport] = React.useState<HTMLElement | null>(null);
  const [overflow, setOverflow] = React.useState(NO_OVERFLOW);
  const [rtl, setRtl] = React.useState(false);
  // The button under the pointer. It stays while the pointer is on it, even
  // when its edge has nothing left to show: it goes disabled instead of away,
  // so the next click does not land on the item that was under it.
  const [hovered, setHovered] = React.useState<Edge | null>(null);

  // Measure before the first paint, so an overflowing row shows its fade from
  // the start. The scroll listener and the observers keep the marks current;
  // the state changes only when an edge starts or stops hiding content.
  React.useLayoutEffect(() => {
    if (!viewport) return;
    const update = () => {
      const { start, end } = overflowAtEdges(viewport);
      // `scrollWidth` and `clientWidth` are rounded, so at the end of the
      // scroll up to 1px can still seem hidden. That is not worth a cue.
      const next = { start: start > 1, end: end > 1 };
      setOverflow((current) =>
        current.start === next.start && current.end === next.end ? current : next,
      );
    };
    const updateDirection = () => setRtl(getComputedStyle(viewport).direction === 'rtl');
    updateDirection();
    update();
    viewport.addEventListener('scroll', update, { passive: true });
    // The viewport and each item: an item that grows or shrinks changes the
    // overflow without changing the viewport.
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    const observe = () => {
      if (!resize) return;
      resize.disconnect();
      resize.observe(viewport);
      for (const child of viewport.children) resize.observe(child);
    };
    observe();
    const mutations =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver(() => {
            observe();
            updateDirection();
            update();
          });
    mutations?.observe(viewport, { childList: true, subtree: true, characterData: true });
    return () => {
      viewport.removeEventListener('scroll', update);
      resize?.disconnect();
      mutations?.disconnect();
    };
  }, [viewport]);

  const scroll = (edge: Edge) => {
    if (!viewport) return;
    const towardsEnd = edge === 'end' ? 1 : -1;
    const sign = getComputedStyle(viewport).direction === 'rtl' ? -towardsEnd : towardsEnd;
    viewport.scrollBy({
      left: sign * viewport.clientWidth * SCROLL_STEP,
      behavior: scrollBehavior(),
    });
  };

  const context = React.useMemo(() => ({ setViewport, overflow, rtl }), [overflow, rtl]);

  const element = useRender({
    defaultTagName: 'div',
    render,
    ref,
    props: mergeProps<'div'>(
      {
        className: cn('group/scroll-row relative min-w-0', className),
        children: (
          <>
            <style href="vendure-ui-scroll-row" precedence="default">
              {SCROLL_ROW_CSS}
            </style>
            {children}
            {(['start', 'end'] as const).map((edge) => (
              <ScrollRowButton
                key={edge}
                edge={edge}
                rtl={rtl}
                shown={overflow[edge] || hovered === edge}
                disabled={!overflow[edge]}
                onPointerEnter={() => setHovered(edge)}
                onPointerLeave={() => setHovered((current) => (current === edge ? null : current))}
                onClick={() => scroll(edge)}
              />
            ))}
          </>
        ),
      },
      { ...{ 'data-slot': 'scroll-row' }, ...props },
    ),
  });

  return <ScrollRowContext.Provider value={context}>{element}</ScrollRowContext.Provider>;
}

/**
 * The part of a `ScrollRow` that scrolls. It takes the row's fade, hides its
 * scrollbar and keeps a focused item clear of the fade.
 */
function ScrollRowViewport({ className, render, ref, ...props }: ScrollRowPartProps) {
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
// reduced motion. Disabled, it keeps the Button's disabled look (50%). The edge strip lets the pointer through; only a shown
// button takes it. A press keeps the focus where it was. The chevron points
// at its edge in either direction. The direction is read from the viewport,
// so a left-to-right code area in a right-to-left page keeps its buttons on
// the sides its text starts and ends.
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
    <div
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
        'pointer-events-none absolute inset-y-0 z-10 hidden items-center pointer-fine:flex',
        'opacity-0 transition-opacity duration-quick ease-soft motion-reduce:transition-none group-hover/scroll-row:data-shown:opacity-100',
        // Placed by the viewport's direction, which can differ from the row's.
        pointsLeft ? 'left-1' : 'right-1',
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
        className="group-hover/scroll-row:data-shown:pointer-events-auto"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
      >
        {pointsLeft ? <ChevronLeftIcon /> : <ChevronRightIcon />}
      </Button>
    </div>
  );
}

export { ScrollRow, ScrollRowViewport };
