import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../../src/components/atoms/button.tsx';
import { Spinner } from '../../src/components/atoms/spinner.tsx';
import { CopyButton } from '../../src/components/molecules/copyable-text.tsx';
import { chipChromeClass, chipIconButtonClass } from '../../src/components/molecules/id-chip-chrome.tsx';
import { VisibilityIcon } from '../../src/components/molecules/visibility-icon.tsx';
import { cn } from '../../src/lib/utils.ts';
import './secret-value-reveal.css';

// Mockups for OSS-1493. Deleted before merge; the chosen one is built into
// SecretValue. The geometry and motion are in secret-value-reveal.css.

export type RevealVariant = 'a' | 'b' | 'c' | 'd' | 'e';
export type RevealLayout = 'wide' | 'narrow';

const MASK = '••••••••';
const LOAD_ERROR = "Couldn't load the value.";

// The same buttons as SecretValue (its class is private to the component).
const BUTTON_CLASS = cn(
  chipIconButtonClass,
  'relative after:absolute after:top-1/2 after:left-1/2 after:size-6 after:-translate-1/2 hover:text-foreground',
  'hover:[&_[data-slot=copy-state-icon]:not([data-copied])>svg:first-child]:opacity-100',
);

// A value shown later lies above one shown earlier. Below 50, the popups.
let lastShown = 0;

