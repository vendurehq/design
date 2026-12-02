import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../../src/components/atoms/button.tsx';
import { Spinner } from '../../src/components/atoms/spinner.tsx';
import { CopyButton } from '../../src/components/molecules/copyable-text.tsx';
import { chipChromeClass, chipIconButtonClass } from '../../src/components/molecules/id-chip-chrome.tsx';
import { VisibilityIcon } from '../../src/components/molecules/visibility-icon.tsx';
import { cn } from '../../src/lib/utils.ts';
import './secret-value-reveal.css';

// Mockups for OSS-1493. Deleted before merge; the chosen one is built into
// SecretValue. The geometry and motion are in secret-value-reveal.css.

export type RevealVariant = 'a' | 'b' | 'c' | 'd';
export type RevealLayout = 'wide' | 'narrow';

const MASK = '••••••••';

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
  const [order, setOrder] = useState(0);
  const request = useRef(0);

  async function toggle() {
    const id = ++request.current;
    if (loading) return setLoading(false);
    if (value !== null) {
      // Also while it still closes: the motion turns around from where it is.
      if (!open) setOrder(++lastShown % 20);
      return setOpen(!open);
    }
    setLoading(true);
    const loaded = await loadValue();
    if (id !== request.current) return;
    setLoading(false);
    setOrder(++lastShown % 20);
    setValue(loaded);
  }

  useEffect(() => {
    if (open || value === null) return;
    let current = true;
    const running = (root.current?.getAnimations({ subtree: true }) ?? []).filter((animation) =>
      Number.isFinite(animation.effect?.getComputedTiming().endTime),
    );
    void Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
      if (current) setValue(null);
    });
    return () => {
      current = false;
    };
  }, [open, value]);

  return { root, value, open, loading, order, toggle, show: () => setOpen(true), hide: () => setOpen(false) };
}

/** Marks a text that has more to scroll to, so its end fades. */
function markMore(text: HTMLElement) {
  const right = text.scrollWidth - text.clientWidth - text.scrollLeft;
  const below = text.scrollHeight - text.clientHeight - text.scrollTop;
  text.toggleAttribute('data-more', right > 1 || below > 1);
}

/** How far the layer may reach, from the other cells of the row. */
function roomOf(variant: RevealVariant, layout: RevealLayout, root: HTMLElement, dotsEnd: number) {
  const box = root.getBoundingClientRect();
  const row = root.closest('tr');
  const actions = row?.querySelector('[data-cell=actions]')?.getBoundingClientRect().left;
  const keyEnd = row?.querySelector('[data-key]')?.getBoundingClientRect().right;
  if (variant === 'b') return (actions ?? box.right) - box.left - 16;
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
  const { root, value, open, loading, order, toggle, show, hide } = useReveal(loadValue, defaultValue);
  const dots = useRef<HTMLElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLElement>(null);
  const [scrolls, setScrolls] = useState(false);
  // B and C grow to the end, so their buttons lead and stay where they are.
  const leading = variant === 'b' || variant === 'c';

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
      // Reading the size applies the widths above. It ignores scale and clip.
      const box = getComputedStyle(layer.current);
      const height = Number.parseFloat(box.height);
      px('--full', Number.parseFloat(box.width));
      px('--height', height);
      px('--rise', Math.max((height - chip.offsetHeight) / 2, 0));
      const below = table.getBoundingClientRect().bottom - chip.getBoundingClientRect().top;
      chip.toggleAttribute('data-flip', variant === 'd' && height + 4 > below);
      const { scrollWidth, clientWidth, scrollHeight, clientHeight } = text.current;
      setScrolls(
        variant !== 'a' && (scrollWidth > clientWidth + 1 || scrollHeight > clientHeight + 1),
      );
      markMore(text.current);
    };
    measure();
    show();
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    return () => observer.disconnect();
    // `show` is a state setter.
  }, [value, variant, layout]);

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
        aria-label={open ? `Hide the value of ${name}` : `Show the value of ${name}`}
        aria-busy={loading || undefined}
        className={BUTTON_CLASS}
        onClick={() => void toggle()}
      >
        <span className="reveal-eye">
          <span className="reveal-icon">
            <VisibilityIcon visible={!open} />
          </span>
          <span className="reveal-spinner" aria-hidden={!loading}>
            {loading ? <Spinner aria-label="Loading" /> : null}
          </span>
        </span>
      </Button>
      <CopyButton
        value={value ?? loadValue}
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
        <>
          {variant === 'b' || variant === 'd' ? (
            <span className="reveal-halo" aria-hidden="true" />
          ) : null}
          <span ref={layer} className="reveal-layer">
            <code
              ref={text}
              dir="ltr"
              className="reveal-text"
              onScroll={(event) => markMore(event.currentTarget)}
              {...(scrolls ? { tabIndex: 0, role: 'group', 'aria-label': `Value of ${name}` } : {})}
            >
              {variant === 'c' ? <Characters value={value} /> : value}
            </code>
          </span>
        </>
      )}
      {leading ? null : controls}
    </span>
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
