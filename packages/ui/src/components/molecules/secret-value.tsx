'use client';

import { Button } from '@vendure-io/ui/components/atoms/button';
import {
  Tooltip,
  TooltipContent,
  TooltipLabelSwap,
  TooltipTrigger,
} from '@vendure-io/ui/components/atoms/tooltip';
import {
  CopyButton,
  type CopyButtonProps,
  useCopyAction,
} from '@vendure-io/ui/components/molecules/copyable-text';
import { cn } from '@vendure-io/ui/lib/utils';
import type * as React from 'react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useMessages } from '../../lib/format-messages.ts';
import { ChipCopyTooltip, chipChromeClass, chipIconButtonClass } from './id-chip-chrome.tsx';

interface SecretValueProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  /**
   * Loads the full value on request, for secrets the server returns only when
   * asked. Reveal and copy call it; each call may be audited, so it never runs
   * on hover or focus.
   */
  loadValue: () => Promise<string>;
  /** Render the copy affordance. Copy while hidden loads without revealing. @default true */
  copyable?: boolean;
  /** How long the check-mark feedback stays visible, in ms. */
  timeout?: CopyButtonProps['timeout'];
  /** Called after a successful copy. Wire your toast here. Falls back to `CopyFeedbackProvider`. */
  onCopied?: CopyButtonProps['onCopied'];
  /** Called when the load or the clipboard write fails. Falls back to `CopyFeedbackProvider`. */
  onCopyError?: CopyButtonProps['onCopyError'];
  /** Accessible name while the value is masked. @default `messages.secretValue.hidden`, "Hidden value" */
  hiddenLabel?: string;
  /** Label and tooltip of the reveal button. @default `messages.secretValue.show`, "Show value" */
  showLabel?: string;
  /** Label and tooltip of the button that masks the value again. @default `messages.secretValue.hide`, "Hide value" */
  hideLabel?: string;
  /** Label and tooltip before copying. @default `messages.secretValue.copy`, "Copy value" */
  copyLabel?: CopyButtonProps['copyLabel'];
  /** Label and tooltip while the copied state is active. @default `messages.secretValue.copied`, "Value copied" */
  copiedLabel?: CopyButtonProps['copiedLabel'];
  /** Shown in the place of the value when `loadValue` rejects. @default `messages.secretValue.loadError`, "Couldn't load the value." */
  loadErrorMessage?: string;
  /**
   * Screen-reader text while the value loads.
   * @default `messages.secretValue.loading`, "Loading"
   */
  loadingLabel?: string;
  /**
   * Accessible name of a shown value that is too long for its room. It
   * scrolls sideways and takes focus, so the arrow keys move it.
   * @default `messages.secretValue.value`, "Value"
   */
  valueLabel?: string;
}

const MASK = '••••••••';

/**
 * The longest shown value that also opens in a tooltip when it is cut. The
 * tooltip is at most 320px wide, about 44 monospace characters a line, so
 * this is three lines. A longer value only scrolls.
 */
const TOOLTIP_MAX_LENGTH = 132;

// The buttons have the IdChip button look (`chipIconButtonClass`). Each one
// is its own control (the chip has two), so its icon brightens on its own
// hover. Its ::after is a 24px target centred on the 13px icon (WCAG 2.5.8).
const CHIP_BUTTON_CLASS = cn(
  chipIconButtonClass,
  'relative after:absolute after:top-1/2 after:left-1/2 after:size-6 after:-translate-1/2 hover:text-foreground',
  'hover:[&>svg:not([role=status])]:opacity-100 aria-busy:[&>svg]:opacity-100',
  'hover:[&_[data-slot=copy-state-icon]:not([data-copied])>svg:first-child]:opacity-100',
);

// The motion runs on one number, from 0 (masked) to 1 (shown). Every edge of
// the open chip is computed from it. It is a transition, so a click during the
// motion turns it around from where it is. A custom property transitions only
// when it is registered, and the package ships no stylesheet, so it registers
// here, once, in the browser.
const PROGRESS = '--secret-value-progress';
function registerProgress() {
  if (typeof CSS === 'undefined' || !('registerProperty' in CSS)) return;
  try {
    CSS.registerProperty({ name: PROGRESS, syntax: '<number>', inherits: true, initialValue: '0' });
  } catch {
    // Registered already, by this or another copy of the package.
  }
}

