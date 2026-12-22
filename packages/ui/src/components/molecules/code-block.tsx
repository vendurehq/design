'use client';

import { Button } from '@vendure-io/ui/components/atoms/button';
import { DirectionProvider } from '@vendure-io/ui/components/atoms/direction';
import { ScrollArea, ScrollBar } from '@vendure-io/ui/components/atoms/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@vendure-io/ui/components/atoms/tooltip';
import { useCopyFeedback } from '@vendure-io/ui/components/molecules/copy-feedback-provider';
import { useFormatSettings } from '@vendure-io/ui/components/molecules/format-provider';
import { useCopy } from '@vendure-io/ui/hooks/use-copy';
import { cn } from '@vendure-io/ui/lib/utils';
import { ChevronDownIcon, ChevronUpIcon, CodeIcon, FileIcon, TerminalIcon } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
// Relative imports: `code-block/*` is closed in the package exports, so a
// `@vendure-io/ui/...` self-reference to these modules fails in consumers.
import type { ClipboardSource } from '../../lib/clipboard.ts';
import { useMessages } from '../../lib/format-messages.ts';
import {
  copyTextOf,
  highlightCode,
  normalizeLanguage,
  type SupportedLanguage,
} from '../../lib/highlight.ts';
import {
  type CodeBlockCopyOption,
  CodeBlockCopyOptions,
  hiddenCopyOptions,
  shownCopyOptionLabel,
} from './code-block/copy-options.tsx';
import { FileTypeIcon, matchFileTypeIcon } from './code-block/file-type-icons.tsx';
import {
  choosePackageManager,
  packageManagerSource,
} from './code-block/package-manager-storage.ts';
import { processCode } from './code-block/process-code.ts';
import {
  isPackageManagerCommand,
  PACKAGE_MANAGERS,
  type PackageManager,
  transformCommand,
} from './code-block/transform-command.tsx';
import { CopyStateIcon } from './copyable-text.tsx';
import { ChipCopyTooltip } from './id-chip-chrome.tsx';

/**
 * The texts of a CodeBlock. Each one falls back to `FormatProvider`'s
 * `messages.codeBlock`, then to English.
 */
interface CodeBlockLabels {
  /** Label of the copy button. @default `messages.codeBlock.copyCode`, "Copy code" */
  copyCode?: string;
  /** Label of the copy button after a copy. @default `messages.codeBlock.copied`, "Copied!" */
  copied?: string;
  /** Header of a package-manager block with no filename. @default `messages.codeBlock.terminal`, "Terminal" */
  terminal?: string;
  /** Header of a block with no filename and no language. @default `messages.codeBlock.code`, "Code" */
  code?: string;
  /** Label of the button that collapses a long block. @default `messages.codeBlock.showLess`, "Show less" */
  showLess?: string;
  /**
   * Label of the button that expands a long block. `{count}` is replaced by the
   * number of hidden lines, formatted with `FormatProvider`'s `locale`.
   * @default `messages.codeBlock.showMore`, "Show {count} more lines"
   */
  showMore?: string;
  /**
   * Name of a copy option's button, and name and tooltip of the copy button
   * when an option matches the shown code. `{option}` is replaced by the option's
   * label. @default `messages.codeBlock.copyFor`, "Copy for {option}"
   */
  copyFor?: string;
  /**
   * Feedback after a copy option, or after the copy button when an option
   * matches the shown code. `{option}` is replaced by the option's label.
   * @default `messages.codeBlock.copiedFor`, "Copied for {option}"
   */
  copiedFor?: string;
  /** Name of the group of the copy button and its options. @default `messages.codeBlock.copyOptions`, "Copy options" */
  copyOptions?: string;
}

type CodeBlockTexts = Required<CodeBlockLabels>;