/** Load, show, hide. Hiding keeps the value until the motion ends, then drops it. */
function useReveal(loadValue: () => Promise<string>, defaultValue: string | null) {
  const root = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(defaultValue !== null);
  const [loading, setLoading] = useState(false);
  // A failed load shows its message in the place of the value.
  const [failed, setFailed] = useState(false);
  const [order, setOrder] = useState(0);
  const request = useRef(0);

  async function toggle() {
    const id = ++request.current;
    if (loading) return setLoading(false);
    if (value !== null && !failed) {
      // Also while it still closes: the motion turns around from where it is.
      if (!open) setOrder(++lastShown % 20);
      return setOpen(!open);
    }
    // A retry closes the message while it loads.
    setOpen(false);
    setLoading(true);
    const loaded = await loadValue().catch(() => null);
    if (id !== request.current) return;
    setLoading(false);
    setFailed(loaded === null);
    setOrder(++lastShown % 20);
    setValue(loaded ?? LOAD_ERROR);
  }

  useEffect(() => {
    if (open || value === null) return;
    let current = true;
    const running = (root.current?.getAnimations({ subtree: true }) ?? []).filter((animation) =>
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

  return { root, value, failed, open, loading, order, toggle, show: () => setOpen(true), hide: () => setOpen(false) };
}

/** Marks a text that has more to scroll to, so its end fades. */
function markMore(text: HTMLElement) {
  const right = text.scrollWidth - text.clientWidth - text.scrollLeft;
  const below = text.scrollHeight - text.clientHeight - text.scrollTop;
  text.toggleAttribute('data-more', right > 1 || below > 1);
}

/**
 * The place of an element in CSS pixels. `getBoundingClientRect` includes a CSS
 * `zoom`, and a length set from it would be zoomed twice.
 */
function boxOf(of: Element | Range) {
  const element = of instanceof Range ? of.startContainer.parentElement : of;
  const zoom = element?.currentCSSZoom ?? 1;
  const { left, right, top, bottom } = of.getBoundingClientRect();
  return { left: left / zoom, right: right / zoom, top: top / zoom, bottom: bottom / zoom };
}

/** How far the layer may reach, from the other cells of the row. */
function roomOf(variant: RevealVariant, layout: RevealLayout, root: HTMLElement, dotsEnd: number) {
  const box = boxOf(root);
  const row = root.closest('tr');
  const actionsCell = row?.querySelector('[data-cell=actions]');
  const key = row?.querySelector('[data-key]');
  const actions = actionsCell ? boxOf(actionsCell).left : undefined;
  const keyEnd = key ? boxOf(key).right : undefined;
  if (variant === 'b' || variant === 'e') return (actions ?? box.right) - box.left - 16;
  if (variant === 'c') return (actions ?? box.right) - box.left - 8;
  if (layout === 'narrow') return dotsEnd;
  // To the start: never over the key, so the row keeps its name.
  const room = box.left + dotsEnd - (keyEnd ?? box.left) - 16;
  return variant === 'd' ? Math.min(room, 480) : room;
}

export function SecretValueMockup({
  variant,
  layout,
  name,
  loadValue,
  defaultValue = null,
}: {
  variant: RevealVariant;
  layout: RevealLayout;
  name: string;
  loadValue: () => Promise<string>;
  defaultValue?: string | null;
}) {
  const { root, value, failed, open, loading, order, toggle, show, hide } = useReveal(loadValue, defaultValue);
  const dots = useRef<HTMLElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLElement>(null);
  const [scrolls, setScrolls] = useState(false);
  // B, C and E grow to the end, so their buttons lead and stay where they are.
  const leading = variant !== 'a' && variant !== 'd';
  const shown = open && !failed;

  // Measure the layer at its closed state, then open it in the same frame, so
  // the transition has a start. A resize measures again.
  useLayoutEffect(() => {
    const chip = root.current;
    const table = chip?.closest('[data-slot=table-container]');
    if (value === null || !chip || !table) return;
    const measure = () => {
      if (!dots.current || !layer.current || !text.current) return;
      const dotsEnd = dots.current.offsetLeft + dots.current.offsetWidth;
      const px = (property: string, size: number) => chip.style.setProperty(property, `${size}px`);
      px('--rest', chip.offsetWidth);
      px('--text-x', dots.current.offsetLeft);
      px('--tail', chip.offsetWidth - dotsEnd);
      px('--room', roomOf(variant, layout, chip, dotsEnd));
      // Rounded down, so the box never ends past the table.
      const around = boxOf(chip);
      const bounds = boxOf(table.querySelector('table') ?? table);
      px('--up', Math.floor(around.top - bounds.top));
      px('--down', Math.floor(bounds.bottom - around.bottom));
      px('--before', Math.floor(around.left - bounds.left));
      px('--after', Math.floor(bounds.right - around.right));
      if (variant === 'e') {
        // A text that fits beside the buttons needs no longer chip.
        chip.removeAttribute('data-fits');
        const range = document.createRange();
        range.selectNodeContents(text.current);
        const oneLine = text.current.scrollHeight <= 16;
        const { left, right } = boxOf(range);
        const end = dots.current.offsetLeft + right - left;
        chip.toggleAttribute('data-fits', oneLine && end <= chip.offsetWidth - 7);
      }
      // Reading the size applies the widths above. It ignores scale and clip.
      const box = getComputedStyle(layer.current);
      const height = Number.parseFloat(box.height);
      px('--full', Number.parseFloat(box.width));
      px('--height', height);
      px('--rise', Math.max((height - chip.offsetHeight) / 2, 0));
      const below = boxOf(table).bottom - around.top;
      chip.toggleAttribute('data-flip', variant === 'd' && height + 4 > below);
      const { scrollWidth, clientWidth, scrollHeight, clientHeight } = text.current;
      setScrolls(
        variant !== 'a' &&
          variant !== 'e' &&
          (scrollWidth > clientWidth + 1 || scrollHeight > clientHeight + 1),
      );
      if (variant !== 'e') markMore(text.current);
    };
    measure();
    show();
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    return () => observer.disconnect();
    // `show` is a state setter. `order` changes when a retry fails with the same message.
  }, [value, order, variant, layout]);

  // D is a floating surface: Escape or a press outside closes it. A press on
  // another value does not, so several stay open.
  useEffect(() => {
    if (variant !== 'd' || !open) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && hide();
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target as Element).closest('[data-reveal=d]')) hide();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [variant, open]);

  const controls = (
    <span className="reveal-controls inline-flex shrink-0 items-center gap-3">
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={shown ? `Hide the value of ${name}` : `Show the value of ${name}`}
        aria-busy={loading || undefined}
        className={BUTTON_CLASS}
        onClick={() => void toggle()}
      >
        {variant === 'e' ? (
          <BlinkingEye loading={loading} visible={!shown} />
        ) : (
          <span className="reveal-eye">
            <span className="reveal-icon">
              <VisibilityIcon visible={!shown} />
            </span>
            <span className="reveal-spinner" aria-hidden={!loading}>
              {loading ? <Spinner aria-label="Loading" /> : null}
            </span>
          </span>
        )}
      </Button>
      <CopyButton
        value={shown && value !== null ? value : loadValue}
        copyLabel={`Copy the value of ${name}`}
        className={BUTTON_CLASS}
      />
    </span>
  );

  return (
    <span
      ref={root}
      role="group"
      data-reveal={variant}
      data-layout={layout}
      data-open={open ? '' : undefined}
      data-loading={loading ? '' : undefined}
      className={chipChromeClass(true, layout === 'narrow' && !leading ? 'flex w-full' : undefined)}
      style={value === null ? undefined : { zIndex: 20 + order }}
    >
      {leading ? controls : null}
      <code
        ref={dots}
        aria-hidden="true"
        className={cn('reveal-dots', leading ? 'ms-1.5 me-0.5' : 'flex-1')}
      >
        {MASK}
      </code>
      {value === null ? (
        <span className="sr-only">Hidden value</span>
      ) : (
        <span className="reveal-bounds">
          <span className="reveal-origin">
            {variant === 'b' || variant === 'd' ? (
              <span className="reveal-halo" aria-hidden="true" />
            ) : null}
            <span ref={layer} className="reveal-layer">
              <code
                ref={text}
                dir="ltr"
                className="reveal-text"
                data-error={failed ? '' : undefined}
                onScroll={variant === 'e' ? undefined : (event) => markMore(event.currentTarget)}
                {...(failed ? { role: 'alert' } : {})}
                {...(scrolls
                  ? { tabIndex: 0, role: 'group', 'aria-label': `Value of ${name}` }
                  : {})}
              >
                {variant === 'c' && !failed ? <Characters value={value} /> : value}
              </code>
            </span>
          </span>
        </span>
      )}
      {variant === 'e' ? (
        <span role="status" className="sr-only">
          {loading ? 'Loading' : ''}
        </span>
      ) : null}
      {leading ? null : controls}
    </span>
  );
}

// Waits and pauses of the blink. Its motion runs on the motion tokens.
const BLINK_AFTER = 150; // a faster load shows no loading state
const BLINK_CLOSED = 140; // the lids take 120ms to close, then rest for 20ms
const BLINK_EVERY = 900;

/**
 * VisibilityIcon that blinks while `loading`: the lids close and open once every
 * 900ms. When the load ends, the lids open from where they are and the line draws.
 */
function BlinkingEye({ loading, visible }: { loading: boolean; visible: boolean }) {
  const [lids, setLids] = useState<'open' | 'closed'>('open');
  const mask = `blink-${useId().replace(/[^\w-]/g, '')}`;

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
      className="blink-eye"
      data-lids={lids}
      data-struck={visible ? undefined : ''}
    >
      <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="white" stroke="none" />
        <path d="M2 2l20 20" pathLength={1} stroke="black" strokeWidth="5" className="blink-line" />
      </mask>
      <g mask={`url(#${mask})`}>
        <g className="blink-lids">
          <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
          <circle cx="12" cy="12" r="3" />
        </g>
      </g>
      <path d="M2 2l20 20" pathLength={1} className="blink-line" />
    </svg>
  );
}

// The last character starts this long after the first, at most. It is a delay
// between characters, not a duration of one, so it has no motion token.
const SWEEP = 240;

/** One element per character. Assistive technology gets the value as one string. */
function Characters({ value }: { value: string }) {
  const line = value.replaceAll('\n', ' ');
  const step = Math.min(12, SWEEP / line.length);
  const extraDots = Math.max(MASK.length - line.length, 0);
  return (
    <>
      <span className="sr-only select-none">{value}</span>
      <span aria-hidden="true">
        {[...line].map((character, index) => (
          <span key={index} className="reveal-char" style={{ '--at': `${index * step}ms` } as React.CSSProperties}>
            {character}
          </span>
        ))}
        {Array.from({ length: extraDots }, (_, index) => (
          <span
            key={index}
            className="reveal-char inline-block w-[1ch] select-none"
            style={{ '--at': `${(line.length + index) * step}ms` } as React.CSSProperties}
          >
            {'​'}
          </span>
        ))}
      </span>
    </>
  );
}