/** A value shown later lies above one shown earlier. Popups lie above all of them. */
let lastShown = 0;

const FADE = 32; // the length of the Table's own scroll cue
const GAP = 8; // between the text and the soft end, and before the next content

// A cell with something to press, type in or focus stays uncovered.
const INTERACTIVE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * The inline start and end of a box, in CSS pixels, measured from the start
 * of the line: in a right-to-left page the axis is mirrored, so one layout
 * rule serves both. `getBoundingClientRect` includes a CSS `zoom`, and a
 * length set from it would be zoomed twice.
 */
function boxOf(element: Element, rtl: boolean, ofContents = false) {
  let of: Element | Range = element;
  if (ofContents) {
    of = document.createRange();
    of.selectNodeContents(element);
  }
  const zoom = element.currentCSSZoom ?? 1;
  const { left, right } = of.getBoundingClientRect();
  return rtl
    ? { start: -right / zoom, end: -left / zoom }
    : { start: left / zoom, end: right / zoom };
}

/** Where the content box of `element` ends on the inline axis. */
function contentEnd(element: Element, rtl: boolean) {
  const style = getComputedStyle(element);
  return boxOf(element, rtl).end - Number.parseFloat(rtl ? style.paddingLeft : style.paddingRight);
}

/**
 * The room of a chip. In a table cell it may cover the cells after its own,
 * up to the first cell with a control in it, or the end of the row. Anywhere
 * else it has the line of its nearest block.
 */
function roomOf(chip: HTMLElement, rtl: boolean) {
  const own = chip.closest('td, th');
  if (!own) {
    let block = chip.parentElement;
    while (block && getComputedStyle(block).display.startsWith('inline')) {
      block = block.parentElement;
    }
    return { cells: [], end: block ? contentEnd(block, rtl) : boxOf(chip, rtl).end };
  }
  const cells: Element[] = [];
  let cell = own.nextElementSibling;
  while (cell && !cell.querySelector(INTERACTIVE)) {
    cells.push(cell);
    cell = cell.nextElementSibling;
  }
  if (cell) return { cells, end: boxOf(cell, rtl).start };
  return { cells, end: contentEnd(cells.at(-1) ?? own, rtl) };
}

/**
 * How long the chip gets for a text that ends at `need`. When it fits in its
 * own cell it is as long as the text and ends hard. Over other cells it always
 * covers whole cells and fades in the gap after them, so no cut word shows
 * next to it. When even the whole room is too short, the text scrolls.
 */
function layerFor(chip: HTMLElement, need: number, rtl: boolean) {
  const start = boxOf(chip, rtl).start;
  const { cells, end } = roomOf(chip, rtl);
  const contents = cells.map((covered) => {
    const box = boxOf(covered, rtl, true);
    return { start: box.start - start, end: box.end - start };
  });
  const room = Math.max(end - start - GAP, chip.offsetWidth);
  const own = contents[0] ? contents[0].start - 2 * GAP : room;
  if (need + GAP <= own) {
    return { full: Math.max(need + GAP, chip.offsetWidth), fade: 0, scrolls: false };
  }
  for (const [index, { end: coveredEnd }] of contents.entries()) {
    const next = contents[index + 1];
    if (!next) break;
    const full = next.start - GAP;
    const fade = Math.min(FADE, full - coveredEnd);
    if (need + GAP <= full - fade) return { full, fade, scrolls: false };
  }
  const fade = Math.max(0, Math.min(FADE, room - (contents.at(-1)?.end ?? room - FADE)));
  return { full: room, fade, scrolls: need + GAP > room - fade };
}

/**
 * Load, show, hide. Hiding keeps the value until the motion ends, then drops
 * it, so the text can blur out.
 */
