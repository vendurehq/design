// Portions adapted from paragonhq/stealth-ui@b7f23382e7dbbac3815dee70cb1b4759c040205c (components/ui/segmented-control.tsx), MIT, Copyright (c) 2026 Paragon.
'use client';

import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { cva } from 'class-variance-authority';
import { useAnimate, useReducedMotion } from 'motion/react';
import * as React from 'react';

import { cn } from '../../lib/utils.ts';

// A segmented control: a short row of options in one outlined group, one
// always picked. It is a radio group (Base UI RadioGroup): one tab stop, arrow
// keys move the pick, and a screen reader hears "radio, 2 of 4, checked".
// Unlike a ToggleGroup, pressing the picked segment again keeps it picked.
//
// It draws an outlined group like the joined outline ToggleGroup: the card
// fill, the hairline edge and `shadow-control`, no padding inside it, segments at
// the group's full height with a divider between them. Segments that are not
// picked keep full opacity and the foreground text colour, so they read as
// choices, not as disabled.
//
// The picked segment has the accent fill of a pressed toggle, as a rounded
// shape: all four corners take the group's inner radius (its radius minus
// the edge), so at either end it sits exactly in the group's corner. The
// dividers on both sides of the picked segment fade out; a straight line
// beside a rounded fill looks wrong.
//
// The fill is one element per control (the "thumb"), placed under the
// picked segment. See useThumb for how it moves. It sits under the segments,
// so the dividers it passes draw over it.

type SegmentedControlSize = 'sm' | 'default' | 'lg';

type SegmentedControlInput = 'pointer' | 'keyboard' | null;

const SegmentedControlContext = React.createContext<{ size: SegmentedControlSize }>({
  size: 'default',
});

// Heights match Button, Toggle and ToggleGroup (28, 34 and 40px), so the
// control sits level with the buttons and fields next to it. The group keeps
// the xl radius at every size, as the ToggleGroup does.
const groupVariants = cva(
  'group/segmented-control relative isolate inline-flex w-fit items-stretch rounded-xl border border-border bg-card shadow-control data-disabled:cursor-not-allowed data-disabled:border-border/50',
  {
    variants: {
      size: {
        sm: 'h-7',
        default: 'h-8.5',
        lg: 'h-10',
      },
    },
    defaultVariants: { size: 'default' },
  },
);

// The inner radius of the group: its radius minus the 1px edge. The fill
// takes it on all four corners; the end segments take it on their outer side
// for the hover fill.
const innerRadius = 'rounded-[calc(var(--radius-xl)-1px)]';

// The group draws the edge. Segments sit 1px apart, and each segment but the
// first draws the divider in that gap (a 1px line before it), so every segment
// starts and ends where a joined ToggleGroup item does. The dividers beside
// the picked segment fade out. They follow the picked value, not the moving
// fill, so the ones the fill passes during a glide do not flicker. Base UI
// puts a hidden input after each segment, so "the segment after the picked
// one" looks past it.
const itemVariants = cva(
  [
    'group/segmented-control-item relative z-10 flex shrink-0 select-none items-center justify-center gap-1 rounded-none bg-transparent px-2 font-medium whitespace-nowrap text-foreground outline-none not-first-of-type:ms-px',
    'first-of-type:rounded-s-[calc(var(--radius-xl)-1px)] last-of-type:rounded-e-[calc(var(--radius-xl)-1px)]',
    'before:pointer-events-none before:absolute before:inset-y-0 before:-start-px before:w-px before:bg-border before:[transition:opacity_var(--transition-duration-quick)_var(--ease-default)] first-of-type:before:hidden',
    'data-checked:before:opacity-0 [[data-checked]+&]:before:opacity-0 [[data-checked]+input+&]:before:opacity-0',
    '[transition:background-color_var(--transition-duration-quick)_var(--ease-default)]',
    // Hover mixes 4% foreground into the card, as on an outline toggle. The
    // picked segment shows the thumb through it, so it takes no hover fill.
    'hover:not-data-checked:bg-[color-mix(in_oklab,var(--card),var(--foreground)_4%)]',
    // The picked segment draws the rounded fill itself until the thumb takes over.
    'group-data-[thumb=pending]/segmented-control:data-checked:bg-accent group-data-[thumb=pending]/segmented-control:data-checked:rounded-[calc(var(--radius-xl)-1px)]',
    'focus-visible:z-20 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    'data-disabled:cursor-not-allowed data-disabled:opacity-50 data-disabled:hover:bg-transparent',
    // Icons follow the toggle's recipe: 55% at rest, 85% under the pointer,
    // a 1.75 stroke. An icon with its own opacity class keeps it.
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='stroke-'])]:stroke-[1.75] [&_svg:not([class*='size-'])]:size-4",
    "[&_svg:not([role=status]):not([class*='opacity-'])]:opacity-55 hover:[&_svg:not([role=status]):not([class*='opacity-'])]:opacity-85 data-disabled:hover:[&_svg:not([role=status]):not([class*='opacity-'])]:opacity-55 [&_svg]:[transition:opacity_var(--transition-duration-moderate)_var(--ease-default)]",
  ],
  {
    variants: {
      size: {
        sm: "min-w-[calc(--spacing(7)-1px)] text-xs first-of-type:min-w-[calc(--spacing(7)-2px)] [&_svg:not([class*='size-'])]:size-3.5",
        default:
          'min-w-[calc(--spacing(8.5)-1px)] text-sm first-of-type:min-w-[calc(--spacing(8.5)-2px)]',
        lg: 'min-w-[calc(--spacing(10)-1px)] text-sm first-of-type:min-w-[calc(--spacing(10)-2px)]',
      },
    },
    defaultVariants: { size: 'default' },
  },
);

