import { useFormatSettings } from '@vendure-io/ui/components/molecules/format-provider';

// Every English default text in the library, nested by component. A component
// that gains a text adds its group here; the `FormatMessages` type follows.
// List the new texts in the FormatProvider section of `docs/ui-components.md`.
const defaultMessages = {
  breadcrumb: {
    /** The loading row of a crumb menu, and the pending crumb's status. */
    loading: 'Loading…',
    /** The row of a BreadcrumbSearchMenu that reads the options again. */
    retry: 'Retry',
    /** BreadcrumbSearchMenu's row when the search matches no option. */
    empty: 'No results.',
    /** BreadcrumbSearchMenu's search placeholder. `{label}` is the menu's `label`, in lower case. */
    search: 'Find {label}…',
    /** Screen-reader text of BreadcrumbEllipsis. */
    more: 'More',
  },
  codeBlock: {
    copyCode: 'Copy code',
    copied: 'Copied!',
    /** Header of a shell block with no filename and no package-manager tabs. */
    terminal: 'Terminal',
    /** Header of a block with no filename and no language. */
    code: 'Code',
    showLess: 'Show less',
    /** `{count}` is the number of hidden lines, formatted with `FormatProvider`'s `locale`. */
    showMore: 'Show {count} more lines',
  },
  combobox: {
    /** Announced while a page of options loads. */
    loading: 'Loading…',
    /** Accessible name of ComboboxInput's icon-only open button. */
    open: 'Open options',
    /** Accessible name of the icon-only clear button. */
    clear: 'Clear',
    /** Accessible name of a ComboboxChip's remove button. */
    remove: 'Remove',
  },
  comboboxFreeText: {
    /** Announced by the field's spinner while suggestions load. */
    loading: 'Loading…',
  },
  confirmDialog: {
    /** Screen-reader text of the spinner while the confirm action runs. */
    loading: 'Loading',
  },
  copyButton: {
    copy: 'Copy',
    copied: 'Copied',
  },
  loadingState: {
    /** Screen-reader text of the loading region. */
    loading: 'Loading…',
  },
  multiSelect: {
    /** Stands in for the selected values while the options load. */
    loading: 'Loading…',
  },
  passwordInput: {
    showPassword: 'Show password',
    hidePassword: 'Hide password',
  },
  secretValue: {
    /** Screen-reader text of the spinner while the value loads. */
    loading: 'Loading',
  },
  searchTrigger: {
    label: 'Search',
    /** Added to the accessible name in brackets: "Search (command palette)". */
    commandPalette: 'command palette',
  },
  statCard: {
    /** Read before the delta when it rose; the arrow is visual-only. */
    up: 'up',
    /** Read before the delta when it fell. */
    down: 'down',
    /** Screen-reader text while the value loads (`value={undefined}`). */
    loading: 'Loading value',
  },
  money: {
    /** Screen-reader text while the amount loads (`value={undefined}`). */
    loading: 'Loading amount',
  },
  anonymizedToken: {
    /** Screen-reader text while the token loads (`value={undefined}`). */
    loading: 'Loading token',
  },
  dateTime: {
    /** Screen-reader text while the date loads (`value={undefined}`). */
    loading: 'Loading date',
  },
  relativeTime: {
    /** Screen-reader text while the time loads (`value={undefined}`). */
    loading: 'Loading time',
  },
  elapsedTime: {
    /** Screen-reader text while the start loads (`from={undefined}`). */
    loading: 'Loading duration',
  },
  datePicker: {
    /** Accessible name of the button that clears the date. */
    clear: 'Clear date',
  },
  dateTimePicker: {
    /** Accessible name of the button that clears the date and time. */
    clear: 'Clear date and time',
    /** Accessible name of the time field. */
    time: 'Time',
  },
  dateRangePicker: {
    /** Accessible name of the button that clears the range. */
    clear: 'Clear date range',
  },
  fileDropzone: {
    typeNotAccepted: 'This file type is not accepted.',
    /** `{size}` is the largest allowed size, in the `byte`, `kilobyte` or `megabyte` unit. */
    fileTooLarge: 'File size must be {size} or smaller.',
    /** `{max}` is the file limit. Used when it is more than one. */
    tooManyFiles: 'You can select up to {max} files.',
    /** `{max}` is the file limit. Used when it is one. */
    tooManyFilesOne: 'You can select up to {max} file.',
    /** Shown when `validateFile` throws. */
    validationFailed: 'This file could not be validated.',
    /** Replaces the drop prompt while `validateFile` runs. */
    checking: 'Checking files…',
    /** Placed before the `accept` list. */
    accepted: 'Accepted:',
    /** Accessible name of a file's remove button. `{name}` is the file name. */
    remove: 'Remove {name}',
    /** File size units. The number follows `FormatProvider`'s `locale`. */
    byte: 'B',
    kilobyte: 'KB',
    megabyte: 'MB',
  },
  dataTable: {
    /** Placeholder and accessible name of the filter editor's default value input. */
    filterValue: 'Value',
    /** The row of a loaded table with no rows. */
    empty: 'No results',
    /** Accessible name of the header checkbox. */
    selectAllRows: 'Select all rows',
    /** Tooltip on the header checkbox while not every row on the page is selected. */
    selectAllOnPage: 'Select all on this page',
    /** Tooltip on the header checkbox while every row on the page is selected. */
    clearPageSelection: 'Clear selection on this page',
    /** Accessible name of a row's checkbox. `{row}` is the 1-based row number. */
    selectRow: 'Select row {row}',
    /** Screen-reader header of the row actions column. */
    rowActions: 'Open row actions',
    /** DataTableViewOptions' trigger. */
    columnsTrigger: 'Columns',
    /** DataTableViewOptions' menu heading. */
    columnsHeading: 'Toggle columns',
    /** DataTableAddFilter's trigger. */
    addFilter: 'Add filter',
    /** The button that clears every filter. */
    clearFilters: 'Clear filters',
    /** Accessible name of an applied filter's remove button. `{column}` is the column's label. */
    removeFilter: 'Remove {column} filter',
    /** Accessible name of a sortable header. `{column}` is the column's label. */
    sortLabel: 'Sort by {column}',
    /** The chip that holds the filters past `inlineChipLimit`. `{count}` is their number. */
    filtersCollapsed: '{count} filters',
  },
  tablePagination: {
    /** Accessible name of the prev/next navigation landmark. */
    nav: 'Pagination',
    /** Accessible name of the previous-page control. */
    previous: 'Go to previous page',
    /** Accessible name of the next-page control. */
    next: 'Go to next page',
    /** Visible and accessible name of the page-size selector. */
    pageSize: 'Items per page',
    /** The range text. `{start}`, `{end}` and `{total}` are formatted numbers. */
    range: '{start}–{end} of {total}',
    /** The range text of an empty list. */
    rangeEmpty: '0 of 0',
  },
  dialog: {
    /** Accessible name of the ✕, and the text of DialogFooter's Close button. */
    close: 'Close',
  },
  sheet: {
    /** Accessible name of the ✕. */
    close: 'Close',
  },
  sidebar: {
    /** Screen-reader title of the mobile Sidebar's sheet. */
    mobileTitle: 'Sidebar',
    /** Screen-reader description of the mobile Sidebar's sheet. */
    mobileDescription: 'Displays the mobile sidebar.',
    /** Accessible name of SidebarTrigger and SidebarRail, and SidebarRail's tooltip. */
    toggle: 'Toggle Sidebar',
  },
  carousel: {
    /** Screen-reader text of CarouselPrevious. */
    previous: 'Previous slide',
    /** Screen-reader text of CarouselNext. */
    next: 'Next slide',
  },
  command: {
    /** Screen-reader title of CommandDialog. */
    title: 'Command Palette',
    /** Screen-reader description of CommandDialog. */
    description: 'Search for a command to run...',
  },
};

