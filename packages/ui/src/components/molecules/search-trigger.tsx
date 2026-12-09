'use client';

import { Kbd } from '@vendure-io/ui/components/atoms/kbd';
import { useIsApplePlatform } from '@vendure-io/ui/hooks/use-apple-platform';
import { cn } from '@vendure-io/ui/lib/utils';
import { SearchIcon } from 'lucide-react';
import type * as React from 'react';
import { useMessages } from '../../lib/format-messages.ts';

type SearchTriggerCollapse = 'md' | 'never' | 'always';
type SearchTriggerWidth = 'default' | 'full';

// The v3 look: a button that looks like a field. 28px high, 220px wide, on
// the muted fill with a 1px inset hairline and the lg radius. The 14px text
// is `foreground-secondary`: muted text on the muted fill is under 4.5:1.
// The icon is 14px and quieter than the text (55%). Hover steps the fill up
// to `accent` in 120ms. No press scale: it is a field, not a button, to
// the eye. Focus is the system's 2px ring, 2px out.
const fieldClass = [
  'group/search-trigger inline-flex h-7 w-55 shrink-0 cursor-pointer flex-wrap content-start items-center gap-2 overflow-clip rounded-lg bg-muted ps-2.5 pe-1.5 text-sm text-foreground-secondary inset-ring inset-ring-border outline-none select-none',
  'transition-colors duration-quick ease-soft hover:bg-accent',
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  '[&_svg]:pointer-events-none [&_svg]:shrink-0',
];

// Collapsed: a 28px ghost icon button, the size of the SidebarTrigger next
// to it on a narrow top bar. The label and the shortcut leave the box; the
// accessible name stays. `ps-0 pe-0`, not `px-0`: tailwind-merge does not
// let `px-0` override the field's `ps-*`/`pe-*`.
const collapsed = {
  box: 'w-7 bg-transparent ps-0 pe-0 inset-ring-0 hover:bg-muted',
  hidden: 'hidden',
};

// `full` fills the container and may shrink with it, such as a sidebar that
// opens from its icon rail. The shortcut hint then shows only while the label
// and the hint both fit (see the row below).
const widthClasses: Record<SearchTriggerWidth, string> = {
  default: '',
  full: 'w-full min-w-0 shrink',
};

const collapseClasses: Record<SearchTriggerCollapse, { box: string; hidden: string }> = {
  md: {
    box: 'max-md:w-7 max-md:bg-transparent max-md:ps-0 max-md:pe-0 max-md:inset-ring-0 max-md:hover:bg-muted',
    hidden: 'max-md:hidden',
  },
  never: { box: '', hidden: '' },
  always: collapsed,
};

interface SearchTriggerProps extends Omit<React.ComponentProps<'button'>, 'children'> {
  /** The placeholder word in the field. @default `messages.searchTrigger.label`, 'Search' */
  label?: string;
  /**
   * The letter of the shortcut that opens the palette. The trigger shows it
   * after ⌘ on Apple platforms and after Ctrl elsewhere. It only shows the
   * shortcut: the consumer binds the key, as it opens the palette. `null`
   * shows no shortcut. @default 'K'
   */
  shortcutKey?: string | null;
  /**
   * When the field shrinks to an icon button.
   * - `md` (default): below 768px, where the Sidebar turns into a sheet.
   * - `never`: always the field.
   * - `always`: always the icon button.
   * @default 'md'
   */
  collapse?: SearchTriggerCollapse;
  /**
   * How wide the field is.
   * - `default`: 220px.
   * - `full`: the width of its container, such as the top of a sidebar.
   * The collapsed icon button stays 28px either way.
   * @default 'default'
   */
  width?: SearchTriggerWidth;
}

/**
 * The search field in a top bar. It is a button: a click opens the command
 * palette (the consumer's `onClick`). The shortcut hint shows at the end
 * when there is room beside the label.
 */
function SearchTrigger({
  className,
  label: labelProp,
  shortcutKey = 'K',
  collapse = 'md',
  width = 'default',
  'aria-label': ariaLabel,
  ...props
}: SearchTriggerProps) {
  const apple = useIsApplePlatform();
  const { label, commandPalette } = useMessages('searchTrigger', { label: labelProp });
  const { box, hidden } = collapseClasses[collapse];

  return (
    <button
      type="button"
      data-slot="search-trigger"
      aria-haspopup="dialog"
      aria-label={ariaLabel ?? `${label} (${commandPalette})`}
      aria-keyshortcuts={
        shortcutKey ? `${apple ? 'Meta' : 'Control'}+${shortcutKey.toUpperCase()}` : undefined
      }
      className={cn(fieldClass, widthClasses[width], box, className)}
      {...props}
    >
      {/* Fit the label at its natural width before fitting the shortcut.
          The full-height row keeps a wrapped shortcut entirely outside the clip. */}
      <span className="flex h-full min-w-0 flex-auto items-center justify-center gap-2">
        <SearchIcon
          aria-hidden
          className="size-3.5 opacity-55 transition-opacity duration-quick ease-soft group-hover/search-trigger:opacity-85"
        />
        <span className={cn('min-w-0 flex-1 truncate text-start', hidden)}>{label}</span>
      </span>
      {shortcutKey ? (
        <Kbd
          aria-hidden
          className={cn(
            'h-4.5 shrink-0 bg-transparent whitespace-nowrap text-foreground-secondary inset-ring-input',
            hidden,
          )}
        >
          {apple ? `⌘${shortcutKey.toUpperCase()}` : `Ctrl ${shortcutKey.toUpperCase()}`}
        </Kbd>
      ) : null}
    </button>
  );
}

export { SearchTrigger };
export type { SearchTriggerCollapse, SearchTriggerProps, SearchTriggerWidth };
