// Mockup for OSS-1664. Delete this folder before design#491 is merged.
import { CheckIcon, TerminalIcon } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Button, ButtonLabelSwap } from '../../src/components/atoms/button.tsx';
import { TooltipProvider } from '../../src/components/atoms/tooltip.tsx';
import { CodeBlock, type PackageManager } from '../../src/components/molecules/code-block.tsx';
import {
  getStoredPackageManager,
  setStoredPackageManager,
  subscribeToPackageManager,
} from '../../src/components/molecules/code-block/package-manager-storage.ts';
import {
  PACKAGE_MANAGERS,
  transformCommand,
} from '../../src/components/molecules/code-block/transform-command.tsx';
import { CopyStateIcon } from '../../src/components/molecules/copyable-text.tsx';
import { ChipCopyTooltip } from '../../src/components/molecules/id-chip-chrome.tsx';
import { useCopy } from '../../src/hooks/use-copy.ts';
import { cn } from '../../src/lib/utils.ts';

type Variant = 'A' | 'B' | 'C' | 'D';

const LEAVE_DELAY = 100;

/** The swap of `CopyStateIcon`, for a check that has no copy icon under it. */
const checkSwap = 'text-success-text size-3 transition-[opacity,scale,filter] duration-moderate ease-out';
const checkOut = 'opacity-0 motion-safe:scale-25 motion-safe:blur-[4px]';

/**
 * The place of an icon beside an option's name. The option has the same room
 * on both sides of its name, so the name is centred without an icon and does
 * not move with one.
 */
const iconPlace = 'pointer-events-none absolute inset-y-0 start-1 flex items-center';

/** The muted fill of mockup C. One element, which travels to the active option. */
function SlidingFill({
  target,
  checked,
}: {
  target: HTMLButtonElement | null;
  checked: boolean;
}) {
  const [box, setBox] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    if (!target) return;
    const measure = () => setBox({ left: target.offsetLeft, width: target.offsetWidth });
    measure();
    // The names change width when the web font loads.
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    return () => observer.disconnect();
  }, [target]);
  if (!box) return null;
  return (
    <span
      aria-hidden
      className="bg-muted pointer-events-none absolute top-px left-0 h-6 rounded-sm motion-safe:transition-[translate,width] motion-safe:duration-slow motion-safe:ease-drawer"
      style={{ width: box.width, translate: `${box.left}px 0` }}
    >
      <span className={iconPlace}>
        {/* It waits until the fill has almost arrived, and leaves without a wait. */}
        <CheckIcon
          className={cn(checkSwap, checked ? 'motion-safe:delay-(--transition-duration-moderate)' : checkOut)}
        />
      </span>
    </span>
  );
}

