import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../../src/components/atoms/button.tsx';
import { CopyButton } from '../../src/components/molecules/copyable-text.tsx';
import { chipChromeClass, chipIconButtonClass } from '../../src/components/molecules/id-chip-chrome.tsx';
import { cn } from '../../src/lib/utils.ts';
import './secret-value-reveal.css';

// Mockup for OSS-1493. Deleted before merge, when it is built into SecretValue.
// The motion is in secret-value-reveal.css.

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
function useReveal(loadValue: () => Promise<string>) {
  const root = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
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

  return { root, value, failed, open, loading, order, toggle, show: () => setOpen(true) };
}

/**
 * The place of an element in CSS pixels. `getBoundingClientRect` includes a CSS
 * `zoom`, and a length set from it would be zoomed twice.
 */
function boxOf(element: Element, ofContents = false) {
  let of: Element | Range = element;
  if (ofContents) {
    of = document.createRange();
    of.selectNodeContents(element);
  }
  const zoom = element.currentCSSZoom ?? 1;
  const { left, right } = of.getBoundingClientRect();
  return { left: left / zoom, right: right / zoom };
}

const FADE = 32; // the length of the Table's own scroll cue
const GAP = 8; // between the text and the soft end, and before the next content

/**
 * How long the chip gets for a text that ends at `need`. In its own cell it is
 * as long as the text and ends hard. Over other cells it always covers whole
 * cells and fades in the gap after them, so no cut word shows next to it.
 */
function layerFor(chip: HTMLElement, need: number) {
  const start = boxOf(chip).left;
  const cells: Element[] = [];
  let cell = chip.closest('td')?.nextElementSibling;
  while (cell && !cell.matches('[data-cell=actions]')) {
    cells.push(cell);
    cell = cell.nextElementSibling;
  }
  const contents = cells.map((covered) => {
    const { left, right } = boxOf(covered, true);
    return { left: left - start, right: right - start };
  });
  const room = (cell ? boxOf(cell).left - start : chip.offsetWidth) - GAP;
  const own = contents[0] ? contents[0].left - 2 * GAP : room;
  if (need + GAP <= own) return { full: Math.max(need + GAP, chip.offsetWidth), fade: 0, scrolls: false };
  for (const [index, { right }] of contents.entries()) {
    const next = contents[index + 1];
    if (!next) break;
    const full = next.left - GAP;
    const fade = Math.min(FADE, full - right);
    if (need + GAP <= full - fade) return { full, fade, scrolls: false };
  }
  const fade = Math.min(FADE, room - (contents.at(-1)?.right ?? 0));
  return { full: room, fade, scrolls: need + GAP > room - fade };
}

export function SecretValueMockup({
  name,
  loadValue,
}: {
  name: string;
  loadValue: () => Promise<string>;
}) {
  const { root, value, failed, open, loading, order, toggle, show } = useReveal(loadValue);
  const dots = useRef<HTMLElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLElement>(null);
  const [scrolls, setScrolls] = useState(false);
  const shown = open && !failed;

  // Measure the layer at its closed state, then open it in the same frame, so
  // the transition has a start. A resize measures again.
  useLayoutEffect(() => {
    const chip = root.current;
    const table = chip?.closest('[data-slot=table-container]');
    if (value === null || !chip || !table) return;
    const measure = () => {
      if (!dots.current || !layer.current || !text.current) return;
      const { left, right } = boxOf(text.current, true);
      const need = Math.ceil(dots.current.offsetLeft + right - left);
      const { full, fade, scrolls } = layerFor(chip, need);
      const px = (property: string, size: number) => chip.style.setProperty(property, `${size}px`);
      px('--rest', chip.offsetWidth);
      px('--text-x', dots.current.offsetLeft);
      px('--full', full);
      px('--fade', fade);
      setScrolls(scrolls);
      // Reading a style applies the lengths above before the chip opens.
      void getComputedStyle(layer.current).maskImage;
      void getComputedStyle(text.current).opacity;
    };
    measure();
    show();
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    return () => observer.disconnect();
    // `show` is a state setter. `order` changes when a retry fails with the same message.
  }, [value, order]);

  return (
    <span
      ref={root}
      role="group"
      data-reveal=""
      data-open={open ? '' : undefined}
      data-loading={loading ? '' : undefined}
      className={chipChromeClass(true)}
      style={value === null ? undefined : { zIndex: 20 + order }}
    >
      {/* The chip grows to the end, so the buttons lead and stay where they are. */}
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
          <BlinkingEye loading={loading} visible={!shown} />
        </Button>
        <CopyButton
          value={shown && value !== null ? value : loadValue}
          copyLabel={`Copy the value of ${name}`}
          className={BUTTON_CLASS}
        />
      </span>
      <code ref={dots} aria-hidden="true" className="reveal-dots ms-1.5 me-0.5">
        {MASK}
      </code>
      {value === null ? (
        <span className="sr-only">Hidden value</span>
      ) : (
        <>
          <span ref={layer} className="reveal-layer">
            <code
              ref={text}
              dir="ltr"
              className="reveal-text"
              data-error={failed ? '' : undefined}
              data-scrolls={scrolls ? '' : undefined}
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
              {...(failed ? { role: 'alert' } : {})}
              {...(scrolls
                ? { tabIndex: 0, role: 'group', 'aria-label': `Value of ${name}` }
                : {})}
            >
              {/* One line: a line break shows as a space. Copy gives the value as it is. */}
              {value.replaceAll(/\r?\n/g, ' ')}
            </code>
          </span>
          <span aria-hidden="true" className="reveal-ring" />
        </>
      )}
      <span role="status" className="sr-only">
        {loading ? 'Loading' : ''}
      </span>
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
