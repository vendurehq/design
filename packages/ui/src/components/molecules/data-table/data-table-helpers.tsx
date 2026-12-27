import {
  type Column,
  type ColumnDef,
  functionalUpdate,
  type OnChangeFn,
  type RowSelectionState,
  type Table,
} from '@tanstack/react-table';
import type {
  ControlledState,
  DataTableClearFilters,
  DataTableColumnMeta,
} from '@vendure-io/ui/components/molecules/data-table/data-table-types';
import * as React from 'react';
import { warnDeprecated } from '../../../lib/deprecated.ts';

// Pure, TanStack-shaped logic for the DataTable core. No JSX, and React state
// only in `useControlledTableState`, so each function is unit-testable in isolation (the getRange/clampPage
// precedent from table-pagination.tsx).

/**
 * The pending look of a range or a table body whose next content is loading:
 * after `--transition-duration-slow` (300ms) it fades to half opacity, so a
 * read that ends sooner shows nothing. Leaving pending is immediate. Under
 * reduced motion the dim still waits, then steps instead of fading. Set
 * `data-pending` on the element to turn it on.
 */
export const PENDING_CLASS =
  '[transition:opacity_var(--transition-duration-moderate)_var(--ease-soft)] data-pending:opacity-50 data-pending:[transition-delay:var(--transition-duration-slow)] motion-reduce:[transition-duration:0s]';

// biome-ignore lint/suspicious/noExplicitAny: matches TanStack's ColumnDef value-type convention
type AnyColumnDef<TData> = ColumnDef<TData, any>;

/**
 * A capability config is controlled when it carries a `value`. Controlled means
 * the prop is the source of truth on every render; uncontrolled (`defaultValue`
 * or nothing) means the core owns the state.
 */
/**
 * Warns when a capability config uses the deprecated `onChange`. The state
 * bridge calls it with TanStack's updater when `onValueChange` is not set.
 * Remove in 4.0.
 */
export function warnOnChange<T>(config: ControlledState<T> | undefined, capability: string): void {
  if (config?.onChange === undefined) return;
  warnDeprecated('DataTable', `${capability}.onChange`, `${capability}.onValueChange`);
}

export function isControlled<T>(config: ControlledState<T> | undefined): boolean {
  return config?.value !== undefined;
}

/**
 * Prepend a `select` column and append an `actions` column around the
 * consumer's data columns, keeping `columns` about data only. The display
 * columns are built in `data-table.tsx` (they render JSX); this helper owns the
 * ordering so it can be tested without a DOM.
 */
export function buildDisplayColumns<TData>(
  columns: AnyColumnDef<TData>[],
  display: { select?: AnyColumnDef<TData>; actions?: AnyColumnDef<TData> },
): AnyColumnDef<TData>[] {
  return [
    ...(display.select ? [display.select] : []),
    ...columns,
    ...(display.actions ? [display.actions] : []),
  ];
}

/**
 * Hideable data columns for the column-visibility menu. Group columns are not
 * listed because their visibility is derived from leaf columns.
 */
export function getHideableLeafColumns<TData>(table: Table<TData>): Column<TData, unknown>[] {
  return table.getAllLeafColumns().filter((column) => column.getCanHide());
}

/** Resolve a render-prop-or-node slot against the live table instance. */
/**
 * The "Clear filters" button after the chips, or undefined when it is off.
 * `emptyCell`: the table shows its empty state (no rows, not loading). The
 * button hides there unless the consumer sets `hidden`. Default click: remove
 * every applied filter.
 */
export function resolveClearFilters<TData>(
  option: boolean | DataTableClearFilters | undefined,
  table: Pick<Table<TData>, 'setColumnFilters'>,
  emptyCell: boolean,
): { hidden: boolean; onClear: () => void } | undefined {
  if (!option) return undefined;
  const config = option === true ? {} : option;
  return {
    hidden: config.hidden ?? emptyCell,
    onClear: config.onClear ?? (() => table.setColumnFilters([])),
  };
}