type SegmentedControlProps = RadioGroupPrimitive.Props & {
  size?: SegmentedControlSize;
};

/**
 * A short row of options in one outlined group, one always picked: a time range, a list
 * or grid view, a lifetime. A radio group; give it an `aria-label` or
 * `aria-labelledby`. `value`, `defaultValue` and `onValueChange` take the
 * picked value itself, not an array.
 */
function SegmentedControl({
  className,
  size = 'default',
  value,
  defaultValue,
  onValueChange,
  onKeyDown,
  onPointerDown,
  children,
  ...props
}: SegmentedControlProps) {
  // The control keeps its own copy of the value, so the thumb follows the
  // pick in an uncontrolled control too.
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const selected = value !== undefined ? value : uncontrolled;
  const lastInput = React.useRef<SegmentedControlInput>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const { thumbRef, placed } = useThumb(trackRef, selected, lastInput);
  const context = React.useMemo(() => ({ size }), [size]);

  return (
    <SegmentedControlContext.Provider value={context}>
      <RadioGroupPrimitive
        ref={trackRef}
        data-slot="segmented-control"
        data-size={size}
        data-thumb={placed ? 'placed' : 'pending'}
        className={(state) =>
          cn(
            groupVariants({ size }),
            typeof className === 'function' ? className(state) : className,
          )
        }
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next, details) => {
          setUncontrolled(next);
          onValueChange?.(next, details);
        }}
        onKeyDown={(event) => {
          lastInput.current = 'keyboard';
          onKeyDown?.(event);
        }}
        onPointerDown={(event) => {
          lastInput.current = 'pointer';
          onPointerDown?.(event);
        }}
        {...props}
      >
        {/* The thumb's layer is the group's inside: within the edge, with the
            inner radius. It clips the thumb there; the group itself does not
            clip, so focus rings show. */}
        <span
          aria-hidden="true"
          className={cn('pointer-events-none absolute inset-0 z-0 overflow-hidden', innerRadius)}
        >
          <span
            ref={thumbRef}
            data-slot="segmented-control-thumb"
            className={cn(
              'absolute inset-y-0 left-0 w-0 bg-accent opacity-0 group-data-disabled/segmented-control:[filter:opacity(0.5)]',
              innerRadius,
            )}
          />
        </span>
        {children}
      </RadioGroupPrimitive>
    </SegmentedControlContext.Provider>
  );
}

// The thumb moves to the picked segment. It is placed with a transform and a
// width, measured from the segment inside its dividers, and keeps its
// rounded corners at their real size the whole way (a scaled animation would
// stretch them between segments of different widths).
// - A pointer pick glides on a spring with no bounce (0.25s), the same as the
//   ChoiceCard selection. A new pick mid-flight retargets from where the thumb
//   is, with its speed.
// - Arrow keys repeat, so the thumb jumps there with no animation.
// - Reduced motion: no glide; the thumb fades in at the new segment in `fast`.
// - The first render, a resize and a font swap do not animate.
const GLIDE = { type: 'spring', visualDuration: 0.25, bounce: 0 } as const;
const FADE = { duration: 0.1, ease: [0.25, 0.1, 0.25, 1] } as const;
const JUMP = { duration: 0 } as const;