function useReveal(loadValue: () => Promise<string>, loadError: string) {
  const root = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  // A failed load shows its message in the place of the value.
  const [failed, setFailed] = useState(false);
  const [order, setOrder] = useState(0);
  // Drops a load that settles after the user stopped it or asked again.
  const request = useRef(0);

  async function toggle() {
    const id = ++request.current;
    // A second press while it loads stops the load. The value stays hidden.
    if (loading) return setLoading(false);
    if (value !== null && !failed) {
      // Also while it still closes: the motion turns around from where it is.
      if (!open) setOrder(++lastShown % 20);
      return setOpen(!open);
    }
    // A retry closes the message while it loads.
    setOpen(false);
    setLoading(true);
    const loaded = await loadValue().then(
      (text) => ({ text }),
      () => null,
    );
    if (id !== request.current) return;
    setLoading(false);
    setFailed(loaded === null);
    setOrder(++lastShown % 20);
    setValue(loaded?.text ?? loadError);
  }

  useEffect(() => {
    if (open || value === null) return;
    let current = true;
    const running = (root.current?.getAnimations?.({ subtree: true }) ?? []).filter((animation) =>
      Number.isFinite(animation.effect?.getComputedTiming().endTime),
    );
    void Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
      if (!current) return;
      setValue(null);
      setFailed(false);
    });
    return () => {
      current = false;
    };
  }, [open, value]);

  return { root, value, failed, open, loading, order, toggle, show: () => setOpen(true) };
}

// The chip in px, set by the component after it measures: `--rest` (its
// width at rest), `--full` (the width of the open layer), `--text-x` (where
// the dots start), `--fade` (the length of the soft end, 0 when the chip
// covers nothing and shows all of its text) and `--scrolled`.
const ROOT_STYLE = {
  // The front of the motion is soft. A chip that covers nothing ends hard.
  '--soft': `max(var(--fade, 0px), (1 - var(${PROGRESS})) * var(--spacing) * 8)`,
  '--edge': `calc(var(--rest) + var(${PROGRESS}) * (var(--full, var(--rest)) - var(--rest)))`,
  // Opaque, and the colour of the chip on this row, hovered or not.
  '--chip-fill':
    'linear-gradient(var(--muted), var(--muted)), linear-gradient(var(--table-row-fill, transparent), var(--table-row-fill, transparent)), linear-gradient(var(--card), var(--card))',
} as React.CSSProperties;

// The dots and the text blur into each other on the drawer curve: `normal`
// to close, `slow` to open. Reduced motion: no blur, the layer only fades.
const CROSSFADE = cn(
  'transition-[opacity,filter] duration-normal ease-drawer data-open:duration-slow',
  'motion-reduce:filter-none',
);

/**
 * Shows a secret that the server returns only on request. At rest it is a fixed
 * mask; a click on the reveal button loads and shows the value, and copy loads
 * it without showing it. Hiding drops the value from the page.
 *
 * A shown value is always one line and moves nothing around it. If it fits in
 * its place, the chip is as long as the value. If not, the chip lies over the
 * next cells of its table row and its end fades out. A value that is still too
 * long scrolls sideways in the chip: swipe, or focus it and use the arrow keys,
 * Home and End. Copy gives the full value.
 *
 * Use `AnonymizedToken` instead when the full value is already on the client.
 */