type CodeBlockProps = Omit<ComponentProps<'div'>, 'children'> & {
  /**
   * The code to render, as a plain string. Anything else (elements, numbers)
   * would stringify uselessly, so the type rejects it.
   */
  children?: string;
  /** Programming language for syntax highlighting */
  language?: string;
  /**
   * Filename shown in the header (overrides a `// filename:` first-line directive).
   */
  filename?: string;
  /**
   * Hide the header bar completely, with the copy button, copy options and
   * `actions` in it. `compact` keeps those controls, also when both are set.
   */
  hideHeader?: boolean;
  /**
   * The small form for a command: no header bar, less padding, and the copy
   * button at the end of the first line. The copy options and `actions` sit
   * there too. A filename does not show. A long line scrolls, as in the full
   * block. Add `wrap` to show all of it. @default false
   */
  compact?: boolean;
  /**
   * Wrap long lines to the width of the block instead of scrolling them
   * sideways. Only the display changes: a copy has the same text, with no line
   * breaks added. @default false
   */
  wrap?: boolean;
  /**
   * Offer the npm, pnpm, yarn and bun versions of a shell block that contains
   * npm/npx commands. The versions come from the npm command and work like
   * package-manager `copyOptions`, which win when both are set. @default false
   */
  packageManagerSwitcher?: boolean;
  /** Extra toolbar actions rendered before the built-in copy button. Compose with CodeBlockAction. */
  actions?: ReactNode;
  /**
   * Called after a successful copy. Wire your toast here. The DS never toasts.
   * Function props can't cross an RSC boundary — when rendering from a server
   * component, omit this and mount `CopyFeedbackProvider` instead; it is the
   * fallback when no prop is passed.
   */
  onCopied?: () => void;
  /** Called when the clipboard write fails. Falls back to `CopyFeedbackProvider`. */
  onCopyError?: (error: Error) => void;
  /**
   * Other versions of the command, for example the same command for bun, npm
   * and pnpm. With two or more, a pointer on the copy button, a keyboard focus
   * or a long press slides them out. A click on the copy button copies the
   * shown code. With none or one, the copy button is the plain button.
   *
   * When every `label` is a package manager (`npm`, `pnpm`, `yarn`, `bun`) and
   * the code is one of the values, the block shows the reader's package
   * manager, npm on the first visit. Choosing an option copies it and makes it
   * the default of every package-manager block, kept in localStorage. A block
   * without a version for the default shows its own code. An app that keeps
   * the choice itself sets `packageManager` instead.
   *
   * Other options only copy: the shown code stays. The options sit beside the
   * copy button, so `hideHeader` without `compact` hides them.
   */
  copyOptions?: readonly CodeBlockCopyOption[];
  /**
   * The package manager a package-manager block shows (see `copyOptions` and
   * `packageManagerSwitcher`), for an app that keeps the choice itself, for
   * example per project. The block then neither reads nor changes the stored
   * default of the other blocks. A block without a version for it shows its own
   * code. Set it from `onPackageManagerChange`. Other blocks ignore it.
   */
  packageManager?: PackageManager;
  /**
   * Called when the reader chooses a package manager other than the current
   * one in a package-manager block, with or without `packageManager`.
   */
  onPackageManagerChange?: (packageManager: PackageManager) => void;
  /** Translate the texts of the header, the copy button and the expander. Each text also reads `FormatProvider`'s `messages.codeBlock`. */
  labels?: CodeBlockLabels;
};

interface CodeBlockActionProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

const COLLAPSE_THRESHOLD = 40; // Lines needed to trigger collapse
const COLLAPSED_HEIGHT = 300; // px height when collapsed (roughly 15-20 lines)

/**
 * The package manager a block shows: the app's `controlled` one, or else the
 * reader's. A client render starts with the stored one. A server render and its
 * hydration start with npm.
 */
