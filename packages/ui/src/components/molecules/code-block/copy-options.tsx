'use client';

import { Button } from '@vendure-io/ui/components/atoms/button';
import { useDirection } from '@vendure-io/ui/components/atoms/direction';
import { TooltipProvider } from '@vendure-io/ui/components/atoms/tooltip';
import { cn } from '@vendure-io/ui/lib/utils';
import { useReducedMotion } from 'motion/react';
import {
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { fillMessage } from '../../../lib/format-messages.ts';
// Relative: `copyable-text` is a sibling molecule, and `code-block/*` resolves
// relative imports only.
import { CopyStateIcon } from '../copyable-text.tsx';
import { ChipCopyTooltip } from '../id-chip-chrome.tsx';

/** One version of the block's command that the copy button offers. */
interface CodeBlockCopyOption {
  /** Short name of the version, shown on its button and in the copied feedback ("pnpm"). */
  label: string;
  /** The text written to the clipboard. */
  value: string;
}

/**
 * The `tooltip-delay` motion token, in ms: the pointer rests this long on the
 * copy button before the options open, the same beat as the first tooltip. A
 * pointer that only passes over the button opens nothing. The ui source does
 * not import the tokens package at runtime; code-block.test.tsx keeps the two
 * equal.
 */
const REST_DELAY = 350;
/**
 * The `fast` motion token, in ms: the pointer may leave the button and the
 * options this long (a path across a border) before they close.
 */
const LEAVE_DELAY = 100;
/** A touch held this long on the copy button opens the options instead of copying. */
const LONG_PRESS = 500;

/**
 * The options that slide out of the copy button: every option whose text is
 * not the one the block shows. The button itself copies the shown text.
 */
function hiddenCopyOptions(options: readonly CodeBlockCopyOption[], shown: string) {
  return options.filter((option) => option.value !== shown);
}

/** The label of the option the block shows, when one option matches it. */
function shownCopyOptionLabel(options: readonly CodeBlockCopyOption[], shown: string) {
  return options.find((option) => option.value === shown)?.label;
}

interface CopyOptionsTexts {
  copyCode: string;
  copied: string;
  copyFor: string;
  copiedFor: string;
  copyOptions: string;
}

interface CodeBlockCopyOptionsProps {
  /** The text the block shows. A click on the copy button copies it. */
  shown: string;
  /** The label of `shown`, when an option matches it. Names the copied feedback. */
  shownLabel?: string;
  /** The other versions, in the order they sit from the start edge. */
  options: readonly CodeBlockCopyOption[];
  /** Writes a text to the clipboard and reports the result. */
  onCopy: (value: string) => Promise<boolean>;
  /** True while the last copy's feedback shows. */
  copied: boolean;
  texts: CopyOptionsTexts;
}

type Opener = 'pointer' | 'keyboard';

function clearTimer(timer: { current: ReturnType<typeof setTimeout> | null }) {
  if (timer.current) clearTimeout(timer.current);
  timer.current = null;
}

/**
 * The copy button of a CodeBlock with two or more copy options. A click
 * copies what the block shows. A pointer that rests on the button, a
 * keyboard focus, or a long press opens the other options, which slide out
 * toward the start edge from under the button. The button never moves, so a
 * quick click always copies the shown text.
 *
 * Each button gives the copy feedback of the identifier chips, from the same
 * parts: `CopyStateIcon`, and a tooltip that swaps "Copy for pnpm" for
 * "Copied for pnpm" in place.
 */
function CodeBlockCopyOptions({
  shown,
  shownLabel,
  options,
  onCopy,
  copied,
  texts,
}: CodeBlockCopyOptionsProps) {
  const [opener, setOpenerState] = useState<Opener | null>(null);
  const open = opener !== null;
  // How the options last opened. It outlives the close, so a keyboard-opened
  // list also closes without motion.
  const [openedBy, setOpenedBy] = useState<Opener>('pointer');
  const setOpener = (next: Opener | null) => {
    if (next) setOpenedBy(next);
    setOpenerState(next);
  };
  // What the last copy copied: `shown`, or the label of an option. A label,
  // not an index: the list changes when the package-manager tabs change the
  // shown code.
  const [lastCopied, setLastCopied] = useState<{ shown: true } | { label: string } | null>(null);
  const reduceMotion = useReducedMotion();
  const rtl = useDirection() === 'rtl';
  const groupRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const restTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // A long press opened the options: the click that ends it does not copy.
  const swallowClick = useRef(false);
  // Escape closed the options: the focus that returns to the button does not reopen them.
  const keepClosed = useRef(false);

  useEffect(
    () => () => {
      clearTimer(restTimer);
      clearTimer(leaveTimer);
      clearTimer(pressTimer);
    },
    [],
  );

  // A tap outside closes the options. Escape closes them wherever the focus
  // is, since open options may cover the header.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (!groupRef.current?.contains(event.target as Node)) setOpenerState(null);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || groupRef.current?.contains(event.target as Node)) return;
      setOpenerState(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const copyShown = async () => {
    clearTimer(restTimer);
    if (await onCopy(shown)) setLastCopied({ shown: true });
  };
  const copyOption = async (option: CodeBlockCopyOption) => {
    if (await onCopy(option.value)) setLastCopied({ label: option.label });
  };

  const shownCopied = copied && lastCopied !== null && 'shown' in lastCopied;
  const copiedOption =
    copied && lastCopied !== null && 'label' in lastCopied ? lastCopied.label : null;
  const shownCopyText = shownLabel
    ? fillMessage(texts.copyFor, { option: shownLabel })
    : texts.copyCode;
  const shownCopiedText = shownLabel
    ? fillMessage(texts.copiedFor, { option: shownLabel })
    : texts.copied;
  let announcement = '';
  if (shownCopied) announcement = shownCopiedText;
  if (copiedOption !== null) announcement = fillMessage(texts.copiedFor, { option: copiedOption });

  const onPointerEnter = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    clearTimer(leaveTimer);
    if (open) return;
    restTimer.current = setTimeout(() => setOpener('pointer'), REST_DELAY);
  };
  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    clearTimer(restTimer);
    if (opener !== 'pointer') return;
    leaveTimer.current = setTimeout(() => setOpener(null), LEAVE_DELAY);
  };

  const onMainPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') return;
    swallowClick.current = false;
    pressTimer.current = setTimeout(() => {
      swallowClick.current = true;
      setOpener('pointer');
    }, LONG_PRESS);
  };
  const endPress = () => clearTimer(pressTimer);

  const onMainFocus = (event: FocusEvent<HTMLButtonElement>) => {
    if (keepClosed.current || open) return;
    if (event.currentTarget.matches(':focus-visible')) setOpener('keyboard');
  };

  const onGroupBlur = (event: FocusEvent) => {
    if (groupRef.current?.contains(event.relatedTarget as Node | null)) return;
    keepClosed.current = false;
    if (opener === 'keyboard') setOpener(null);
  };

  // The focus order along the row from the button toward the start edge:
  // the button, then the nearest option, then the next.
  const focusRow = () => [
    mainRef.current,
    ...optionRefs.current.slice(0, options.length).reverse(),
  ];
  // In the capture phase: an open tooltip stops Escape at its trigger, and one
  // press must close the tooltip and the options together.
  const onGroupKeyDownCapture = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    keepClosed.current = true;
    setOpener(null);
    mainRef.current?.focus();
  };
  const onGroupKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      // Escape closed the options, so it does not also close a dialog around the block.
      if (open) event.stopPropagation();
      return;
    }
    const towardStart = rtl ? 'ArrowRight' : 'ArrowLeft';
    const towardEnd = rtl ? 'ArrowLeft' : 'ArrowRight';
    if (![towardStart, towardEnd, 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const row = focusRow();
    const at = row.indexOf(document.activeElement as HTMLButtonElement | null);
    let next = at;
    if (event.key === towardStart) next = Math.min(at + 1, row.length - 1);
    if (event.key === towardEnd) next = Math.max(at - 1, 0);
    if (event.key === 'Home') next = row.length - 1;
    if (event.key === 'End') next = 0;
    if (next > 0 && !open) {
      keepClosed.current = false;
      setOpener('keyboard');
    }
    // The options are inert until the open state renders.
    requestAnimationFrame(() => row[next]?.focus());
  };

  // Closed, the surface is clipped to the button's own box, at the end edge.
  // Open, it shows in full. Under reduced motion it never grows: it fades.
  const closedClip = rtl
    ? 'inset(0px calc(100% - var(--copy-button)) 0px 0px round var(--radius-md))'
    : 'inset(0px 0px 0px calc(100% - var(--copy-button)) round var(--radius-md))';
  const clip = open || reduceMotion ? 'inset(0px round var(--radius-md))' : closedClip;
  const instant = openedBy === 'keyboard';

  return (
    // Its own provider: the first tooltip opens on the same beat as the
    // options, and the next ones open at once along the row.
    <TooltipProvider delay={REST_DELAY}>
      <div
        ref={groupRef}
        role="group"
        aria-label={texts.copyOptions}
        data-slot="code-block-copy-options"
        data-open={open || undefined}
        className="relative flex [--copy-button:--spacing(7)]"
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onKeyDownCapture={onGroupKeyDownCapture}
        onKeyDown={onGroupKeyDown}
        onBlur={onGroupBlur}
      >
        <ChipCopyTooltip
          chip={
            <Button
              ref={mainRef}
              variant="ghost"
              size="icon-sm"
              aria-label={shownCopied ? shownCopiedText : shownCopyText}
              data-slot="code-block-copy"
              // The small icon button widens its click area to 40px. Sideways it
              // would cover the nearest option, so it keeps to its own box there.
              className="relative z-10 before:w-(--button-box)"
              onFocus={onMainFocus}
              onPointerDown={onMainPointerDown}
              onPointerUp={endPress}
              onPointerCancel={endPress}
              onContextMenu={(event) => {
                if (swallowClick.current) event.preventDefault();
              }}
              onClick={() => {
                if (swallowClick.current) {
                  swallowClick.current = false;
                  return;
                }
                void copyShown();
              }}
            >
              <CopyStateIcon copied={shownCopied} />
            </Button>
          }
          copied={shownCopied}
          copyLabel={shownCopyText}
          copiedLabel={shownCopiedText}
        />
        <div
          data-slot="code-block-copy-options-surface"
          inert={!open}
          style={{ clipPath: clip }}
          className={cn(
            'bg-popover text-popover-foreground border-border absolute end-0 top-0 flex h-7 items-center gap-0.5 rounded-md border p-px pe-(--copy-button)',
            'opacity-0 data-open:opacity-100',
            // Opening: the surface shows at once and grows out of the button
            // on the strong ease-out. Closing is shorter: it slides back into
            // the button on the in-out curve and fades only in its last
            // stretch, so it never vanishes before it has moved. CSS
            // transitions run back from where they are, so a reversal mid-way
            // does not jump.
            '[transition:clip-path_var(--transition-duration-normal)_var(--ease-in-out),opacity_var(--transition-duration-fast)_var(--ease-soft)_var(--transition-duration-fast)]',
            'data-open:[transition:clip-path_var(--transition-duration-slow)_var(--ease-out),opacity_var(--transition-duration-fast)_var(--ease-soft)]',
            'motion-reduce:[transition:opacity_var(--transition-duration-popup-fade)_var(--ease-soft)] motion-reduce:data-open:[transition:opacity_var(--transition-duration-popup-fade)_var(--ease-soft)]',
            instant && 'transition-none data-open:transition-none',
          )}
          data-open={open || undefined}
        >
          {options.map((option, index) => {
            const done = copiedOption === option.label;
            const copyText = fillMessage(texts.copyFor, { option: option.label });
            const copiedText = fillMessage(texts.copiedFor, { option: option.label });
            return (
              // Each option rides out of the button with the surface: it starts
              // a little toward the end edge, under the button. The wrapper
              // moves, so the button keeps its own press and colour motion.
              <span
                key={`${option.label}-${index}`}
                data-open={open || undefined}
                className={cn(
                  'flex',
                  // Under reduced motion it only fades.
                  !reduceMotion && 'translate-x-2 rtl:-translate-x-2 data-open:translate-x-0',
                  'opacity-0 data-open:opacity-100',
                  'transition-[translate,opacity] duration-fast ease-soft data-open:duration-slow data-open:ease-out',
                  'motion-reduce:transition-opacity motion-reduce:duration-popup-fade motion-reduce:data-open:duration-popup-fade',
                  instant && 'transition-none',
                )}
              >
                <ChipCopyTooltip
                  chip={
                    <Button
                      ref={(element) => {
                        optionRefs.current[index] = element;
                      }}
                      variant="ghost"
                      size="xs"
                      tabIndex={-1}
                      data-slot="code-block-copy-option"
                      aria-label={done ? copiedText : copyText}
                      // The surface clips at its edge, so the focus ring sits inside.
                      className="text-muted-foreground hover:text-foreground rounded-sm font-medium focus-visible:-outline-offset-2"
                      onClick={() => void copyOption(option)}
                    >
                      <CopyStateIcon copied={done} className="size-3" />
                      {option.label}
                    </Button>
                  }
                  copied={done}
                  copyLabel={copyText}
                  copiedLabel={copiedText}
                />
              </span>
            );
          })}
        </div>
        <span role="status" className="sr-only">
          {announcement}
        </span>
      </div>
    </TooltipProvider>
  );
}

export { CodeBlockCopyOptions, hiddenCopyOptions, shownCopyOptionLabel };
export type { CodeBlockCopyOption, CopyOptionsTexts };
