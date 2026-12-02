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
  type ReactNode,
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
 * The `fast` motion token, in ms: the pointer may leave the button and the
 * options this long (a path across a border) before they close. The ui source
 * does not import the tokens package at runtime; copy-options.test.tsx keeps
 * the two equal.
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

/**
 * In a block too narrow for four package managers (340px, or 372px with one
 * action), the room beside each name is 18px, not 22px. The icon stays in its
 * middle.
 */
const COMPACT = {
  alone: { option: '@max-[21.25rem]:px-4.5', icon: '@max-[21.25rem]:start-0.75' },
  withActions: { option: '@max-[23.25rem]:px-4.5', icon: '@max-[23.25rem]:start-0.75' },
};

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
  /** The label of `shown`, when an option matches it. Names the copy button. */
  shownLabel?: string;
  /** The versions in the strip, in the order they sit from the start edge. The one with `shownLabel` is marked. */
  options: readonly CodeBlockCopyOption[];
  /** The block's own toolbar actions. They sit before the copy button, and the options open before them. */
  actions?: ReactNode;
  /** Called when an option is chosen, before its copy. A package-manager block switches its shown code here. */
  onChoose?: (option: CodeBlockCopyOption) => void;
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
 * copies what the block shows. A pointer on the button, a keyboard focus, or a
 * long press opens the options, which slide out toward the start edge from
 * under the button. The button never moves, so a quick click always copies the
 * shown text.
 *
 * The copy button gives the copy feedback of the identifier chips, from the
 * same parts: `CopyStateIcon`, and a tooltip that swaps "Copy for pnpm" for
 * "Copied for pnpm" in place. The options are text without a tooltip. One copy
 * icon goes to the option under the pointer or the keyboard focus, and turns
 * into a check there. A copy shows its feedback in one place: the button or the
 * option that did it.
 */