function usePackageManager(controlled: PackageManager | undefined) {
  const { subscribe, getSnapshot, getServerSnapshot } = packageManagerSource(controlled);
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** The versions of a package-manager block, or null when the block is not one. */
function packageManagerOptions(
  code: string,
  copyOptions: readonly CodeBlockCopyOption[] | undefined,
  derive: boolean,
): readonly CodeBlockCopyOption[] | null {
  if (copyOptions && copyOptions.length >= 2) {
    const all = copyOptions.every(({ label }) => PACKAGE_MANAGERS.some((pm) => pm === label));
    return all && copyOptions.some(({ value }) => value === code) ? copyOptions : null;
  }
  if (!derive) return null;
  return PACKAGE_MANAGERS.map((pm) => ({ label: pm, value: transformCommand(code, pm) }));
}

/**
 * Escape HTML special characters for safe display (fallback)
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Puts a `<br>` in each empty line of Shiki's HTML. An empty line is an empty
 * grid row with no height, and a text selection skips it. A `min-height` would
 * give the height only. Token text is escaped, so only line elements match.
 */
function fillBlankLines(html: string): string {
  return html.replace(/(<span class="line[^"]*">)(?=<\/span>)/g, '$1<br>');
}

const darkModeClassNames = cn(
  'dark:[&_.shiki]:!text-[var(--shiki-dark)]',
  'dark:[&_.shiki]:![font-style:var(--shiki-dark-font-style)]',
  'dark:[&_.shiki]:![font-weight:var(--shiki-dark-font-weight)]',
  'dark:[&_.shiki]:![text-decoration:var(--shiki-dark-text-decoration)]',
  'dark:[&_.shiki_span]:!text-[var(--shiki-dark)]',
  'dark:[&_.shiki_span]:![font-style:var(--shiki-dark-font-style)]',
  'dark:[&_.shiki_span]:![font-weight:var(--shiki-dark-font-weight)]',
  'dark:[&_.shiki_span]:![text-decoration:var(--shiki-dark-text-decoration)]',
);

const lineHighlightClassNames = cn(
  '[&_.line.highlighted]:bg-code-highlight',
  '[&_.line.highlighted]:after:bg-code-highlight-accent',
  '[&_.line.highlighted]:after:absolute',
  '[&_.line.highlighted]:after:left-0',
  '[&_.line.highlighted]:after:top-0',
  '[&_.line.highlighted]:after:bottom-0',
  '[&_.line.highlighted]:after:w-0.5',
);

const lineDiffClassNames = cn(
  '[&_.line.diff]:after:absolute',
  '[&_.line.diff]:after:left-0',
  '[&_.line.diff]:after:top-0',
  '[&_.line.diff]:after:bottom-0',
  '[&_.line.diff]:after:w-0.5',
  '[&_.line.diff.add]:bg-code-diff-add',
  '[&_.line.diff.add]:after:bg-code-diff-add-accent',
  '[&_.line.diff.remove]:bg-code-diff-remove',
  '[&_.line.diff.remove]:after:bg-code-diff-remove-accent',
);

const lineFocusedClassNames = cn(
  '[&_code:has(.focused)_.line]:blur-[2px]',
  '[&_code:has(.focused)_.line.focused]:blur-none',
);

// On a tinted line the word takes the card fill and a line under it in the
// highlight colour. A second tint on top of the line's tint would take the text
// below 4.5:1. The word is inline, so its border does not make the line higher.
const wordHighlightClassNames = cn(
  '[&_.highlighted-word]:bg-code-highlight',
  '[&_.line:is(.highlighted,.diff)_.highlighted-word]:bg-card',
  '[&_.line:is(.highlighted,.diff)_.highlighted-word]:border-b',
  '[&_.line:is(.highlighted,.diff)_.highlighted-word]:border-code-highlight-accent',
);

/**
 * Tooltip icon-button used for code-block toolbar actions. Compose these into the `actions` slot of {@link CodeBlock}.
 */
function CodeBlockAction({ icon, label, onClick, disabled }: CodeBlockActionProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClick}
            aria-label={label}
            disabled={disabled}
            className={cn(disabled && 'cursor-not-allowed opacity-50')}
          />
        }
      >
        {icon}
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}

interface CodeBlockToolbarProps {
  onCopy: () => void;
  isCopied: boolean;
  actions?: ReactNode;
  texts: CodeBlockTexts;
}

function CodeBlockToolbar({ onCopy, isCopied, actions, texts }: CodeBlockToolbarProps) {
  return (
    <div className="flex items-center gap-0.5">
      {actions}
      {/* The copy feedback of every copy surface: the icon crossfades to a
          check, and the tooltip stays open and swaps its text in place. */}
      <ChipCopyTooltip
        chip={
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onCopy}
            aria-label={isCopied ? texts.copied : texts.copyCode}
          >
            <CopyStateIcon copied={isCopied} />
          </Button>
        }
        copied={isCopied}
        copyLabel={texts.copyCode}
        copiedLabel={texts.copied}
      />
    </div>
  );
}

/** The filename of the header. When it is cut, a tooltip shows it in full. */
function HeaderFilename({ filename }: { filename: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <Tooltip
      open={open}
      onOpenChange={(next) => {
        const text = ref.current;
        setOpen(next && text !== null && text.scrollWidth > text.clientWidth);
      }}
    >
      <TooltipTrigger render={<span ref={ref} className="truncate" />}>{filename}</TooltipTrigger>
      <TooltipContent className="break-all">{filename}</TooltipContent>
    </Tooltip>
  );
}

interface CodeBlockHeaderProps {
  filename?: string;
  language?: string;
  isCommand?: boolean;
  toolbar: ReactNode;
  texts: CodeBlockTexts;
}

