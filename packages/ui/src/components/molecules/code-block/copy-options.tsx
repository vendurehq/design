'use client';

import { Button } from '@vendure-io/ui/components/atoms/button';
import { useDirection } from '@vendure-io/ui/components/atoms/direction';
import { cn } from '@vendure-io/ui/lib/utils';
import { useReducedMotion } from 'motion/react';
import {
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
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
/** The least room, in px, between the open options and the edge of the block. */
const EDGE_ROOM = 4;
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
 * "Copied for pnpm" in place. The options are text without a tooltip. One
 * highlight sits behind the shown version's name. It goes to the option under
 * the pointer or the keyboard focus, and grows there to hold a copy icon, which
 * a copy turns into a check. The copy button's own icon is quiet meanwhile.
 *
 * In a block too narrow for that icon beside each name, the strip holds the
 * names only. The copy button's icon then shows the check for every version.
 * If the names still pass the edge, they also take less room around them.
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
  const [hoveredOption, setHoveredOption] = useState<string>();
  const setOpener = (next: Opener | null) => {
    if (next) setOpenedBy(next);
    // Closing under the pointer may skip its leave event.
    setHoveredOption(undefined);
    setOpenerState(next);
  };
  // What the last copy wrote, and the option that did it, if one did.
  const [lastCopied, setLastCopied] = useState<{ text: string; option?: string } | null>(null);
  const [focusedOption, setFocusedOption] = useState<string>();
  const reduceMotion = useReducedMotion();
  const rtl = useDirection() === 'rtl';
  // The strip holds the names without their icons, so the copy button shows the feedback.
  const [namesOnly, setNamesOnly] = useState(false);
  const groupRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLButtonElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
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

  // The block clips what passes its edge. Options that would pass it take less
  // room around their names, and then give up the room for their icons. Names
  // that still pass the edge take less room around them too. The width depends
  // on the labels and the actions, so it is measured: before the first open
  // frame, and again when the block or the options change their width, as
  // when a web font loads while they are open.
  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    const block = surface?.closest('[data-slot=code-block]');
    if (!open || !surface || !block) return;
    // The room between the options and the start edge of the block, in px.
    const room = () => {
      const options = surface.getBoundingClientRect();
      const edge = block.getBoundingClientRect();
      return rtl ? edge.right - options.right : options.left - edge.left;
    };
    const fit = () => {
      surface.removeAttribute('data-tight');
      surface.removeAttribute('data-names-only');
      if (room() < EDGE_ROOM) surface.setAttribute('data-tight', '');
      const withoutIcons = room() < EDGE_ROOM;
      if (withoutIcons) surface.removeAttribute('data-tight');
      surface.toggleAttribute('data-names-only', withoutIcons);
      if (withoutIcons && room() < 0) surface.setAttribute('data-tight', '');
      setNamesOnly(withoutIcons);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(block);
    observer.observe(surface);
    return () => observer.disconnect();
  }, [open, rtl]);

  const copyShown = async () => {
    if (await onCopy(shown)) setLastCopied({ text: shown });
  };
  const copyOption = async (option: CodeBlockCopyOption) => {
    onChoose?.(option);
    if (await onCopy(option.value)) setLastCopied({ text: option.value, option: option.label });
  };

  const shownCopied = copied && lastCopied?.option === undefined && lastCopied?.text === shown;
  const copiedOption = copied ? lastCopied?.option : undefined;
  // The option in use holds the one copy icon. The pointer wins over a check
  // that still shows on the option copied before.
  const pointedOption = hoveredOption ?? focusedOption;
  const iconOption = pointedOption ?? copiedOption;
  const highlighted = iconOption ?? shownLabel;
  // Without its own icon, the marked option has its check on the copy button.
  const mainShowsCheck =
    shownCopied || (namesOnly && copiedOption !== undefined && iconOption === copiedOption);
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
  const closedInset = hasActions ? '100%' : 'calc(100% - var(--copy-button))';
  const closedClip = rtl
    ? `inset(0px ${closedInset} 0px 0px round var(--radius-xl))`
    : `inset(0px 0px 0px ${closedInset} round var(--radius-xl))`;
  const clip = open || reduceMotion ? 'inset(0px round var(--radius-xl))' : closedClip;
  // At rest the highlight ends 8px after the name. It grows by 14px: the icon
  // and the 4px before it, less the 2px its end padding is smaller. Without
  // icons it has nothing to grow for.
  const nameClip = `inset(0px ${rtl ? '0px 0px var(--icon-room)' : 'var(--icon-room) 0px 0px'} round var(--radius-lg))`;
  const instant = openedBy === 'keyboard';

  return (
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
              className={cn(
                'relative z-10 before:w-(--button-box)',
                // It sits in the strip, where the one highlight marks a version.
                !hasActions && 'hover:bg-transparent',
                // One copy icon at a time: an option shows its own.
                open && pointedOption !== undefined && !namesOnly && 'opacity-40',
              )}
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
              <CopyStateIcon copied={mainShowsCheck} />
            </Button>
          }
          copied={shownCopied}
          copyLabel={shownCopyText}
          copiedLabel={shownCopiedText}
        />
        <div
          ref={surfaceRef}
          data-slot="code-block-copy-options-surface"
          inert={!open}
          style={{ clipPath: clip }}
          className={cn(
            'group/surface bg-popover text-popover-foreground border-border absolute top-0 flex h-7 items-stretch rounded-xl border ps-px',
            '[--icon-room:14px] data-names-only:[--icon-room:0px]',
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
                  // The room for the icon is the gap to the next name, so the
                  // strip and the names never move: 8px, the name, 4px, the
                  // 12px icon, 6px, and 2px to the next option.
                  className={cn(
                    'group/option relative h-full border-0 ps-2 pe-6 hover:bg-transparent focus-visible:outline-none',
                    // Tight: 3px less on each side, so the highlight's clip stays the same.
                    'group-data-tight/surface:ps-1.25 group-data-tight/surface:pe-5.25',
                    // Names only: 7px on each side of the name, and 2px to the next option.
                    'group-data-names-only/surface:ps-1.75 group-data-names-only/surface:pe-2.25',
                    // Names only and tight: 4px on each side of the name, and 2px to the next option.
                    'group-data-names-only/surface:group-data-tight/surface:ps-1',
                    'group-data-names-only/surface:group-data-tight/surface:pe-1.5',
                    // At 12px this draws the same line as the copy button's 1.75 at 16px.
                    "[&_svg:not([class*='stroke-'])]:stroke-[2.333]",
                    option.label === highlighted || current
                      ? 'text-foreground'
                      : 'text-muted-foreground',
                  )}
                  onClick={() => void copyOption(option)}
                >
                  {/* 1px inside the strip's 1px border, so the strip's xl corner and
                        this lg corner share a centre. The clip grows and shrinks it, and
                        runs back from where it is when the pointer turns. */}
                  <span
                    aria-hidden
                    data-slot="code-block-copy-option-highlight"
                    data-shown={option.label === highlighted || undefined}
                    data-grown={option.label === iconOption || undefined}
                    style={{
                      clipPath:
                        option.label === iconOption
                          ? 'inset(0px 0px 0px 0px round var(--radius-lg))'
                          : nameClip,
                    }}
                    className={cn(
                      'bg-muted pointer-events-none absolute inset-y-px start-0 end-0.5 rounded-lg opacity-0 data-shown:opacity-100',
                      'transition-[clip-path,opacity] duration-moderate ease-out motion-reduce:transition-opacity',
                      // The clip cuts an outer ring, so the focus ring sits inside.
                      'group-focus-visible/option:outline-ring group-focus-visible/option:outline-2 group-focus-visible/option:-outline-offset-2 group-focus-visible/option:outline-solid',
                      instant && 'transition-none',
                    )}
                  />
                  <span className="relative">{option.label}</span>
                  <span
                    aria-hidden
                    data-slot="code-block-copy-option-icon"
                    data-shown={option.label === iconOption || undefined}
                    className={cn(
                      'text-muted-foreground pointer-events-none absolute inset-y-0 end-2 flex items-center group-data-tight/surface:end-1.5 group-data-names-only/surface:hidden',
                      // It comes out from behind the name with the highlight.
                      'opacity-0 transition-[opacity,translate] duration-moderate ease-out data-shown:opacity-100',
                      'motion-safe:not-data-shown:-translate-x-1 motion-safe:rtl:not-data-shown:translate-x-1',
                      instant && 'transition-none',
                    )}
                  >
                    {/* Half a pixel: the strokes of a 12px icon then fill whole pixels
                          on a 1x screen, and it sits on the middle of the lowercase letters. */}
                    <CopyStateIcon
                      copied={done}
                      className="translate-x-[0.5px] translate-y-[0.5px] rtl:-translate-x-[0.5px]"
                    />
                  </span>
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
  );
}

export { CodeBlockCopyOptions, hiddenCopyOptions, shownCopyOptionLabel };
export type { CodeBlockCopyOption, CopyOptionsTexts };