function CodeBlockCopyOptions({
  shown,
  shownLabel,
  options,
  actions,
  onChoose,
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
  // What the last copy wrote, and the option that did it, if one did.
  const [lastCopied, setLastCopied] = useState<{ text: string; option?: string } | null>(null);
  const [hoveredOption, setHoveredOption] = useState<string>();
  const [focusedOption, setFocusedOption] = useState<string>();
  const reduceMotion = useReducedMotion();
  const rtl = useDirection() === 'rtl';
  const groupRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // A long press opened the options: the click that ends it does not copy.
  const swallowClick = useRef(false);
  // Escape closed the options: the focus that returns to the button does not reopen them.
  const keepClosed = useRef(false);

  useEffect(
    () => () => {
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
    if (await onCopy(shown)) setLastCopied({ text: shown });
  };
  const copyOption = async (option: CodeBlockCopyOption) => {
    onChoose?.(option);
    if (await onCopy(option.value)) setLastCopied({ text: option.value, option: option.label });
  };

  const shownCopied = copied && lastCopied?.option === undefined && lastCopied?.text === shown;
  const copiedOption = copied ? lastCopied?.option : undefined;
  // The option that holds the one icon. At rest it is the shown version.
  const iconOption = copiedOption ?? hoveredOption ?? focusedOption ?? shownLabel;
  const iconIndex = options.findIndex((option) => option.label === iconOption);
  const shownCopyText = shownLabel
    ? fillMessage(texts.copyFor, { option: shownLabel })
    : texts.copyCode;
  const shownCopiedText = shownLabel
    ? fillMessage(texts.copiedFor, { option: shownLabel })
    : texts.copied;
  let announcement = '';
  if (shownCopied) announcement = shownCopiedText;
  if (copiedOption !== undefined)
    announcement = fillMessage(texts.copiedFor, { option: copiedOption });

  const onPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && !open) setOpener('pointer');
  };
  // The actions lie between the button and the options. They do not open the
  // options, but the pointer crosses them without closing the options.
  const onToolbarPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') clearTimer(leaveTimer);
  };
  const onToolbarPointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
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
  // With actions it starts beside them, so it is clipped to nothing there.
  // Open, it shows in full. Under reduced motion it never grows: it fades.
  const hasActions = Boolean(actions);
  const compact = hasActions ? COMPACT.withActions : COMPACT.alone;
  const closedInset = hasActions ? '100%' : 'calc(100% - var(--copy-button))';
  const closedClip = rtl
    ? `inset(0px ${closedInset} 0px 0px round var(--radius-md))`
    : `inset(0px 0px 0px ${closedInset} round var(--radius-md))`;
  const clip = open || reduceMotion ? 'inset(0px round var(--radius-md))' : closedClip;
  const instant = openedBy === 'keyboard';

  return (
    // Its own provider: the copy button's tooltip opens together with the options.
    <TooltipProvider delay={0}>
      <div
        className="relative flex items-center gap-0.5 [--copy-button:--spacing(7)]"
        onPointerEnter={onToolbarPointerEnter}
        onPointerLeave={onToolbarPointerLeave}
      >
        {actions}
        <div
          ref={groupRef}
          role="group"
          aria-label={texts.copyOptions}
          data-slot="code-block-copy-options"
          data-open={open || undefined}
          className="flex"
          onPointerEnter={onPointerEnter}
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
              'bg-popover text-popover-foreground border-border absolute top-0 flex h-7 items-center gap-0.5 rounded-md border p-px',
              // Without actions it holds the copy button at its end. With them
              // it ends before the first action and covers none.
              hasActions ? 'end-full me-0.5' : 'end-0 pe-(--copy-button)',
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
              const current = option.label === shownLabel;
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
                  <Button
                    ref={(element) => {
                      optionRefs.current[index] = element;
                    }}
                    variant="ghost"
                    size="xs"
                    tabIndex={-1}
                    data-slot="code-block-copy-option"
                    aria-label={fillMessage(done ? texts.copiedFor : texts.copyFor, {
                      option: option.label,
                    })}
                    aria-current={current || undefined}
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'mouse') setHoveredOption(option.label);
                    }}
                    onPointerLeave={() => setHoveredOption(undefined)}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(':focus-visible'))
                        setFocusedOption(option.label);
                    }}
                    onBlur={() => setFocusedOption(undefined)}
                    // The surface clips at its edge, so the focus ring sits inside.
                    className={cn(
                      // 22px on both sides of the name, so it stays centred and
                      // never moves. The icon is 12px, with 5px on each side of it.
                      'relative rounded-sm px-5.5 font-medium focus-visible:-outline-offset-2',
                      compact.option,
                      // At 12px this draws the same line as the copy button's 1.75 at 16px.
                      "[&_svg:not([class*='stroke-'])]:stroke-[2.333]",
                      current
                        ? 'bg-muted text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                    onClick={() => void copyOption(option)}
                  >
                    {/* The icon does not cross the names. It leaves one option and
                        arrives at the next, both a little in the direction of travel. */}
                    <span
                      aria-hidden
                      data-slot="code-block-copy-option-icon"
                      data-shown={index === iconIndex || undefined}
                      className={cn(
                        'text-muted-foreground pointer-events-none absolute inset-y-0 start-1.25 flex items-center',
                        compact.icon,
                        'opacity-0 transition-[opacity,translate] duration-moderate ease-out data-shown:opacity-100',
                        // The arrow keys move it without motion.
                        instant && 'transition-none',
                        index < iconIndex &&
                          'motion-safe:translate-x-1 motion-safe:rtl:-translate-x-1',
                        iconIndex >= 0 &&
                          index > iconIndex &&
                          'motion-safe:-translate-x-1 motion-safe:rtl:translate-x-1',
                      )}
                    >
                      {/* Half a pixel: the strokes of a 12px icon then fill whole
                          pixels on a 1x screen. The icon then has 6px to the edge and
                          6px to the first letter, and sits on the middle of the
                          lowercase letters. */}
                      <CopyStateIcon
                        copied={done}
                        className="translate-x-[0.5px] translate-y-[0.5px] rtl:-translate-x-[0.5px]"
                      />
                    </span>
                    {option.label}
                  </Button>
                </span>
              );
            })}
          </div>
          <span role="status" className="sr-only">
            {announcement}
          </span>
        </div>
      </div>
    </TooltipProvider>
  );
}

export { CodeBlockCopyOptions, hiddenCopyOptions, shownCopyOptionLabel };
export type { CodeBlockCopyOption, CopyOptionsTexts };