function CodeBlockHeader({ filename, language, isCommand, toolbar, texts }: CodeBlockHeaderProps) {
  const getLabel = () => {
    if (filename) {
      const fileTypeIcon = matchFileTypeIcon(filename);
      return (
        <div className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-sm">
          {fileTypeIcon ? (
            <FileTypeIcon icon={fileTypeIcon} />
          ) : (
            <FileIcon className="size-3.5 shrink-0" />
          )}
          <HeaderFilename filename={filename} />
        </div>
      );
    }

    if (isCommand) {
      return (
        <div className="text-muted-foreground flex items-center gap-1.5 text-sm">
          <TerminalIcon className="size-3.5" />
          <span>{texts.terminal}</span>
        </div>
      );
    }

    return (
      <div className="text-muted-foreground flex items-center gap-1.5 text-sm">
        <CodeIcon className="size-3.5" />
        <span>{language ? language.charAt(0).toUpperCase() + language.slice(1) : texts.code}</span>
      </div>
    );
  };

  return (
    // One height for every header, whatever it holds: 44px and the border. The
    // content is centred in it and never stretches it, so blocks with the same
    // code have the same height.
    <div
      data-slot="code-block-header"
      className="group/code-header bg-muted/50 border-border box-content flex h-11 items-center justify-between gap-2 border-b px-3"
    >
      {/* In a narrow block the open copy options reach the label. It fades out
          then, so no half of a word shows beside them. */}
      <div className="flex min-w-0 items-center gap-2 transition-opacity duration-fast ease-soft @max-[30rem]:group-has-[[data-slot=code-block-copy-options][data-open]]/code-header:opacity-0">
        {getLabel()}
      </div>
      <div className="shrink-0">{toolbar}</div>
    </div>
  );
}

interface FadeOverlayProps {
  visible: boolean;
}

function FadeOverlay({ visible }: FadeOverlayProps) {
  return (
    <div
      className={cn(
        'from-card pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t to-transparent transition-opacity duration-slow',
        visible ? 'opacity-100' : 'opacity-0',
      )}
      aria-hidden="true"
    />
  );
}

interface ExpandButtonProps {
  isExpanded: boolean;
  hiddenLineCount: number;
  onToggle: () => void;
  texts: CodeBlockTexts;
}

function ExpandButton({ isExpanded, hiddenLineCount, onToggle, texts }: ExpandButtonProps) {
  const { locale } = useFormatSettings();
  return (
    <div className="border-border bg-muted/30 flex items-center justify-center border-t py-2">
      <Button
        variant="ghost"
        size="sm"
        onClick={onToggle}
        className="text-muted-foreground hover:text-foreground gap-1.5 text-xs"
      >
        {isExpanded ? (
          <>
            <ChevronUpIcon className="size-3.5" />
            {texts.showLess}
          </>
        ) : (
          <>
            <ChevronDownIcon className="size-3.5" />
            {texts.showMore.replace(
              '{count}',
              new Intl.NumberFormat(locale).format(hiddenLineCount),
            )}
          </>
        )}
      </Button>
    </div>
  );
}

const codeBlockContentClassName = cn(
  'bg-transparent text-sm',
  '[&_pre]:py-4',
  '[&_.shiki]:!bg-transparent',
  // Shiki's <pre> takes keyboard focus. The card clips anything outside it,
  // so the ring sits 2px inside the code area.
  '[&_pre:focus-visible]:outline-solid [&_pre:focus-visible]:outline-2 [&_pre:focus-visible]:-outline-offset-2 [&_pre:focus-visible]:outline-ring',
  // The code sizes to its longest line, so the ScrollArea viewport scrolls it.
  // A scrolling <code> inside the viewport could not take keyboard focus.
  '[&_code]:w-max',
  '[&_code]:min-w-full',
  '[&_code]:grid',
  '[&_code]:bg-transparent',
  '[&_.line]:px-4',
  '[&_.line]:w-full',
  '[&_.line]:relative',
);

// A one-line command is 40px high inside the border: its text and the 28px
// copy button beside it share one centre line.
const compactClassNames = cn('[&_pre]:py-2.5', '[&_.line]:px-3');

// The code takes the width of the block instead of its longest line. A word
// that is longer than a line, such as a URL, breaks inside.
const wrapClassNames = cn(
  '[&_pre]:whitespace-pre-wrap',
  '[&_pre]:wrap-anywhere',
  '[&_code]:w-full',
  '[&_code]:grid-cols-1',
);