function CopyOptions({
  variant,
  command,
  manager,
  pinned,
}: {
  variant: Variant;
  command: string;
  manager: PackageManager;
  pinned: boolean;
}) {
  const { copied, copy } = useCopy();
  // The one place that shows the feedback: the copy button, or one option.
  const [copiedBy, setCopiedBy] = useState<'button' | PackageManager>('button');
  const [opener, setOpener] = useState<'pointer' | 'keyboard' | null>(null);
  const [instant, setInstant] = useState(false);
  const [hovered, setHovered] = useState<PackageManager | null>(null);
  const [activeOption, setActiveOption] = useState<HTMLButtonElement | null>(null);
  const reduceMotion = useReducedMotion();
  const groupRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Partial<Record<PackageManager, HTMLButtonElement | null>>>({});
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const keepClosed = useRef(false);
  const open = pinned || opener !== null;

  useEffect(() => () => clearTimeout(leaveTimer.current), []);
  useLayoutEffect(() => setActiveOption(optionRefs.current[manager] ?? null), [manager]);

  const openBy = (next: 'pointer' | 'keyboard') => {
    setInstant(next === 'keyboard');
    setOpener(next);
  };
  const copiedOption = copied && copiedBy !== 'button' ? copiedBy : null;
  const buttonCopied = copied && copiedBy === 'button';

  const copyFrom = async (source: 'button' | PackageManager) => {
    setCopiedBy(source);
    if (source !== 'button') setStoredPackageManager(source);
    await copy(transformCommand(command, source === 'button' ? manager : source));
  };

  const onPointerEnter = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(leaveTimer.current);
    if (!open) openBy('pointer');
  };
  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    leaveTimer.current = setTimeout(() => {
      setOpener((current) => (current === 'pointer' ? null : current));
    }, LEAVE_DELAY);
  };
  const onKeyDownCapture = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && opener) {
      keepClosed.current = true;
      setOpener(null);
      mainRef.current?.focus();
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (!open) openBy('keyboard');
    const row = [...PACKAGE_MANAGERS.map((pm) => optionRefs.current[pm]), mainRef.current];
    const at = row.indexOf(document.activeElement as HTMLButtonElement);
    const next = Math.min(Math.max(at + (event.key === 'ArrowLeft' ? -1 : 1), 0), row.length - 1);
    requestAnimationFrame(() => row[next]?.focus());
  };

  // Mockup D: the option that holds the one icon.
  const holder = copiedOption ?? hovered ?? manager;
  const holderIndex = PACKAGE_MANAGERS.indexOf(holder);

  return (
    <TooltipProvider delay={0}>
      <div
        ref={groupRef}
        role="group"
        aria-label="Copy options"
        className="relative flex [--copy-button:--spacing(7)]"
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onKeyDownCapture={onKeyDownCapture}
        onBlur={(event) => {
          if (groupRef.current?.contains(event.relatedTarget)) return;
          keepClosed.current = false;
          if (opener === 'keyboard') setOpener(null);
        }}
      >
        <ChipCopyTooltip
          chip={
            <Button
              ref={mainRef}
              variant="ghost"
              size="icon-sm"
              data-mockup="copy"
              aria-label={`${buttonCopied ? 'Copied' : 'Copy'} for ${manager}`}
              className="relative z-10 before:w-(--button-box)"
              onFocus={(event) => {
                if (keepClosed.current || open) return;
                if (event.currentTarget.matches(':focus-visible')) openBy('keyboard');
              }}
              onClick={() => void copyFrom('button')}
            >
              <CopyStateIcon copied={buttonCopied} />
            </Button>
          }
          copied={buttonCopied}
          copyLabel={`Copy for ${manager}`}
          copiedLabel={`Copied for ${manager}`}
        />
        <div
          inert={!open}
          data-open={open || undefined}
          style={{
            clipPath:
              open || reduceMotion
                ? 'inset(0px round var(--radius-md))'
                : 'inset(0px 0px 0px calc(100% - var(--copy-button)) round var(--radius-md))',
          }}
          className={cn(
            'bg-popover text-popover-foreground border-border absolute end-0 top-0 flex h-7 items-center gap-0.5 rounded-md border p-px pe-(--copy-button)',
            'opacity-0 data-open:opacity-100',
            '[transition:clip-path_var(--transition-duration-normal)_var(--ease-in-out),opacity_var(--transition-duration-fast)_var(--ease-soft)_var(--transition-duration-fast)]',
            'data-open:[transition:clip-path_var(--transition-duration-slow)_var(--ease-out),opacity_var(--transition-duration-fast)_var(--ease-soft)]',
            'motion-reduce:[transition:opacity_var(--transition-duration-popup-fade)_var(--ease-soft)] motion-reduce:data-open:[transition:opacity_var(--transition-duration-popup-fade)_var(--ease-soft)]',
            instant && 'transition-none data-open:transition-none',
          )}
          onPointerLeave={() => setHovered(null)}
        >
          {variant === 'C' && (
            <SlidingFill target={activeOption} checked={copiedOption === manager} />
          )}
          {PACKAGE_MANAGERS.map((pm, index) => {
            const current = pm === manager;
            const done = pm === copiedOption;
            return (
              <Button
                key={pm}
                ref={(element) => {
                  optionRefs.current[pm] = element;
                }}
                variant="ghost"
                size="xs"
                tabIndex={-1}
                data-mockup={pm}
                aria-label={`${done ? 'Copied' : 'Copy'} for ${pm}`}
                aria-current={current || undefined}
                className={cn(
                  'relative rounded-sm font-medium focus-visible:-outline-offset-2',
                  variant === 'B' ? 'px-2.5' : 'px-5',
                  // C: only the choice has a fill, so a hover changes the text alone.
                  variant === 'C' && 'bg-transparent hover:bg-transparent',
                  current ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                  current && variant !== 'C' && 'bg-muted',
                )}
                onPointerEnter={() => setHovered(pm)}
                onFocus={() => setHovered(pm)}
                onBlur={() => setHovered(null)}
                onClick={() => void copyFrom(pm)}
              >
                {variant === 'A' && (
                  <span aria-hidden className={iconPlace}>
                    <CheckIcon className={cn(checkSwap, !done && checkOut)} />
                  </span>
                )}
                {variant === 'D' && (
                  // The icon does not cross the names. It leaves the old option
                  // and arrives at the new one, both a little in the direction of travel.
                  <span
                    aria-hidden
                    className={cn(
                      iconPlace,
                      'text-muted-foreground transition-[opacity,translate] duration-moderate ease-out',
                      pm !== holder && 'opacity-0',
                      index < holderIndex && 'motion-safe:translate-x-1',
                      index > holderIndex && 'motion-safe:-translate-x-1',
                    )}
                  >
                    <CopyStateIcon copied={done} className="[&_svg]:size-3" />
                  </span>
                )}
                {variant === 'B' ? (
                  <ButtonLabelSwap labels={[pm, 'Copied']} active={done ? 1 : 0} />
                ) : (
                  <span className="relative">{pm}</span>
                )}
              </Button>
            );
          })}
        </div>
        <span role="status" className="sr-only">
          {copied && `Copied for ${copiedOption ?? manager}`}
        </span>
      </div>
    </TooltipProvider>
  );
}

/** A code block with one mockup of the copy options. `pinned` keeps the options open. */
export function MockupBlock({
  variant,
  command,
  pinned = false,
}: {
  variant: Variant;
  command: string;
  pinned?: boolean;
}) {
  const manager = useSyncExternalStore<PackageManager>(
    subscribeToPackageManager,
    getStoredPackageManager,
    () => 'npm',
  );
  return (
    <div className="bg-card border-border overflow-hidden rounded-md border">
      <div className="bg-muted/50 border-border box-content flex h-11 items-center justify-between border-b px-3">
        <div className="text-muted-foreground flex items-center gap-1.5 text-sm">
          <TerminalIcon className="size-3.5" />
          <span>Terminal</span>
        </div>
        <CopyOptions variant={variant} command={command} manager={manager} pinned={pinned} />
      </div>
      <CodeBlock language="bash" hideHeader className="rounded-none border-0">
        {transformCommand(command, manager)}
      </CodeBlock>
    </div>
  );
}