function SecretValue({
  loadValue,
  copyable = true,
  timeout,
  onCopied,
  onCopyError,
  hiddenLabel,
  showLabel,
  hideLabel,
  copyLabel,
  copiedLabel,
  loadErrorMessage,
  loadingLabel,
  valueLabel,
  className,
  style,
  ...props
}: SecretValueProps) {
  const t = useMessages('secretValue', {
    loading: loadingLabel,
    hidden: hiddenLabel,
    show: showLabel,
    hide: hideLabel,
    copy: copyLabel,
    copied: copiedLabel,
    loadError: loadErrorMessage,
    value: valueLabel,
  });
  const { root, value, failed, open, loading, order, toggle, show } = useReveal(
    loadValue,
    t.loadError,
  );
  const copyAction = useCopyAction({ timeout, onCopied, onCopyError });
  const dots = useRef<HTMLElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLElement>(null);
  const [scrolls, setScrolls] = useState(false);
  const shown = open && !failed && value !== null;
  const state = loading ? 'loading' : !open ? 'hidden' : failed ? 'error' : 'revealed';

  // Measure the layer at its closed state, then open it in the same frame, so
  // the transition has a start. A resize of the row measures again.
  // `order` changes when a retry fails with the same message.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `show` is a state setter.
  useLayoutEffect(() => {
    const chip = root.current;
    if (value === null || !chip) return;
    registerProgress();
    const rtl = getComputedStyle(chip).direction === 'rtl';
    const measure = () => {
      if (!dots.current || !layer.current || !text.current) return;
      const contents = boxOf(text.current, rtl, true);
      const need = Math.ceil(dots.current.offsetLeft + contents.end - contents.start);
      const sized = layerFor(chip, need, rtl);
      const px = (property: string, size: number) => chip.style.setProperty(property, `${size}px`);
      px('--rest', chip.offsetWidth);
      px(
        '--text-x',
        rtl
          ? chip.offsetWidth - dots.current.offsetLeft - dots.current.offsetWidth
          : dots.current.offsetLeft,
      );
      px('--full', sized.full);
      px('--fade', sized.fade);
      chip.style.setProperty('--secret-value-end', rtl ? 'left' : 'right');
      setScrolls(sized.scrolls);
      // Reading a style applies the lengths above before the chip opens.
      void getComputedStyle(layer.current).maskImage;
      void getComputedStyle(text.current).opacity;
    };
    measure();
    show();
    const observer = new ResizeObserver(measure);
    for (const box of [chip.closest('td, th'), chip.closest('table'), chip.parentElement]) {
      if (box) observer.observe(box);
    }
    return () => observer.disconnect();
  }, [value, order]);

  const openAttr = open ? '' : undefined;
  // The tooltip stays mounted while it is off, so the text keeps its element
  // and blurs in when the chip opens.
  const tooltipFits = value !== null && value.length <= TOOLTIP_MAX_LENGTH;

  const valueText =
    value === null ? null : (
      <code
        ref={text}
        data-slot="secret-value-value"
        data-open={openAttr}
        data-scrolls={scrolls ? '' : undefined}
        dir="ltr"
        className={cn(
          CROSSFADE,
          // As high as the chip, so a swipe works on all of it.
          // In a right-to-left page it still starts at the buttons.
          'block cursor-text overflow-clip py-1 whitespace-pre outline-none select-text [text-align:match-parent]',
          'not-data-open:opacity-0 not-data-open:blur-xs motion-reduce:opacity-100 motion-reduce:transition-none',
          failed && 'text-destructive-text font-sans',
          // A text that is too long scrolls sideways under the soft end, so the
          // one fade also says that there is more. The text that has left at
          // the start fades there, and scrolled to the end, the last character
          // stops before the soft end.
          scrolls &&
            'overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          scrolls &&
            '[mask-image:linear-gradient(to_right,transparent,black_min(var(--scrolled,0px),var(--spacing)*6))]',
          scrolls &&
            "after:inline-block after:w-[calc(var(--fade)+var(--spacing)*2)] after:content-['']",
        )}
        onScroll={({ currentTarget }) =>
          currentTarget.style.setProperty('--scrolled', `${currentTarget.scrollLeft}px`)
        }
        onKeyDown={(event) => {
          // The browser scrolls with the arrow keys. Home and End would move the page.
          if (!scrolls || (event.key !== 'Home' && event.key !== 'End')) return;
          event.preventDefault();
          const { currentTarget } = event;
          currentTarget.scrollLeft = event.key === 'End' ? currentTarget.scrollWidth : 0;
        }}
        {...(failed && open ? { role: 'alert' } : {})}
        {...(scrolls && shown ? { tabIndex: 0, role: 'group', 'aria-label': t.value } : {})}
      >
        {/* One line: a line break shows as a space. Copy gives the value as it is. */}
        {value.replaceAll(/\r?\n/g, ' ')}
      </code>
    );

  const revealButton = (
    <Button
      type="button"
      data-slot="secret-value-reveal"
      variant="ghost"
      size="icon-xs"
      aria-label={shown ? t.hide : t.show}
      aria-busy={loading || undefined}
      className={CHIP_BUTTON_CLASS}
      onClick={() => void toggle()}
    >
      <BlinkingEye loading={loading} visible={!shown} />
    </Button>
  );

  return (
    <span
      ref={root}
      data-slot="secret-value"
      data-state={state}
      data-open={openAttr}
      data-loading={loading ? '' : undefined}
      role="group"
      className={cn(
        // The reveal button always ends the chip, so it always takes the 6px end.
        chipChromeClass(true, className),
        'motion-safe:data-open:[--secret-value-progress:1] motion-reduce:[--secret-value-progress:1]',
      )}
      style={{
        // Over the cells after it, and below popups.
        ...ROOT_STYLE,
        transition: `${PROGRESS} var(--transition-duration-${open ? 'slow' : 'normal'}) var(--ease-drawer)`,
        ...(value === null ? {} : { zIndex: 20 + order }),
        ...style,
      }}
      {...props}
    >
      {/* The chip opens towards its end, so the buttons lead and stay where they are. */}
      <span className="relative z-2 inline-flex shrink-0 items-center gap-3">
        <Tooltip disableHoverablePopup>
          <TooltipTrigger render={revealButton} closeOnClick={false} />
          <TooltipContent>
            <TooltipLabelSwap labels={[t.show, t.hide]} active={shown ? 1 : 0} />
          </TooltipContent>
        </Tooltip>
        {copyable ? (
          <ChipCopyTooltip
            chip={
              <CopyButton
                value={shown ? value : loadValue}
                copyAction={copyAction}
                copyLabel={t.copy}
                copiedLabel={t.copied}
                className={CHIP_BUTTON_CLASS}
              />
            }
            copied={copyAction.copied}
            copyLabel={t.copy}
            copiedLabel={t.copied}
          />
        ) : null}
      </span>
      {/* The mask is fixed: no fake prefix or suffix. */}
      <code
        ref={dots}
        data-slot="secret-value-mask"
        dir="ltr"
        aria-hidden="true"
        data-open={openAttr}
        className={cn(
          CROSSFADE,
          'pointer-events-none relative z-1 ms-1.5 me-0.5 select-none',
          'data-open:opacity-0 data-open:blur-xs',
          'motion-reduce:transition-opacity motion-reduce:duration-moderate motion-reduce:ease-soft',
          // Reduced motion has no blink: the dots are fainter until the value arrives.
          'motion-reduce:in-data-loading:opacity-50',
        )}
      >
        {MASK}
      </code>
      {open ? null : <span className="sr-only">{t.hidden}</span>}
      {value === null ? null : (
        <>
          {/* Out of flow, so no cell moves, and as high as the chip, so it
              never reaches out of its row. While it closes, the value is gone
              for screen readers already. */}
          <span
            ref={layer}
            data-slot="secret-value-layer"
            data-open={openAttr}
            aria-hidden={open ? undefined : true}
            className={cn(
              'peer absolute inset-y-0 start-0 box-border grid content-center rounded-lg text-foreground',
              'motion-reduce:transition-opacity motion-reduce:duration-moderate motion-reduce:ease-soft motion-reduce:not-data-open:opacity-0',
            )}
            style={{
              width: 'var(--full, var(--rest))',
              paddingInlineStart: 'var(--text-x)',
              background: 'var(--chip-fill)',
              maskImage:
                'linear-gradient(to var(--secret-value-end, right), black calc(var(--edge) - var(--soft)), transparent var(--edge))',
            }}
          >
            {tooltipFits ? (
              <Tooltip disableHoverablePopup disabled={!(shown && scrolls)}>
                <TooltipTrigger render={valueText ?? <code />} />
                <TooltipContent className="font-mono break-all">{value}</TooltipContent>
              </Tooltip>
            ) : (
              valueText
            )}
          </span>
          {/* Outside the layer, so its mask does not fade the focus ring. */}
          <span
            aria-hidden="true"
            data-slot="secret-value-ring"
            className="pointer-events-none absolute inset-y-0 z-1 rounded-lg outline-ring peer-has-focus-visible:outline-2 peer-has-focus-visible:outline-offset-2 peer-has-focus-visible:outline-solid"
            style={{
              insetInlineStart: 'calc(var(--text-x) - var(--spacing))',
              width: 'calc(var(--full) - var(--text-x) + var(--spacing))',
            }}
          />
        </>
      )}
      <span role="status" className="sr-only">
        {loading ? t.loading : ''}
      </span>
    </span>
  );
}