type DefaultMessages = typeof defaultMessages;
type MessageGroup = keyof DefaultMessages;

/**
 * The texts an app passes to `FormatProvider`'s `messages`. Every group and
 * every text is optional; a missing one falls back to English. An unknown
 * group or text is a type error.
 */
type FormatMessages = {
  [Group in MessageGroup]?: { [Key in keyof DefaultMessages[Group]]?: string };
};

type ResolvedMessages<Group extends MessageGroup> = {
  [Key in keyof DefaultMessages[Group]]: string;
};

/**
 * The texts of one component, resolved in a fixed order: the component's own
 * label prop (`overrides`) → `FormatProvider`'s `messages` → the English
 * default. Without a provider it returns the English defaults, so it is safe
 * on the server and in tests.
 *
 * ```tsx
 * const t = useMessages('passwordInput', {
 *   showPassword: showPasswordLabel,
 *   hidePassword: hidePasswordLabel,
 * });
 * ```
 */
function useMessages<Group extends MessageGroup>(
  group: Group,
  overrides?: Partial<Record<keyof DefaultMessages[Group], string | undefined>>,
): ResolvedMessages<Group> {
  const fromProvider = useFormatSettings().messages?.[group];
  const resolved = { ...defaultMessages[group] } as Record<string, string>;
  for (const layer of [fromProvider, overrides] as (
    | Record<string, string | undefined>
    | undefined
  )[]) {
    if (!layer) continue;
    for (const [key, text] of Object.entries(layer)) {
      if (text !== undefined) resolved[key] = text;
    }
  }
  return resolved as ResolvedMessages<Group>;
}

export { defaultMessages, useMessages };
export type { FormatMessages };

/** Replaces each `{key}` in a message with its value. An unknown key stays as written. */
function fillMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export { fillMessage };