function useThumb(
  trackRef: React.RefObject<HTMLDivElement | null>,
  selected: unknown,
  lastInput: React.RefObject<SegmentedControlInput>,
) {
  const [thumbRef, animate] = useAnimate<HTMLSpanElement>();
  const [placed, setPlaced] = React.useState(false);
  // The OS setting itself: useReducedMotionConfig reads 'never' unless an app
  // wraps it in MotionConfig.
  const reduce = useReducedMotion() ?? false;
  const shown = React.useRef(false);
  // The running glide. A jump or a fade stops it first: an instant animation
  // does not cancel a spring that is still running, which would pull the
  // fill back to the old target. A new glide retargets it instead, so it
  // keeps its speed.
  const glide = React.useRef<ReturnType<typeof animate> | null>(null);

  const place = React.useCallback(
    (how: 'jump' | 'glide' | 'fade') => {
      const track = trackRef.current;
      const thumb = thumbRef.current;
      if (!track || !thumb) return;
      const item = track.querySelector<HTMLElement>(
        '[data-slot="segmented-control-item"][data-checked]',
      );
      if (!item) {
        shown.current = false;
        glide.current?.stop();
        animate(thumb, { opacity: 0 }, JUMP);
        return;
      }
      // Fractional rects, not offsetLeft and offsetWidth: those round to
      // whole pixels, and the fill would show a sliver past the divider. The
      // ratio undoes a scale on an ancestor, such as a dialog opening.
      const layer = thumb.parentElement ?? track;
      const box = layer.getBoundingClientRect();
      const rect = item.getBoundingClientRect();
      // The fill covers the segment inside its dividers.
      const edges = getComputedStyle(item);
      const left = rect.left + Number.parseFloat(edges.borderLeftWidth);
      const right = rect.right - Number.parseFloat(edges.borderRightWidth);
      const layoutWidth = Number.parseFloat(getComputedStyle(layer).width);
      const scale = layoutWidth > 0 && box.width > 0 ? box.width / layoutWidth : 1;
      const target = {
        x: (left - box.left) / scale,
        width: (right - left) / scale,
      };
      // A thumb that was hidden appears in place: there is nothing to glide from.
      const mode = shown.current ? how : 'jump';
      shown.current = true;
      if (mode === 'glide') {
        glide.current = animate(thumb, { ...target, opacity: 1 }, { ...GLIDE, opacity: JUMP });
        return;
      }
      glide.current?.stop();
      glide.current = null;
      if (mode === 'fade') {
        animate(thumb, { ...target, opacity: [0, 1] }, { x: JUMP, width: JUMP, opacity: FADE });
      } else {
        animate(thumb, { ...target, opacity: 1 }, JUMP);
      }
    },
    [trackRef, thumbRef, animate],
  );

  // A changed pick moves the thumb. `selected` is the only dependency on
  // purpose: a render for another reason must not move it.
  const first = React.useRef(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on a new pick only
  React.useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      place('jump');
      setPlaced(true);
      return;
    }
    place(lastInput.current === 'keyboard' ? 'jump' : reduce ? 'fade' : 'glide');
  }, [selected]);

  // A size change (the container, a label, a web font that loads late) puts
  // the thumb back under its segment at once.
  React.useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => place('jump'));
    observer.observe(track);
    track.querySelectorAll('[data-slot="segmented-control-item"]').forEach((item) => {
      observer.observe(item);
    });
    return () => observer.disconnect();
  }, [trackRef, place]);

  return { thumbRef, placed };
}

type SegmentedControlItemBaseProps = Omit<RadioPrimitive.Root.Props, 'nativeButton' | 'render'>;

// An icon-only segment has no text to name it, so it takes an `aria-label`.
// The prop is explicit: a label can be one element (`<Trans>AND</Trans>`), so
// the child's type says nothing about whether it is an icon.
type SegmentedControlItemProps =
  | (SegmentedControlItemBaseProps & { iconOnly?: false })
  | (SegmentedControlItemBaseProps & { iconOnly: true; 'aria-label': string });

/**
 * One option of a SegmentedControl: a text label (a string or an element that
 * renders text), an icon and a label, or an icon alone. An icon alone sets
 * `iconOnly` and takes an `aria-label`; it is as wide as an icon toggle.
 */
function SegmentedControlItem({
  className,
  children,
  iconOnly,
  ...props
}: SegmentedControlItemProps) {
  const { size } = React.useContext(SegmentedControlContext);
  return (
    <RadioPrimitive.Root
      data-slot="segmented-control-item"
      data-size={size}
      data-icon-only={iconOnly ? '' : undefined}
      nativeButton
      render={<button type="button" />}
      className={(state) =>
        cn(itemVariants({ size }), typeof className === 'function' ? className(state) : className)
      }
      {...props}
    >
      {/* The content presses for a pointer press; the fill stays put, so
          it never looks like it jumped. Holding Space on a focused segment
          does not press, and a disabled button never matches :active. */}
      <span className="flex min-w-0 items-center gap-[inherit] [transition:scale_var(--transition-duration-fast)_var(--ease-press)] motion-safe:group-active/segmented-control-item:not-group-focus-visible/segmented-control-item:scale-[0.97]">
        {children}
      </span>
    </RadioPrimitive.Root>
  );
}

export { SegmentedControl, SegmentedControlItem };
export type { SegmentedControlItemProps, SegmentedControlProps, SegmentedControlSize };