// lucide's Eye, so the icon lines up with lucide icons at the same size and
// stroke, and lucide's EyeOff strike line, as in `VisibilityIcon`.
const EYE_OUTLINE =
  'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0';
const STRIKE = 'M2 2l20 20';

// Waits and pauses of the blink. Its motion runs on the motion tokens.
const BLINK_AFTER = 150; // a faster load shows no loading state
const BLINK_CLOSED = 140; // the lids take 120ms to close, then rest for 20ms
// A looping indicator runs at about 0.7s a cycle: slower reads as slow software.
const BLINK_EVERY = 700;

// The strike line is drawn, not swapped, as in `VisibilityIcon`.
const LINE =
  '[stroke-dasharray:1_2] [stroke-dashoffset:1] group-data-struck/eye:[stroke-dashoffset:0] [transition:stroke-dashoffset_var(--transition-duration-normal)_var(--ease-in-out)] motion-reduce:transition-none';

/**
 * The eye of the reveal button. While `loading` it blinks: the lids close and
 * open once every 700ms. When the load ends the lids open from where they are
 * and the strike line draws. Reduced motion: no blink; after the same wait the
 * eye is half closed and still until the value arrives.
 */
function BlinkingEye({ loading, visible }: { loading: boolean; visible: boolean }) {
  const [lids, setLids] = useState<'open' | 'closed'>('open');
  const mask = `secret-value-eye-${useId().replace(/[^\w-]/g, '')}`;

  useEffect(() => {
    if (!loading) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timer: ReturnType<typeof setTimeout>;
    const close = () => {
      setLids('closed');
      if (!still) timer = setTimeout(reopen, BLINK_CLOSED);
    };
    const reopen = () => {
      setLids('open');
      timer = setTimeout(close, BLINK_EVERY - BLINK_CLOSED);
    };
    timer = setTimeout(close, BLINK_AFTER);
    return () => {
      clearTimeout(timer);
      setLids('open');
    };
  }, [loading]);

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-slot="secret-value-eye"
      data-lids={lids}
      data-struck={visible ? undefined : ''}
      // Quiet like every chip icon (the button sets 55%), full on hover and while it loads.
      className="group/eye transition-opacity duration-quick ease-soft"
    >
      <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="white" stroke="none" />
        <path d={STRIKE} pathLength={1} stroke="black" strokeWidth="5" className={LINE} />
      </mask>
      <g mask={`url(#${mask})`}>
        {/* The lids close in `quick` and open in `normal`, both transitions,
            so a value that arrives mid-blink opens the eye from where it is.
            They get flatter, not thinner: closed, they are one line as strong
            as the rest of the icon. */}
        <g
          className={cn(
            '[transform-box:view-box] [transform-origin:12px_14px] transition-transform duration-normal ease-out',
            'group-data-[lids=closed]/eye:scale-y-10 group-data-[lids=closed]/eye:duration-quick group-data-[lids=closed]/eye:ease-in-out',
            'motion-reduce:transition-none motion-reduce:group-data-[lids=closed]/eye:scale-y-45',
            '*:[vector-effect:non-scaling-stroke] *:[stroke-width:calc(13px*2/24)]',
          )}
        >
          <path d={EYE_OUTLINE} />
          {/* The lids cover the pupil. */}
          <circle
            cx="12"
            cy="12"
            r="3"
            className="transition-opacity duration-quick ease-in-out group-data-[lids=closed]/eye:opacity-0 motion-reduce:transition-none motion-reduce:group-data-[lids=closed]/eye:opacity-100"
          />
        </g>
      </g>
      <path d={STRIKE} pathLength={1} className={LINE} />
    </svg>
  );
}

export { SecretValue };
export type { SecretValueProps };
