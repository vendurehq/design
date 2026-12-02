'use client';

import type { Table } from '@tanstack/react-table';
import { Button } from '@vendure-io/ui/components/atoms/button';
import { Input } from '@vendure-io/ui/components/atoms/input';
import { Popover, PopoverContent, PopoverTrigger } from '@vendure-io/ui/components/atoms/popover';
import { Chip } from '@vendure-io/ui/components/molecules/chip';
import type {
  DataTableFilterColumn,
  DataTableFilterValue,
} from '@vendure-io/ui/components/molecules/data-table/data-table-types';
import { cn } from '@vendure-io/ui/lib/utils';
import { ChevronLeftIcon, ListFilterIcon } from 'lucide-react';
import * as React from 'react';
import { fillMessage, useMessages } from '../../../lib/format-messages.ts';

// The two filter surfaces. `DataTableAddFilter` is the core-owned column picker
// + value editor (rendered only when `filters.columns` is declared).
// `DataTableAppliedFilters` is the chip row — an applied filter is a `Chip` with
// `onRemove`, by decision there is no `FilterChip`. Both write through the live
// TanStack column API (`setFilterValue`), so the controlled `columnFilters`
// state stays the single source of truth.

/** The default text editor: emits `{ [firstOperator ?? 'contains']: value }`. */
function DefaultFilterInput<TData>({
  column,
  value,
  onChange,
  label,
}: {
  column: DataTableFilterColumn<TData>;
  value: DataTableFilterValue | undefined;
  onChange: (next: DataTableFilterValue | undefined) => void;
  label: string;
}) {
  const operator = column.operators?.[0] ?? 'contains';
  const current = value?.[operator];

  return (
    <Input
      autoFocus
      value={typeof current === 'string' ? current : ''}
      placeholder={label}
      aria-label={label}
      onChange={(event) => {
        const next = event.target.value;
        onChange(next ? { [operator]: next } : undefined);
      }}
    />
  );
}

interface DataTableAddFilterProps<TData> {
  table: Table<TData>;
  columns: DataTableFilterColumn<TData>[];
  /**
   * The trigger's text.
   * @default `messages.dataTable.addFilter`, "Add filter"
   */
  label?: string;
  /**
   * Placeholder and accessible name of the default value input.
   * @default `messages.dataTable.filterValue`, "Value"
   */
  valueLabel?: string;
}