interface SyntaxHighlightedContentProps {
  code: string;
  language: SupportedLanguage;
}

function SyntaxHighlightedContent({ code, language }: SyntaxHighlightedContentProps) {
  const [highlight, setHighlight] = useState<
    (SyntaxHighlightedContentProps & { html: string }) | null
  >(null);

  useEffect(() => {
    let active = true;
    const showHighlight = (html: string) => {
      if (active) setHighlight({ code, language, html });
    };

    highlightCode(code, language)
      .then((html) => showHighlight(fillBlankLines(html)))
      .catch((error) => {
        if (!active) return;
        console.error('Shiki highlighting failed:', error);
        showHighlight(`<pre class="shiki"><code>${escapeHtml(code)}</code></pre>`);
      });

    return () => {
      active = false;
    };
  }, [code, language]);

  const html = highlight?.code === code && highlight.language === language ? highlight.html : null;
  // React sets `innerHTML` again when this object changes. A new `<pre>` loses
  // the focus, the text selection and the scroll position, so keep the object
  // until the HTML changes.
  const markup = useMemo(() => (html ? { __html: html } : null), [html]);
  if (!markup) {
    // Show fallback while loading
    return (
      <pre className="shiki py-4">
        <code className="grid w-max min-w-full bg-transparent">
          {code.split('\n').map((line, i) => (
            <span key={i} className="line relative w-full px-4">
              {line || <br />}
            </span>
          ))}
        </code>
      </pre>
    );
  }

  return <div dangerouslySetInnerHTML={markup} />;
}

/**
 * Shiki-highlighted code block with a header, copy button, collapse/expand for
 * long snippets, and an optional choice of package manager behind the copy button.
 * Highlighting is lazy (a shared highlighter singleton + per-snippet cache), and
 * line/diff/focus/word decorations use Shiki's `[!code ...]` notations. The DS
 * never toasts. Wire `onCopied`/`onCopyError` to your own feedback — or, when
 * rendering from server components (where function props can't be passed),
 * mount `CopyFeedbackProvider` once and leave the props off.
 */
