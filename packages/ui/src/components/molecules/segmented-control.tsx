// Portions adapted from paragonhq/stealth-ui@b7f23382e7dbbac3815dee70cb1b4759c040205c (components/ui/segmented-control.tsx), MIT, Copyright (c) 2026 Paragon.
'use client';

import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { cva } from 'class-variance-authority';
import { useAnimate, useReducedMotion } from 'motion/react';
import * as React from 'react';

import { outlineEdge } from '../../lib/outline-edge.ts';
import { cn } from '../../lib/utils.ts';

// A segmented control: a short row of options on a track, one always picked.
// It is a radio group (Base UI RadioGroup): one tab stop, arrow keys move the
// pick, and a screen reader hears "radio, 2 of 4, checked". Unlike a
// ToggleGroup, pressing the picked segment again keeps it picked.
//
// The track is drawn like an outline Button: the same edge, fill, shadow,
// radius and height, so the two sit together as one family. The picked
// segment is a plain accent fill on it, with no edge or shadow of its own and
// no dividers between segments. The picked fill is flush with the inside of
// the edge: it uses the track's full inner height and, at either end, reaches
// the edge. Its corners take the inner radius (the track's radius minus its
// 1px edge), so it meets the edge's curve with no gap and no overlap.
// Segments that are not picked keep full opacity in the muted text colour, so
// they read as choices, not as disabled; the picked one is in the foreground
// colour.
//
// The accent fill is one element per control (the "thumb"), placed under the
// picked segment. See useThumb for how it moves.

type SegmentedControlSize = 'sm' | 'default' | 'lg';

type SegmentedControlInput = 'pointer' | 'keyboard' | null;

const SegmentedControlContext = React.createContext<{ size: SegmentedControlSize }>({
  size: 'default',
});

// Heights match Button and Toggle (28, 34 and 40px), so the control sits level
// with the buttons and fields next to it. The heights include the 1px edge, as
// they do on a Button. The track keeps the xl radius at every size, as the
// outline Button does; the thumb and the segments take the inner radius.
// `fullWidth` stretches the track to its container and shares the width
// equally between the segments.
// The inner radius: the track's xl radius minus its 1px edge. It is the curve
// of the inside of the edge, so the thumb meets the edge at the corners.
// biome-ignore lint/plugin/no-raw-radius: derived from the xl radius step and the 1px edge
const innerRadius = 'rounded-(--segmented-control-inner-radius)';

const trackVariants = cva(
  [
    'group/segmented-control relative isolate inline-flex w-fit items-stretch rounded-xl border bg-card bg-clip-padding shadow-control not-dark:bg-clip-border data-disabled:cursor-not-allowed data-full-width:flex data-full-width:w-full',
    outlineEdge,
    '[--segmented-control-inner-radius:calc(var(--radius-xl)-1px)]',
  ],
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

const itemVariants = cva(
  [
    'group/segmented-control-item relative z-10 flex shrink-0 select-none items-center justify-center font-medium whitespace-nowrap text-muted-foreground outline-none group-data-full-width/segmented-control:flex-1 group-data-full-width/segmented-control:basis-0',
    innerRadius,
    '[transition:color_var(--transition-duration-quick)_var(--ease-default)] hover:text-foreground data-checked:text-foreground',
    // The picked segment draws the accent fill itself until the thumb takes over.
    'group-data-[thumb=pending]/segmented-control:data-checked:bg-accent',
    'focus-visible:z-20 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    'data-disabled:cursor-not-allowed data-disabled:opacity-50 data-disabled:hover:text-muted-foreground data-disabled:data-checked:hover:text-foreground',
    // Icons take the label colour, so a picked icon is as strong as its label.
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='stroke-'])]:stroke-[1.75] [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      size: {
        sm: "min-w-7 gap-1 px-2 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        default: 'min-w-8.5 gap-1.5 px-2.5 text-sm',
        lg: 'min-w-10 gap-1.5 px-3 text-sm',
      },
    },
    defaultVariants: { size: 'default' },
  },
);

type SegmentedControlProps = RadioGroupPrimitive.Props & {
  size?: SegmentedControlSize;
  /** Stretch to the container's width and share it equally between the segments. */
  fullWidth?: boolean;
};

/**
 * A short row of options on a track, one always picked: a time range, a list
 * or grid view, a lifetime. `fullWidth` stretches it to its container. A radio group; give it an `aria-label` or
 * `aria-labelledby`. `value`, `defaultValue` and `onValueChange` take the
 * picked value itself, not an array.
 */
function SegmentedControl({
  className,
  size = 'default',
  fullWidth = false,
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
        data-full-width={fullWidth ? '' : undefined}
        data-thumb={placed ? 'placed' : 'pending'}
        className={(state) =>
          cn(
            trackVariants({ size }),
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
        {/* The thumb's layer is the inside of the edge, with the inner
            radius. It clips the thumb there; the track itself does not clip,
            so focus rings show. */}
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
// width, measured from the segment, and keeps its rounded corners at their
// real size the whole way (a scaled animation would stretch them between
// segments of different widths).
// - A pointer pick glides on a spring with no bounce (0.25s), the same as the
//   ChoiceCard selection. A new pick mid-flight retargets from where the thumb
//   is.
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
  // fill back to the old target. A new glide retargets it instead.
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
      // whole pixels, and the fill would show a sliver past the segment. The
      // ratio undoes a scale on an ancestor, such as a dialog opening.
      const layer = thumb.parentElement ?? track;
      const box = layer.getBoundingClientRect();
      const rect = item.getBoundingClientRect();
      // The fill covers the segment's padding box.
      const edges = getComputedStyle(item);
      const left = rect.left + Number.parseFloat(edges.borderLeftWidth);
      const right = rect.right - Number.parseFloat(edges.borderRightWidth);
      const layoutWidth = Number.parseFloat(getComputedStyle(layer).width);
      const scale = layoutWidth > 0 && box.width > 0 ? box.width / layoutWidth : 1;
      // The browser snaps the edge to whole pixels but not a transformed
      // fill, so a pick at the far end could leave a hairline before the edge.
      // There the fill runs 1px further; its layer clips it at the edge.
      const reachesEnd = (box.right - right) / scale < 1;
      const target = {
        transform: `translateX(${(left - box.left) / scale}px)`,
        width: (right - left) / scale + (reachesEnd ? 1 : 0),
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
      // Motion writes on its next frame, but a ResizeObserver runs after this
      // frame's callbacks: without this write, the frame would paint the fill
      // where the stopped glide started.
      thumb.style.transform = target.transform;
      thumb.style.width = `${target.width}px`;
      if (mode === 'fade') {
        animate(
          thumb,
          { ...target, opacity: [0, 1] },
          { transform: JUMP, width: JUMP, opacity: FADE },
        );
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
 * `iconOnly` and takes an `aria-label`; the segment is then a square.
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
        cn(
          itemVariants({ size }),
          'data-icon-only:aspect-square data-icon-only:px-0',
          typeof className === 'function' ? className(state) : className,
        )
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
