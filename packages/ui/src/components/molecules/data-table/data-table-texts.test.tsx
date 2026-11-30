import { describe, expect, test } from 'bun:test';
import type * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import type { FormatMessages } from '../../../lib/format-messages.ts';
import { FormatProvider } from '../format-provider.tsx';
import { type ColumnDef, DataTable } from './data-table.tsx';
import type { DataTableLabels } from './data-table-types.tsx';
import { TablePagination } from './table-pagination.tsx';

// Each text: English by default, then FormatProvider `messages`, then the
// component's own label, which wins. The header checkbox's tooltips and the
// Columns menu heading render in a portal: the Storybook play test
// `Molecules/DataTable` `Messages` checks them.

type Country = { id: string; name: string };
const rows: Country[] = [
  { id: '1', name: 'Aland Islands' },
  { id: '2', name: 'Brazil' },
];
const columns: ColumnDef<Country>[] = [{ accessorKey: 'name', header: 'Name' }];
const nameFilter = [{ id: 'name', value: { contains: 'a' } }];

type TextCase = {
  name: string;
  english: string;
  messages: FormatMessages;
  translated: string;
  /** Renders with the component's own label, or without one. */
  render: (own?: string) => React.ReactElement;
};

const table = (props: Partial<React.ComponentProps<typeof DataTable<Country>>>) => (
  <DataTable rows={rows} columns={columns} getRowId={(row) => row.id} {...props} />
);
const withLabels = (own: string | undefined, labels: (own: string) => DataTableLabels) =>
  own === undefined ? undefined : labels(own);

