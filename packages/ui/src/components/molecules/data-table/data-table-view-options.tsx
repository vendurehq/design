'use client';

import type { Column, Table } from '@tanstack/react-table';
import { Button } from '@vendure-io/ui/components/atoms/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@vendure-io/ui/components/atoms/dropdown-menu';
import { SlidersHorizontalIcon } from 'lucide-react';
// Relative: `data-table-helpers` is closed in the package exports.
import { useMessages } from '../../../lib/format-messages.ts';
import { getHideableLeafColumns } from './data-table-helpers.tsx';

// The column picker ("Columns" trigger). Lists only hideable columns (`getCanHide()`), so
// the always-on `select`/`actions` display columns never appear here. Labels
// come from a string `ColumnDef.header`, falling back to the column id — `meta`
// is deliberately never read (it belongs to the consumer, make-or-break #7).

interface DataTableViewOptionsProps<TData> {
  table: Table<TData>;
  /**
   * The trigger's text.
   * @default `messages.dataTable.columnsTrigger`, "Columns"
   */
  triggerLabel?: string;
  /**
   * The menu's heading.
   * @default `messages.dataTable.columnsHeading`, "Toggle columns"
   */
  heading?: string;
}

function columnLabel<TData>(column: Column<TData, unknown>): string {
  const header = column.columnDef.header;
  return typeof header === 'string' ? header : column.id;
}

function DataTableViewOptions<TData>({
  table,
  triggerLabel,
  heading,
}: DataTableViewOptionsProps<TData>) {
  const t = useMessages('dataTable', { columnsTrigger: triggerLabel, columnsHeading: heading });
  const hideableColumns = getHideableLeafColumns(table);

  return (
    <DropdownMenu>
      {/* `ms-auto` pins the trigger to the end of the controls row, so it reads
          as a table setting even when no search input fills the row. */}
      <DropdownMenuTrigger
        data-slot="data-table-view-options"
        className="ms-auto"
        render={
          <Button variant="outline">
            <SlidersHorizontalIcon />
            {t.columnsTrigger}
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-44">
        {/* Base UI ties `GroupLabel` to a `Group` via context: the heading names
            the toggle group and errors if rendered outside one. */}
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t.columnsHeading}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {hideableColumns.map((column) => (
            <DropdownMenuCheckboxItem
              key={column.id}
              className="capitalize"
              checked={column.getIsVisible()}
              onCheckedChange={(checked) => column.toggleVisibility(checked)}
            >
              {columnLabel(column)}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { DataTableViewOptions };