export function CodeBlock({
  className,
  language,
  filename,
  children,
  hideHeader = false,
  compact = false,
  wrap = false,
  packageManagerSwitcher = false,
  actions,
  onCopied,
  onCopyError,
  labels,
  copyOptions,
  packageManager,
  onPackageManagerChange,
  ...props
}: CodeBlockProps) {
  const texts = useMessages('codeBlock', labels);
  const { copied, copy } = useCopy();
  const copyFeedback = useCopyFeedback();
  const currentManager = usePackageManager(packageManager);
  const [isExpanded, setIsExpanded] = useState(false);
  // Under reduced motion the code area opens and closes without a height
  // animation; the fade overlay still fades.
  const reduceMotion = useReducedMotion();

  const rawCode = children ?? '';

  const { cleanCode, extractedFilename } = useMemo(
    () => processCode(rawCode, language),
    [rawCode, language],
  );

  const displayFilename = filename || extractedFilename;

  const isShellLanguage =
    language?.toLowerCase() === 'bash' ||
    language?.toLowerCase() === 'shell' ||
    language?.toLowerCase() === 'sh';
  const derivesCommands =
    packageManagerSwitcher && isShellLanguage && isPackageManagerCommand(cleanCode);
  const managerOptions = useMemo(
    () => packageManagerOptions(cleanCode, copyOptions, derivesCommands),
    [cleanCode, copyOptions, derivesCommands],
  );
  const isCommand = managerOptions !== null;
  const shownManagerOption =
    managerOptions?.find(({ label }) => label === currentManager) ??
    managerOptions?.find(({ value }) => value === cleanCode);
  const displayCode = shownManagerOption?.value ?? cleanCode;

  const lineCount = useMemo(() => displayCode.split('\n').length, [displayCode]);
  const isCollapsible = lineCount > COLLAPSE_THRESHOLD;
  const hiddenLineCount = lineCount - Math.floor(COLLAPSED_HEIGHT / 24); // Approximate visible lines based on line height

  const lastCopy = useRef<ClipboardSource>('');

  const copyText = async (text: string) => {
    // A copy option is copied exactly. Other code leaves out its notations.
    const isOption =
      copyOptions && copyOptions.length >= 2 && copyOptions.some(({ value }) => value === text);
    const source = isOption
      ? text
      : copyTextOf(text, normalizeLanguage(isCommand ? 'bash' : language));
    lastCopy.current = source;
    // A copy that waits for the highlighter must not overwrite a later one.
    const load = async (): Promise<string> => {
      let current: ClipboardSource;
      let loaded: string;
      do {
        current = lastCopy.current;
        loaded = typeof current === 'string' ? current : await current();
      } while (current !== lastCopy.current);
      return loaded;
    };
    const ok = await copy(typeof source === 'string' ? source : load);
    if (ok) (onCopied ?? copyFeedback.onCopied)?.();
    else (onCopyError ?? copyFeedback.onCopyError)?.(new Error('Failed to copy to the clipboard'));
    return ok;
  };
  const handleCopy = async () => {
    await copyText(displayCode);
  };

  // A package-manager block keeps every version in its place and marks the
  // shown one, so a choice never moves the options under the pointer. Other
  // options only copy, and the shown one is the copy button itself.
  const otherCopyOptions =
    copyOptions && copyOptions.length >= 2 ? hiddenCopyOptions(copyOptions, displayCode) : [];
  const strip = managerOptions ?? otherCopyOptions;
  const offersChoice = strip.some(({ value }) => value !== displayCode);

  const toolbar = offersChoice ? (
    <CodeBlockCopyOptions
      shown={displayCode}
      shownLabel={shownManagerOption?.label ?? shownCopyOptionLabel(copyOptions ?? [], displayCode)}
      options={strip}
      actions={actions}
      onChoose={
        managerOptions
          ? ({ label }) =>
              choosePackageManager(label as PackageManager, {
                controlled: packageManager,
                current: currentManager,
                onChange: onPackageManagerChange,
              })
          : undefined
      }
      onCopy={copyText}
      copied={copied}
      texts={texts}
    />
  ) : (
    <CodeBlockToolbar onCopy={handleCopy} isCopied={copied} actions={actions} texts={texts} />
  );

  const showCollapsed = isCollapsible && !isExpanded;

  const codeArea = (
    <div className={cn('relative', compact && 'min-w-0 flex-1')}>
      <motion.div
        className="overflow-hidden"
        initial={false}
        animate={{
          height: showCollapsed ? COLLAPSED_HEIGHT : 'auto',
        }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : {
                duration: 0.3,
                ease: [0.4, 0, 0.2, 1],
              }
        }
      >
        {/* Code reads left to right in every page direction. The header
            mirrors with the page; the code area and its scroll do not. The
            provider tells the ScrollArea, which reads it for its scroll
            position. */}
        <DirectionProvider direction="ltr">
          <ScrollArea dir="ltr" className="w-full whitespace-nowrap">
            <div
              className={cn(
                codeBlockContentClassName,
                compact && compactClassNames,
                wrap && wrapClassNames,
                lineHighlightClassNames,
                lineDiffClassNames,
                lineFocusedClassNames,
                wordHighlightClassNames,
                darkModeClassNames,
              )}
            >
              <SyntaxHighlightedContent
                code={displayCode}
                language={normalizeLanguage(isCommand ? 'bash' : language)}
              />
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </DirectionProvider>
      </motion.div>
      <FadeOverlay visible={showCollapsed} />
    </div>
  );

  return (
    <div
      data-slot="code-block"
      {...props}
      className={cn(
        'bg-card not-prose border-border @container relative w-full overflow-hidden rounded-md border text-sm lg:text-base',
        // The open copy options take less room in a narrow block. Longer names
        // or more actions can still need more than its width. Then they reach
        // past the edge instead of being cut.
        compact && 'has-[[data-slot=code-block-copy-options][data-open]]:overflow-visible',
        className,
      )}
    >
      {!hideHeader && !compact && (
        <CodeBlockHeader
          filename={displayFilename}
          language={language}
          isCommand={isCommand}
          toolbar={toolbar}
          texts={texts}
        />
      )}

      {compact ? (
        <div className="flex items-start">
          {codeArea}
          <div data-slot="code-block-toolbar" className="shrink-0 p-1.5">
            {toolbar}
          </div>
        </div>
      ) : (
        codeArea
      )}

      {isCollapsible && (
        <ExpandButton
          isExpanded={isExpanded}
          hiddenLineCount={hiddenLineCount}
          onToggle={() => setIsExpanded(!isExpanded)}
          texts={texts}
        />
      )}
    </div>
  );
}

export { CodeBlockAction };
export type {
  CodeBlockProps,
  CodeBlockActionProps,
  CodeBlockCopyOption,
  CodeBlockLabels,
  PackageManager,
};