const cases: TextCase[] = [
  {
    name: 'empty',
    english: '>No results<',
    messages: { dataTable: { empty: 'Keine Ergebnisse' } },
    translated: '>Keine Ergebnisse<',
    render: (own) => table({ rows: [], labels: withLabels(own, (empty) => ({ empty })) }),
  },
  {
    name: 'selectAllRows',
    english: 'aria-label="Select all rows"',
    messages: { dataTable: { selectAllRows: 'Alle Zeilen auswählen' } },
    translated: 'aria-label="Alle Zeilen auswählen"',
    render: (own) =>
      table({
        rowSelection: { value: {}, onValueChange: () => {} },
        labels: withLabels(own, (selectAllRows) => ({ selectAllRows })),
      }),
  },
  {
    name: 'selectRow',
    english: 'aria-label="Select row 2"',
    messages: { dataTable: { selectRow: 'Zeile {row} auswählen' } },
    translated: 'aria-label="Zeile 2 auswählen"',
    render: (own) =>
      table({
        rowSelection: { value: {}, onValueChange: () => {} },
        labels: withLabels(own, (text) => ({ selectRow: (index) => `${text} ${index + 1}` })),
      }),
  },
  {
    name: 'rowActions',
    english: '>Open row actions<',
    messages: { dataTable: { rowActions: 'Zeilenaktionen' } },
    translated: '>Zeilenaktionen<',
    render: (own) =>
      table({
        rowActions: () => <button type="button">Edit</button>,
        labels: withLabels(own, (rowActions) => ({ rowActions })),
      }),
  },
  {
    name: 'columnsTrigger',
    english: 'Columns</button>',
    messages: { dataTable: { columnsTrigger: 'Spalten' } },
    translated: 'Spalten</button>',
    render: (own) =>
      table({
        columnVisibility: { value: {}, onValueChange: () => {} },
        labels: withLabels(own, (columnsTrigger) => ({ columnsTrigger })),
      }),
  },
  {
    name: 'addFilter',
    english: 'Add filter</button>',
    messages: { dataTable: { addFilter: 'Filter hinzufügen' } },
    translated: 'Filter hinzufügen</button>',
    render: (own) =>
      table({
        filters: { value: [], onValueChange: () => {}, columns: [{ id: 'name', label: 'Name' }] },
        labels: withLabels(own, (addFilter) => ({ addFilter })),
      }),
  },
  {
    name: 'clearFilters',
    english: '>Clear filters</button>',
    messages: { dataTable: { clearFilters: 'Filter löschen' } },
    translated: '>Filter löschen</button>',
    render: (own) =>
      table({
        filters: {
          value: nameFilter,
          onValueChange: () => {},
          columns: [{ id: 'name', label: 'Name' }],
          clearFilters: true,
        },
        labels: withLabels(own, (clearFilters) => ({ clearFilters })),
      }),
  },
  {
    name: 'removeFilter',
    english: 'aria-label="Remove Name filter"',
    messages: { dataTable: { removeFilter: 'Filter {column} entfernen' } },
    translated: 'aria-label="Filter Name entfernen"',
    render: (own) =>
      table({
        filters: {
          value: nameFilter,
          onValueChange: () => {},
          columns: [{ id: 'name', label: 'Name' }],
        },
        labels: withLabels(own, (text) => ({ removeFilter: (column) => `${text} ${column}` })),
      }),
  },
  {
    name: 'filtersCollapsed',
    english: '>1 filters</button>',
    messages: { dataTable: { filtersCollapsed: '{count} Filter' } },
    translated: '>1 Filter</button>',
    render: (own) =>
      table({
        filters: {
          value: nameFilter,
          onValueChange: () => {},
          columns: [{ id: 'name', label: 'Name' }],
          inlineChipLimit: 0,
        },
        labels: withLabels(own, (text) => ({ filtersCollapsed: (count) => `${text} ${count}` })),
      }),
  },
  {
    name: 'sortLabel',
    english: 'Sort by Name',
    messages: { dataTable: { sortLabel: 'Nach {column} sortieren' } },
    translated: 'Nach Name sortieren',
    render: (own) =>
      table({
        sorting: { value: [], onValueChange: () => {} },
        labels: withLabels(own, (text) => ({ sortLabel: (column) => `${text} ${column}` })),
      }),
  },
  {
    name: 'DataTable labels.pagination.navLabel',
    english: 'aria-label="Pagination"',
    messages: { tablePagination: { nav: 'Seitennavigation' } },
    translated: 'aria-label="Seitennavigation"',
    render: (own) =>
      table({
        pagination: { page: 1, pageSize: 1, totalItems: 2, onPageChange: () => {} },
        labels: withLabels(own, (navLabel) => ({ pagination: { navLabel } })),
      }),
  },
  {
    name: 'TablePagination previousLabel',
    english: 'Go to previous page',
    messages: { tablePagination: { previous: 'Vorherige Seite' } },
    translated: 'Vorherige Seite',
    render: (own) => (
      <TablePagination
        page={2}
        pageSize={10}
        totalItems={30}
        onPageChange={() => {}}
        previousLabel={own}
      />
    ),
  },
  {
    name: 'TablePagination nextLabel',
    english: 'Go to next page',
    messages: { tablePagination: { next: 'Nächste Seite' } },
    translated: 'Nächste Seite',
    render: (own) => (
      <TablePagination
        page={1}
        pageSize={10}
        totalItems={30}
        onPageChange={() => {}}
        nextLabel={own}
      />
    ),
  },
  {
    name: 'TablePagination pageSizeLabel',
    english: 'Items per page',
    messages: { tablePagination: { pageSize: 'Einträge pro Seite' } },
    translated: 'Einträge pro Seite',
    render: (own) => (
      <TablePagination
        page={1}
        pageSize={10}
        totalItems={30}
        onPageSizeChange={() => {}}
        pageSizeLabel={own}
      />
    ),
  },
  {
    name: 'TablePagination range',
    english: '1–10 of 1,234',
    messages: { tablePagination: { range: '{start}–{end} von {total}' } },
    translated: '1–10 von 1,234',
    render: (own) => (
      <TablePagination
        page={1}
        pageSize={10}
        totalItems={1234}
        formatRange={own === undefined ? undefined : ({ total }) => `${own} ${total}`}
      />
    ),
  },
  {
    name: 'TablePagination rangeEmpty',
    english: '0 of 0',
    messages: { tablePagination: { rangeEmpty: '0 von 0' } },
    translated: '0 von 0',
    render: (own) => (
      <TablePagination
        page={1}
        pageSize={10}
        totalItems={0}
        formatRange={own === undefined ? undefined : () => own}
      />
    ),
  },
];

describe.each(cases)('$name', ({ english, messages, translated, render }) => {
  test('reads the English text by default', () => {
    expect(renderToStaticMarkup(render())).toContain(english);
  });

  test('reads the text from FormatProvider messages', () => {
    const html = renderToStaticMarkup(
      <FormatProvider messages={messages}>{render()}</FormatProvider>,
    );
    expect(html).toContain(translated);
    expect(html).not.toContain(english);
  });

  test('the own label wins over FormatProvider messages', () => {
    const html = renderToStaticMarkup(
      <FormatProvider messages={messages}>{render('Eigen')}</FormatProvider>,
    );
    expect(html).toContain('Eigen');
    expect(html).not.toContain(translated);
  });
});