function DataTableAddFilter<TData>({
  table,
  columns,
  label,
  valueLabel,
}: DataTableAddFilterProps<TData>) {
  const t = useMessages('dataTable', { filterValue: valueLabel, addFilter: label });
  const [open, setOpen] = React.useState(false);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const active = columns.find((column) => column.id === activeId) ?? null;
  const tableColumn = active ? table.getColumn(active.id) : undefined;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setActiveId(null);
      }}
    >
      <PopoverTrigger
        data-slot="data-table-add-filter"
        render={
          <Button variant="outline">
            <ListFilterIcon />
            {t.addFilter}
          </Button>
        }
      />
      <PopoverContent align="start" className="w-64 gap-2 p-2" aria-label={t.addFilter}>
        {active ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground -ms-1 flex items-center gap-1 rounded-md text-xs outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              onClick={() => setActiveId(null)}
            >
              <ChevronLeftIcon className="size-3 stroke-2" />
              {active.label}
            </button>
            {active.renderInput ? (
              active.renderInput({
                value: tableColumn?.getFilterValue() as DataTableFilterValue | undefined,
                onChange: (next) => tableColumn?.setFilterValue(next),
                column: active,
              })
            ) : (
              <DefaultFilterInput
                column={active}
                value={tableColumn?.getFilterValue() as DataTableFilterValue | undefined}
                onChange={(next) => tableColumn?.setFilterValue(next)}
                label={t.filterValue}
              />
            )}
          </div>
        ) : (
          <div className="flex flex-col">
            {columns.map((column) => (
              <Button
                key={column.id}
                variant="ghost"
                size="sm"
                className="justify-start font-normal"
                onClick={() => setActiveId(column.id)}
              >
                {column.label}
              </Button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** String form of a column label, for accessible names that need a string. */
function labelText(label: React.ReactNode, fallback: string): string {
  return typeof label === 'string' ? label : fallback;
}

/** One applied filter. With `renderEditor`, its label opens the consumer's editor. */
function AppliedFilterChip<TData>({
  table,
  filterId,
  value,
  column,
  removeLabel,
}: {
  table: Table<TData>;
  filterId: string;
  value: DataTableFilterValue;
  column: DataTableFilterColumn<TData> | undefined;
  removeLabel: (columnLabel: string) => string;
}) {
  const [editing, setEditing] = React.useState(false);
  const anchor = React.useRef<HTMLSpanElement>(null);
  const text = labelText(column?.label, filterId);
  const content = column?.formatChip ? (
    column.formatChip(value)
  ) : (
    <>
      {column?.label ?? filterId}: {JSON.stringify(value)}
    </>
  );
  const editor = column?.renderEditor;

  return (
    <>
      <Chip
        ref={anchor}
        onEdit={editor ? () => setEditing((open) => !open) : undefined}
        editExpanded={editor ? editing : undefined}
        onRemove={() => table.getColumn(filterId)?.setFilterValue(undefined)}
        removeLabel={removeLabel(text)}
      >
        {content}
      </Chip>
      {editor && column
        ? editor({
            open: editing,
            onOpenChange: setEditing,
            anchor,
            value,
            onChange: (next) => table.getColumn(filterId)?.setFilterValue(next),
            column,
          })
        : null}
    </>
  );
}

interface DataTableAppliedFiltersProps<TData> {
  table: Table<TData>;
  columns?: DataTableFilterColumn<TData>[];
  inlineChipLimit?: number;
  /**
   * Accessible name of a chip's remove button.
   * @default `messages.dataTable.removeFilter`, "Remove {column} filter"
   */
  removeLabel?: (columnLabel: string) => string;
  /**
   * The chip that holds the filters past `inlineChipLimit`.
   * @default `messages.dataTable.filtersCollapsed`, "{count} filters"
   */
  collapsedLabel?: (count: number) => string;
}

function DataTableAppliedFilters<TData>({
  table,
  columns,
  inlineChipLimit = Number.POSITIVE_INFINITY,
  removeLabel: removeLabelProp,
  collapsedLabel: collapsedLabelProp,
}: DataTableAppliedFiltersProps<TData>) {
  const t = useMessages('dataTable');
  const removeLabel =
    removeLabelProp ??
    ((columnLabel: string) => fillMessage(t.removeFilter, { column: columnLabel }));
  const collapsedLabel =
    collapsedLabelProp ?? ((count: number) => fillMessage(t.filtersCollapsed, { count }));
  const applied = table.getState().columnFilters;
  if (applied.length === 0) return null;

  const columnMap = new Map((columns ?? []).map((column) => [column.id, column]));

  const chipFor = (filter: (typeof applied)[number]) => (
    <AppliedFilterChip
      key={filter.id}
      table={table}
      filterId={filter.id}
      value={filter.value as DataTableFilterValue}
      column={columnMap.get(filter.id)}
      removeLabel={removeLabel}
    />
  );

  const inline = applied.slice(0, inlineChipLimit);
  const overflow = applied.slice(inlineChipLimit);

  return (
    <>
      {inline.map(chipFor)}
      {overflow.length > 0 && (
        <Popover>
          <PopoverTrigger
            render={
              <Button variant="outline" size="sm">
                {collapsedLabel(overflow.length)}
              </Button>
            }
          />
          <PopoverContent align="start" className={cn('w-auto max-w-72 flex-row flex-wrap gap-2')}>
            {overflow.map(chipFor)}
          </PopoverContent>
        </Popover>
      )}
    </>
  );
}

export { DataTableAddFilter, DataTableAppliedFilters };