export function resolveSlot<TData, TSlot>(
  slot: TSlot | ((table: Table<TData>) => TSlot) | undefined,
  table: Table<TData>,
): TSlot | undefined {
  return typeof slot === 'function' ? (slot as (table: Table<TData>) => TSlot)(table) : slot;
}

/**
 * Materialise the current selection into row originals via the cross-page cache.
 * Selected ids missing from the cache (never-seen pages) are skipped rather than
 * yielding `undefined` holes.
 */
export function getSelectedOriginals<TData>(
  selection: RowSelectionState,
  cache: Map<string, TData>,
): TData[] {
  const originals: TData[] = [];
  for (const id of getSelectedRowIds(selection)) {
    const original = cache.get(id);
    if (original !== undefined) originals.push(original);
  }
  return originals;
}

/** The ids flagged `true` in a `RowSelectionState`. */
export function getSelectedRowIds(selection: RowSelectionState): string[] {
  return Object.keys(selection).filter((id) => selection[id]);
}

/**
 * How far each column must indent its header and cells, so that cell content
 * that pulls back by its own start inset (`--content-inset`) stays inside the
 * column gutter. Keyed by `data-column-id`; a column that needs no indent is
 * left out.
 *
 * Content may pull back into its start padding by up to the gutter between
 * two columns: the cell's end padding. In a middle column that reaches the
 * cell edge. The first column's start padding is the card's inset and the
 * leading column's holds the selection checkbox, so there the content keeps
 * the rest of the padding clear. A bigger pull-back (a chip with a leading
 * icon) indents the column by the rest instead, and its header and plain-text
 * cells follow.
 *
 * The measure reads boxes, so it also covers a consumer's own margin. It
 * checks the cell's first element and that element's first element (content
 * one wrapper deep). The result does not change with the indent already
 * applied, so a second measure returns the same result.
 */
export function measureColumnIndents(table: HTMLTableElement): Record<string, number> {
  const indents: Record<string, number> = {};
  // Array.from, not for…of: a consumer's lib may not type NodeList as iterable.
  const cells = Array.from(
    table.querySelectorAll<HTMLElement>(':scope > tbody > tr > td[data-column-id]'),
  );
  for (const cell of cells) {
    const id = cell.dataset.columnId;
    const first = cell.firstElementChild;
    // A pinned table's row-link overlay host comes after the content, so it is
    // first only in a cell without content elements. It is not content: its
    // overlay spans the whole row.
    const host =
      (first as HTMLElement | null)?.dataset?.slot === 'data-table-row-link-overlay-host';
    if (id == null || first == null || host) continue;
    const style = getComputedStyle(cell);
    const rtl = style.direction === 'rtl';
    const start = (rect: DOMRect) => (rtl ? -rect.right : rect.left);
    const cellStart = start(cell.getBoundingClientRect());
    const indent = Number.parseFloat(cell.style.getPropertyValue('--column-indent')) || 0;
    const padding = Number.parseFloat(style.paddingInlineStart) - indent;
    const gutter = Math.min(padding, Number.parseFloat(style.paddingInlineEnd));
    // The nearest the content may start to the cell edge, without the indent.
    const clear = padding - gutter;
    for (const content of [first, first.firstElementChild]) {
      if (content == null) continue;
      const rect = content.getBoundingClientRect();
      if (rect.width === 0) continue;
      // Rounded to a hundredth of a pixel, so float noise never moves the text.
      const need = Math.round((clear + indent - (start(rect) - cellStart)) * 100) / 100;
      if (need > (indents[id] ?? 0)) indents[id] = need;
    }
  }
  return indents;
}

/**
 * Writes the measured column indents to the header and body cells. A cell that
 * already has its indent is not touched, so a repeated measure restyles nothing.
 * `measuredIndent` returns undefined for a column without an indent, and null
 * for a column with a declared one, which React renders.
 */
export function applyColumnIndents(
  table: HTMLTableElement,
  measuredIndent: (columnId: string) => string | undefined | null,
): void {
  const cells = Array.from(
    table.querySelectorAll<HTMLElement>(':scope > * > tr > [data-column-id]'),
  );
  for (const cell of cells) {
    const indent = measuredIndent(cell.dataset.columnId as string);
    if (indent === null || cell.style.getPropertyValue('--column-indent') === (indent ?? '')) {
      continue;
    }
    if (indent === undefined) cell.style.removeProperty('--column-indent');
    else cell.style.setProperty('--column-indent', indent);
  }
}

/**
 * The side a column aligns to, from its `meta.align` (see DataTableColumnMeta).
 * TanStack types `meta` as the consumer's own ColumnMeta, so it is read loosely.
 */
export function columnAlign(meta: unknown): NonNullable<DataTableColumnMeta['align']> {
  return (meta as DataTableColumnMeta | undefined)?.align === 'end' ? 'end' : 'start';
}

/** A column's width from its `meta.width` (see DataTableColumnMeta), if it sets one. */
export function columnWidth(meta: unknown): DataTableColumnMeta['width'] {
  return cssLength((meta as DataTableColumnMeta | undefined)?.width);
}

/**
 * A column's minimum width: its `meta.minWidth`, else its `meta.width`, so a
 * set width is also a floor (see DataTableColumnMeta).
 */
export function columnMinWidth(meta: unknown): DataTableColumnMeta['minWidth'] {
  const column = meta as DataTableColumnMeta | undefined;
  return cssLength(column?.minWidth) ?? cssLength(column?.width);
}

// The `--content-inset` of a default-size StatusBadge, as status-badge.tsx
// sets it: the chip with an icon or a dot marker, and `appearance="icon"`.
// A test keeps them equal to that file.
export const STATUS_BADGE_CONTENT_INSETS = {
  'status-badge': 'calc(var(--spacing)*6.75)',
  'status-badge-dot': 'calc(var(--spacing)*5)',
  'status-icon': 'calc(var(--spacing)*6)',
} as const;

/**
 * A column's declared indent (see DataTableColumnMeta.contentInset), as the
 * `--column-indent` value: the content's pull-back past the cell's gutter
 * (TableCell's `px-2`), or none. Undefined when the meta sets no inset, so
 * the table measures it instead.
 */
export function columnContentIndent(meta: unknown): string | undefined {
  const inset = (meta as DataTableColumnMeta | undefined)?.contentInset;
  const length =
    typeof inset === 'number'
      ? `${inset}px`
      : typeof inset === 'string'
        ? (STATUS_BADGE_CONTENT_INSETS[inset as keyof typeof STATUS_BADGE_CONTENT_INSETS] ?? inset)
        : undefined;
  return length == null ? undefined : `max(0px, calc(${length} - var(--spacing)*2))`;
}

function cssLength(value: unknown): number | string | undefined {
  return typeof value === 'number' || typeof value === 'string' ? value : undefined;
}

/**
 * Bridge a capability config to a `[value, onChange]` pair TanStack can consume
 * as fully controlled. Controlled configs (`value`) are the source of truth every
 * render; uncontrolled configs (`defaultValue` or nothing) get internal state the
 * core owns, with any `onValueChange` observing. This fixes the donor's
 * seed-then-emit bug: the prop, not a one-time seed, drives every render.
 * TanStack's updater is resolved here, so `onValueChange` gets the next value.
 */
export function useControlledTableState<T>(
  config: ControlledState<T> | undefined,
  fallback: T,
): readonly [T, OnChangeFn<T>] {
  const controlled = config?.value !== undefined;
  const [internal, setInternal] = React.useState<T>(config?.defaultValue ?? fallback);
  const value = controlled ? (config?.value as T) : internal;
  // Updates in one tick build on each other before the next render.
  const latest = React.useRef(value);
  latest.current = value;
  const onChange = React.useCallback<OnChangeFn<T>>(
    (updater) => {
      const next = functionalUpdate(updater, latest.current);
      latest.current = next;
      if (!controlled) setInternal(next);
      // The deprecated `onChange` gets TanStack's updater, as it did before
      // `onValueChange`; `onValueChange` wins when both are set.
      if (config?.onValueChange) config.onValueChange(next);
      else config?.onChange?.(updater);
    },
    [controlled, config],
  );
  return [value, onChange] as const;
}
