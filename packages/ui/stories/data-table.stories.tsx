import type { Meta, StoryObj } from '@storybook/react';
import { CircleSlashIcon, GripVerticalIcon, MoreHorizontalIcon, SearchIcon, StoreIcon } from 'lucide-react';
import { flexRender } from '@tanstack/react-table';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { Badge } from '../src/components/atoms/badge.tsx';
import { Button } from '../src/components/atoms/button.tsx';
import { Card, CardAction, CardHeader, CardTitle } from '../src/components/atoms/card.tsx';
import { ContextMenuItem, ContextMenuSeparator } from '../src/components/atoms/context-menu.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../src/components/atoms/dropdown-menu.tsx';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '../src/components/atoms/input-group.tsx';
import { Input } from '../src/components/atoms/input.tsx';
import { Popover, PopoverContent } from '../src/components/atoms/popover.tsx';
import { TableCell, TableRow } from '../src/components/atoms/table.tsx';
import { Tabs, TabsList, TabsTrigger } from '../src/components/atoms/tabs.tsx';
import {
  type ColumnDef,
  type DataTableColumnMeta,
  type ColumnFiltersState,
  DataTable,
  type DataTableFilterColumn,
  type DataTableFilterEditorContext,
  type DataTableProps,
  DataTableRowLink,
  DataTableSkeletonLine,
  type RowSelectionState,
  type SortingState,
  type TableInstance,
  useRememberedListTotal,
  type VisibilityState,
} from '../src/components/molecules/data-table/data-table.tsx';
import { AnonymizedToken } from '../src/components/molecules/anonymized-token.tsx';
import { ElapsedTime } from '../src/components/molecules/elapsed-time.tsx';
import { FormatProvider } from '../src/components/molecules/format-provider.tsx';
import { IdChip } from '../src/components/molecules/id-chip.tsx';
import { Money } from '../src/components/molecules/money.tsx';
import { RelativeTime } from '../src/components/molecules/relative-time.tsx';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from '../src/components/molecules/page-header.tsx';
import { StatusBadge } from '../src/components/molecules/status-badge.tsx';
import { EmptyState } from '../src/components/molecules/state-views/empty-state.tsx';
import { cn } from '../src/lib/utils.ts';
import type { Tone } from '../src/lib/state-dictionary.ts';
import { afterEffects } from './after-effects.ts';
import { type OrderState, orderStates } from './order-states.tsx';
import { expectPx, PIXEL_TOLERANCE } from './pixel.ts';

// Realistic commerce data: a page of orders, the canonical DataTable use case in
// a Vendure surface. `total` is in minor units (cents), rendered through <Money>.

interface Order {
  id: string;
  code: string;
  customer: string;
  state: OrderState;
  items: number;
  total: number; // minor units (cents)
}

// The tone, the label and the icon all come from the order state dictionary.
function OrderStatus({ state }: { state: string }) {
  return (
    <StatusBadge appearance="icon" tone={orderStates.toneFor(state)} icon={orderStates.iconFor(state)}>
      {orderStates.labelFor(state)}
    </StatusBadge>
  );
}

const orders: Order[] = [
  {
    id: '1',
    code: 'ORD-1024',
    customer: 'Ada Lovelace',
    state: 'PaymentSettled',
    items: 3,
    total: 12900,
  },
  { id: '2', code: 'ORD-1025', customer: 'Grace Hopper', state: 'Shipped', items: 1, total: 4500 },
  {
    id: '3',
    code: 'ORD-1026',
    customer: 'Alan Turing',
    state: 'PaymentAuthorized',
    items: 5,
    total: 28750,
  },
  {
    id: '4',
    code: 'ORD-1027',
    customer: 'Katherine Johnson',
    state: 'Delivered',
    items: 2,
    total: 9900,
  },
  {
    id: '5',
    code: 'ORD-1028',
    customer: 'Margaret Hamilton',
    state: 'Cancelled',
    items: 4,
    total: 15400,
  },
  {
    id: '6',
    code: 'ORD-1029',
    customer: 'Barbara Liskov',
    state: 'PaymentDeclined',
    items: 1,
    total: 3200,
  },
  {
    id: '7',
    code: 'ORD-1030',
    customer: 'Radia Perlman',
    state: 'PartiallyShipped',
    items: 6,
    total: 41200,
  },
  { id: '8', code: 'ORD-1031', customer: 'Hedy Lamarr', state: 'Delivered', items: 2, total: 7800 },
];

// A larger set for the pagination story.
const pagedOrders: Order[] = Array.from({ length: 43 }, (_, index) => {
  // The modulo keeps the index in bounds, which the indexed-access check can't see.
  const base = orders[index % orders.length] as Order;
  return {
    ...base,
    id: `p${index + 1}`,
    code: `ORD-${2000 + index}`,
  };
});

const columns: ColumnDef<Order>[] = [
  { accessorKey: 'code', header: 'Order' },
  { accessorKey: 'customer', header: 'Customer' },
  {
    accessorKey: 'state',
    header: 'Status',
    cell: ({ row }) => <OrderStatus state={row.original.state} />,
  },
  {
    accessorKey: 'items',
    header: 'Items',
    cell: ({ row }) => <span className="tabular-nums">{row.original.items}</span>,
  },
  {
    accessorKey: 'total',
    header: 'Total',
    cell: ({ row }) => <Money value={row.original.total} currency="USD" locale="en-US" />,
  },
];

const filterColumns: DataTableFilterColumn<Order>[] = [
  {
    id: 'code',
    label: 'Order',
    operators: ['contains'],
    formatChip: (value) => (
      <>
        Order <span className="text-muted-foreground">contains {String(value.contains)}</span>
      </>
    ),
  },
  {
    id: 'customer',
    label: 'Customer',
    operators: ['contains'],
    formatChip: (value) => (
      <>
        Customer <span className="text-muted-foreground">contains {String(value.contains)}</span>
      </>
    ),
  },
];

const meta = {
  title: 'Molecules/DataTable',
  component: DataTable,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  // Every story is render-based (DataTable is generic over the row type, which
  // args can't express), so these args exist only to satisfy the required-prop
  // contract of `Story`.
  args: {
    rows: orders,
    columns: columns as ColumnDef<unknown>[],
  },
} satisfies Meta<typeof DataTable>;

export default meta;
type Story = StoryObj<typeof meta>;

// Plain static table — no capability configs. All rows render, headers are
// passive labels, and an empty set falls back to "No results".
export const PlainTable: Story = {
  render: () => <DataTable<Order> rows={orders} columns={columns} getRowId={(order) => order.id} />,
};

// Server pagination — 1-based `page` owned by the story (as a URL would own it).
// `totalItems` reflects the full result; the story slices the current page.
export const ServerPagination: Story = {
  render: () => {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const pageRows = useMemo(
      () => pagedOrders.slice((page - 1) * pageSize, page * pageSize),
      [page, pageSize],
    );
    return (
      <DataTable<Order>
        rows={pageRows}
        columns={columns}
        getRowId={(order) => order.id}
        pagination={{
          page,
          pageSize,
          totalItems: pagedOrders.length,
          onPageChange: setPage,
          onPageSizeChange: (size) => {
            setPageSize(size);
            setPage(1);
          },
        }}
      />
    );
  },
};

// No pagination — the footer vanishes entirely and every row renders.
export const NoPagination: Story = {
  render: () => <DataTable<Order> rows={orders} columns={columns} getRowId={(order) => order.id} />,
};

// Sorting absent — headers stay plain text, no sort button, no `aria-sort`.
export const SortingAbsent: Story = {
  render: () => <DataTable<Order> rows={orders} columns={columns} getRowId={(order) => order.id} />,
};

// Controlled sorting (client mode) — state lives in the story, so the tri-state
// header toggle actually reorders the rows in the canvas.
export const ControlledSorting: Story = {
  render: () => {
    const [sorting, setSorting] = useState<SortingState>([{ id: 'total', desc: true }]);
    return (
      <DataTable<Order>
        rows={orders}
        columns={columns}
        getRowId={(order) => order.id}
        sorting={{ value: sorting, onValueChange: setSorting, mode: 'client' }}
      />
    );
  },
};

// Loading — skeleton rows fill the body while `rows` is empty. `isLoading` never
// blanks populated rows, so a refetch with `keepPreviousData` stays stable.
export const Loading: Story = {
  render: () => (
    <DataTable<Order>
      rows={undefined}
      columns={columns}
      getRowId={(order) => order.id}
      isLoading
      skeletonRowCount={6}
    />
  ),
};

/** Body row heights of the DataTable inside `[data-testid=testId]`. */
function bodyRowHeights(canvasElement: HTMLElement, testId: string) {
  return Array.from(
    within(canvasElement).getByTestId(testId).querySelectorAll('tbody [data-slot="table-row"]'),
    (row) => row.getBoundingClientRect().height,
  );
}

/** Compares loaded and loading rows row by row: the last row has no bottom border. */
async function expectSameRowHeights(canvasElement: HTMLElement, rowCount: number) {
  const loading = bodyRowHeights(canvasElement, 'loading');
  await expect(loading).toHaveLength(rowCount);
  await expect(loading).toEqual(bodyRowHeights(canvasElement, 'loaded'));
}

// One-line cells (text, Money) need no `skeletonCells`: the default loading
// line is one line box tall, so loaded (top) and loading (bottom) rows are the
// same height.
const oneLineColumns = columns.filter((column) => column.header !== 'Status');

export const LoadingMatchesOneLineRows: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <div data-testid="loaded">
        <DataTable<Order> rows={orders.slice(0, 3)} columns={oneLineColumns} getRowId={(o) => o.id} />
      </div>
      <div data-testid="loading">
        <DataTable<Order>
          rows={undefined}
          columns={oneLineColumns}
          getRowId={(o) => o.id}
          isLoading
          skeletonRowCount={3}
        />
      </div>
    </div>
  ),
  play: ({ canvasElement }) => expectSameRowHeights(canvasElement, 3),
};

const twoLineColumns: ColumnDef<Order>[] = [
  {
    accessorKey: 'customer',
    header: 'Customer',
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.original.customer}</span>
        <span className="text-muted-foreground text-xs">{row.original.code}</span>
      </div>
    ),
  },
  {
    accessorKey: 'state',
    header: 'Status',
    cell: ({ row }) => <OrderStatus state={row.original.state} />,
  },
  {
    accessorKey: 'total',
    header: 'Total',
    cell: ({ row }) => <Money value={row.original.total} currency="USD" locale="en-US" />,
  },
];

// One skeleton line per text line; `text-xs` sizes the sub-line like the loaded one.
const twoLineSkeletons = {
  customer: (
    <div className="flex flex-col">
      <DataTableSkeletonLine className="w-36" />
      <DataTableSkeletonLine className="w-20 text-xs" />
    </div>
  ),
};

const twoLineRowActions = (order: Order) => (
  <Button variant="ghost" size="icon-sm">
    <MoreHorizontalIcon />
    <span className="sr-only">Open menu for {order.code}</span>
  </Button>
);

// A two-line cell (a title over a muted sub-line) is taller than one line, so it
// gets a `skeletonCells` entry; the badge and money columns keep the default.
// Loaded (top) and loading (bottom) rows are the same height.
export const LoadingMatchesRowShape: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <div data-testid="loaded">
        <DataTable<Order>
          rows={orders.slice(0, 3)}
          columns={twoLineColumns}
          getRowId={(order) => order.id}
          rowSelection={{}}
          rowActions={twoLineRowActions}
        />
      </div>
      <div data-testid="loading">
        <DataTable<Order>
          rows={undefined}
          columns={twoLineColumns}
          getRowId={(order) => order.id}
          rowSelection={{}}
          rowActions={twoLineRowActions}
          isLoading
          skeletonRowCount={3}
          skeletonCells={twoLineSkeletons}
        />
      </div>
    </div>
  ),
  play: ({ canvasElement }) => expectSameRowHeights(canvasElement, 3),
};

// The first page is loading: the rows and the total are not known yet
// (`rows` undefined, `totalItems` null). The body draws one full page of
// skeleton rows, the footer a skeleton where the range goes, and the prev/next
// buttons are disabled. The footer keeps the height it has with the range text.
export const LoadingWithPagination: Story = {
  render: () => (
    <DataTable<Order>
      rows={undefined}
      columns={columns}
      getRowId={(order) => order.id}
      isLoading
      pagination={{
        page: 1,
        pageSize: 10,
        totalItems: null,
        onPageChange: () => {},
        onPageSizeChange: () => {},
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelectorAll('tbody tr')).toHaveLength(10);
    await expect(canvas.queryByText(/\bof 0\b/)).toBeNull();
    await expect(
      canvasElement.querySelector('[data-slot="table-pagination-range"] [data-slot="skeleton"]'),
    ).not.toBeNull();
    await expect(canvas.getByRole('button', { name: 'Go to previous page' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Go to next page' })).toBeDisabled();
  },
};

/** The height of the card footer inside `[data-testid=testId]`. */
function footerHeight(canvasElement: HTMLElement, testId: string) {
  const footer = within(canvasElement).getByTestId(testId).querySelector('[data-slot="card-footer"]');
  return Math.round(footer?.getBoundingClientRect().height ?? 0);
}

const PAGE_SIZES = [10, 25];

/**
 * The first load of a paginated table is as tall as the loaded page: one
 * skeleton row per row the page will have, at the page size, and a footer of
 * the same height. Each pair: loading, then loaded.
 */
export const LoadingHoldsPageHeight: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {PAGE_SIZES.map((pageSize) => {
        const pagination = { page: 1, pageSize, onPageChange: () => {}, onPageSizeChange: () => {} };
        return (
          <Fragment key={pageSize}>
            <div data-testid={`loading-${pageSize}`}>
              <DataTable<Order>
                rows={undefined}
                columns={sizedColumns}
                getRowId={(order) => order.id}
                isLoading
                pagination={{ ...pagination, totalItems: null }}
              />
            </div>
            <div data-testid={`loaded-${pageSize}`}>
              <DataTable<Order>
                rows={pagedOrders.slice(0, pageSize)}
                columns={sizedColumns}
                getRowId={(order) => order.id}
                pagination={{ ...pagination, totalItems: pagedOrders.length }}
              />
            </div>
          </Fragment>
        );
      })}
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const pageSize of PAGE_SIZES) {
      const loading = within(canvasElement).getByTestId(`loading-${pageSize}`);
      await expect(loading.querySelectorAll('tbody tr')).toHaveLength(pageSize);
      await expect(bodyHeight(canvasElement, `loading-${pageSize}`)).toBe(
        bodyHeight(canvasElement, `loaded-${pageSize}`),
      );
      await expect(footerHeight(canvasElement, `loading-${pageSize}`)).toBe(
        footerHeight(canvasElement, `loaded-${pageSize}`),
      );
    }
  },
};

/** Reads one page of `pagedOrders` after `latency` ms, as a server would. */
function usePagedOrders(page: number, pageSize: number, latency: number) {
  const [loaded, setLoaded] = useState({ page, pageSize });
  const isLoading = loaded.page !== page || loaded.pageSize !== pageSize;
  useEffect(() => {
    const timer = setTimeout(() => setLoaded({ page, pageSize }), latency);
    return () => clearTimeout(timer);
  }, [page, pageSize]);
  // Until the read ends the table keeps the rows of the last page it had
  // (`keepPreviousData` in TanStack Query).
  const rows = pagedOrders.slice((loaded.page - 1) * loaded.pageSize, loaded.page * loaded.pageSize);
  return { rows, isLoading };
}

/**
 * Paging with the previous rows kept on screen while the next page loads. The
 * body is `aria-busy`, and after a short delay the rows and the footer range
 * dim, so a fast read shows nothing. The prev/next buttons ignore presses
 * until the rows arrive, so a second click does not skip a page.
 */
export const PendingPage: Story = {
  render: () => {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const { rows, isLoading } = usePagedOrders(page, pageSize, 1200);
    return (
      <DataTable<Order>
        rows={rows}
        columns={columns}
        getRowId={(order) => order.id}
        isLoading={isLoading}
        pagination={{
          page,
          pageSize,
          totalItems: pagedOrders.length,
          onPageChange: setPage,
          onPageSizeChange: (size) => {
            setPageSize(size);
            setPage(1);
          },
        }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = () => canvasElement.querySelector('tbody') as HTMLElement;
    const next = canvas.getByRole('button', { name: 'Go to next page' });
    await expect(canvas.getByText('ORD-2000')).toBeInTheDocument();
    await userEvent.click(next);
    // The old rows stay while the next page loads.
    await expect(canvas.getByText('ORD-2000')).toBeInTheDocument();
    await expect(body()).toHaveAttribute('aria-busy', 'true');
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    // A second click while the page loads does not skip a page.
    await userEvent.click(next);
    await waitFor(() => expect(canvas.getByText('ORD-2010')).toBeInTheDocument(), {
      timeout: 3000,
    });
    await expect(canvas.getByText('11–20 of 43')).toBeInTheDocument();
    await expect(body()).not.toHaveAttribute('aria-busy');
    await expect(next).not.toHaveAttribute('aria-disabled');
  },
};

// Widths for the columns whose content has a known width. The Customer column
// has none and takes the rest of the row.
// Status declares its content inset (an icon StatusBadge), so its header
// sits where the label will be in every state.
const columnWidths: Record<string, number> = { code: 112, state: 176, items: 80, total: 112 };
const sizedColumns: ColumnDef<Order>[] = columns.map((column) => {
  const key = (column as { accessorKey?: string }).accessorKey ?? '';
  const width = columnWidths[key];
  if (width == null) return column;
  const meta: DataTableColumnMeta = { ...column.meta, width };
  if (key === 'state') meta.contentInset = 'status-icon';
  return { ...column, meta };
});

/** The left edge of each column header's label, where its text starts. */
function headerLabelLefts(canvasElement: HTMLElement, testId: string) {
  return Array.from(
    within(canvasElement).getByTestId(testId).querySelectorAll('thead th'),
    (cell) => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      return Math.round(range.getBoundingClientRect().left);
    },
  );
}

/** The left edge of each column header in the DataTable inside `[data-testid=testId]`. */
function headerLefts(canvasElement: HTMLElement, testId: string) {
  return Array.from(
    within(canvasElement).getByTestId(testId).querySelectorAll('thead th'),
    (cell) => Math.round(cell.getBoundingClientRect().left),
  );
}

/**
 * A column's `meta.width` is its width while it loads and once it has data,
 * so the headers do not move when the rows replace the skeleton.
 * Loaded (top) and loading (bottom) put every header at the same place.
 */
export const LoadingKeepsColumnWidths: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <div data-testid="loaded">
        <DataTable<Order> rows={orders.slice(0, 3)} columns={sizedColumns} getRowId={(o) => o.id} />
      </div>
      <div data-testid="loading">
        <DataTable<Order>
          rows={undefined}
          columns={sizedColumns}
          getRowId={(o) => o.id}
          isLoading
          skeletonRowCount={3}
        />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(headerLefts(canvasElement, 'loading')).toEqual(headerLefts(canvasElement, 'loaded'));
    await expect(headerLabelLefts(canvasElement, 'loading')).toEqual(
      headerLabelLefts(canvasElement, 'loaded'),
    );
    await expectSameRowHeights(canvasElement, 3);
  },
};

const LIST_TOTAL_PREFIX = 'vendure-ui:data-table:list-total:';

/** The height of the table body inside `[data-testid=testId]`. */
function bodyHeight(canvasElement: HTMLElement, testId: string) {
  const body = within(canvasElement).getByTestId(testId).querySelector('tbody');
  return Math.round(body?.getBoundingClientRect().height ?? 0);
}

// An empty state much taller than the built-in "No results" row, like the
// Dashboard's: illustration, title, description and an action.
const tallEmptyState = (
  <EmptyState title="No orders yet" description="Orders appear here after the first checkout.">
    <Button>Create order</Button>
  </EmptyState>
);

/** A loaded table that remembers its total with `useRememberedListTotal`. */
function RememberedLoadedTable() {
  const rows = orders.slice(0, 3);
  useRememberedListTotal('story:loaded', rows.length);
  return <DataTable<Order> rows={rows} columns={sizedColumns} getRowId={(o) => o.id} />;
}

/**
 * With `expectedTotal`, a first load draws as many skeleton rows as the
 * expected total of the list, so the body keeps its height when the rows
 * arrive. An expected total of 0 renders the empty state hidden and inert, so
 * the body has its exact height. From the top: 3 loaded rows (their total
 * stored by `useRememberedListTotal`), a load that expects 3, "No results", a
 * load that expects 0, then the same pair with a tall custom `emptyState`.
 */
export const LoadingWithExpectedTotal: Story = {
  beforeEach: () => () => localStorage.removeItem(`${LIST_TOTAL_PREFIX}story:loaded`),
  render: () => (
    <div className="flex flex-col gap-6">
      <div data-testid="loaded">
        <RememberedLoadedTable />
      </div>
      <div data-testid="loading">
        <DataTable<Order>
          rows={undefined}
          columns={sizedColumns}
          getRowId={(o) => o.id}
          isLoading
          expectedTotal={3}
        />
      </div>
      <div data-testid="empty">
        <DataTable<Order> rows={[]} columns={sizedColumns} getRowId={(o) => o.id} />
      </div>
      <div data-testid="loading-empty">
        <DataTable<Order>
          rows={undefined}
          columns={sizedColumns}
          getRowId={(o) => o.id}
          isLoading
          expectedTotal={0}
        />
      </div>
      <div data-testid="empty-custom">
        <DataTable<Order>
          rows={[]}
          columns={sizedColumns}
          getRowId={(o) => o.id}
          emptyState={tallEmptyState}
        />
      </div>
      <div data-testid="loading-empty-custom">
        <DataTable<Order>
          rows={undefined}
          columns={sizedColumns}
          getRowId={(o) => o.id}
          isLoading
          expectedTotal={0}
          emptyState={tallEmptyState}
        />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    // Expected 3: three skeleton rows instead of the default ten, as tall
    // as the three loaded rows.
    await expectSameRowHeights(canvasElement, 3);
    await expect(bodyHeight(canvasElement, 'loading')).toBe(bodyHeight(canvasElement, 'loaded'));
    // Expected 0: the empty state, hidden, so the body is exactly as tall
    // as the loaded empty result, also for a tall custom `emptyState`.
    await expect(bodyHeight(canvasElement, 'loading-empty')).toBe(
      bodyHeight(canvasElement, 'empty'),
    );
    await expect(bodyHeight(canvasElement, 'empty-custom')).toBeGreaterThan(
      bodyHeight(canvasElement, 'empty'),
    );
    await expect(bodyHeight(canvasElement, 'loading-empty-custom')).toBe(
      bodyHeight(canvasElement, 'empty-custom'),
    );
    // The hidden copy is invisible, out of the accessibility tree and inert:
    // its button cannot be reached or found.
    const held = within(canvasElement)
      .getByTestId('loading-empty-custom')
      .querySelector<HTMLElement>('[data-slot="data-table-empty-placeholder"]');
    await expect(held).toHaveAttribute('aria-hidden', 'true');
    await expect(held).toHaveAttribute('inert');
    await expect(held && getComputedStyle(held).visibility).toBe('hidden');
    await expect(
      within(canvasElement).getAllByRole('button', { name: 'Create order' }),
    ).toHaveLength(1);
    // The hook stores the loaded total for the next visit.
    await waitFor(() =>
      expect(localStorage.getItem(`${LIST_TOTAL_PREFIX}story:loaded`)).toBe('3'),
    );
  },
};

// The sized columns, with a readable floor on Customer, the column without a
// width.
const flooredColumns: ColumnDef<Order>[] = sizedColumns.map((column) =>
  (column as { accessorKey?: string }).accessorKey === 'customer'
    ? { ...column, meta: { ...column.meta, minWidth: 160 } satisfies DataTableColumnMeta }
    : column,
);

/**
 * In a table narrower than its columns, `meta.width` and `meta.minWidth` are
 * floors: the table scrolls sideways instead of squeezing the columns, so the
 * headers stay put when the rows replace the skeleton. A 390px card, loaded
 * (top) and loading (bottom).
 */
export const NarrowKeepsColumnWidths: Story = {
  render: () => (
    <div className="flex w-[390px] flex-col gap-6">
      <div data-testid="loaded">
        <DataTable<Order>
          rows={orders.slice(0, 3)}
          columns={flooredColumns}
          getRowId={(o) => o.id}
        />
      </div>
      <div data-testid="loading">
        <DataTable<Order>
          rows={undefined}
          columns={flooredColumns}
          getRowId={(o) => o.id}
          isLoading
          skeletonRowCount={3}
        />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const widths = (testId: string) =>
      Array.from(
        within(canvasElement).getByTestId(testId).querySelectorAll('thead th'),
        (cell) => Math.round(cell.getBoundingClientRect().width),
      );
    await expect(widths('loading')).toEqual(widths('loaded'));
    await expect(headerLefts(canvasElement, 'loading')).toEqual(headerLefts(canvasElement, 'loaded'));
    await expect(headerLabelLefts(canvasElement, 'loading')).toEqual(
      headerLabelLefts(canvasElement, 'loaded'),
    );
    // The floors hold: Customer is 160px, the sized columns their width.
    await expect(widths('loaded')).toEqual([112, 160, 176, 80, 112]);
  },
};

// Empty — no rows, not loading: a custom empty slot replaces the default cell.
export const Empty: Story = {
  render: () => (
    <DataTable<Order>
      rows={[]}
      columns={columns}
      getRowId={(order) => order.id}
      emptyState={
        <div className="text-muted-foreground py-6 text-sm">
          No orders match the current filters.
        </div>
      }
    />
  ),
};

/**
 * An `EmptyState` as the empty content looks the same as one outside a
 * table: the empty cell mutes plain text, not the state's title.
 */
export const EmptyWithEmptyState: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <EmptyState illustration={null} title="No repository" description="Connect a repository to deploy from it." />
      <DataTable<Order>
        rows={[]}
        columns={columns}
        getRowId={(order) => order.id}
        emptyState={
          <EmptyState illustration={null} title="No orders yet" description="Orders appear here after the first checkout." />
        }
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [outside, inside] = [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="empty-title"]')];
    await expect(outside?.closest('table')).toBeNull();
    await expect(inside?.closest('table')).not.toBeNull();
    const look = (title: HTMLElement) => {
      const style = getComputedStyle(title);
      return { color: style.color, fontSize: style.fontSize, fontWeight: style.fontWeight };
    };
    await expect(look(inside as HTMLElement)).toEqual(look(outside as HTMLElement));
    // The title keeps its section-title type next to the colour.
    await expect(look(inside as HTMLElement).fontWeight).not.toBe('400');
  },
};

// The scroll cue fades up to 32px at an edge with hidden content past it.
const SCROLL_FADE = 32;

/** The boxes of the empty content: every line of its text, and its buttons. */
function emptyContentBoxes(container: HTMLElement) {
  const cell = container.querySelector('tbody td');
  if (!cell) throw new Error('No empty cell');
  const boxes = [...cell.querySelectorAll('button')].map((button) => button.getBoundingClientRect());
  const texts = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(texts.currentNode);
    boxes.push(...range.getClientRects());
  }
  return boxes.map((box) => ({ left: box.left, right: box.right }));
}

/**
 * The whole empty content is inside the visible part of the table, clear of
 * the faded edges, and does not move: at the start, in the middle and at the
 * end of the sideways scroll.
 */
async function expectEmptyContentInView(container: HTMLElement) {
  const overflow = container.scrollWidth - container.clientWidth;
  await expect(overflow, 'the table scrolls sideways').toBeGreaterThan(SCROLL_FADE);
  const sign = getComputedStyle(container).direction === 'rtl' ? -1 : 1;
  const frame = container.getBoundingClientRect();
  await scrollTable(container, 0);
  const atStart = emptyContentBoxes(container);
  await expect(atStart.length).toBeGreaterThan(0);
  for (const scrolled of [0, Math.round(overflow / 2), overflow]) {
    await scrollTable(container, sign * scrolled);
    const fadeStart = Math.min(scrolled, SCROLL_FADE);
    const fadeEnd = Math.min(overflow - scrolled, SCROLL_FADE);
    const [fadeLeft, fadeRight] = sign === 1 ? [fadeStart, fadeEnd] : [fadeEnd, fadeStart];
    const boxes = emptyContentBoxes(container);
    const left = Math.min(...boxes.map((box) => box.left)) - frame.left;
    const right = frame.right - Math.max(...boxes.map((box) => box.right));
    const at = `scrolled ${scrolled} of ${overflow}px`;
    await expect(left, `left edge of the copy, ${at}`).toBeGreaterThanOrEqual(fadeLeft - PIXEL_TOLERANCE);
    await expect(right, `right edge of the copy, ${at}`).toBeGreaterThanOrEqual(fadeRight - PIXEL_TOLERANCE);
    await expect(boxes).toHaveLength(atStart.length);
    for (const [index, box] of boxes.entries()) {
      await expectPx(box.left, atStart[index]?.left ?? 0, `the copy stays in place, ${at}`);
    }
  }
}

function NarrowFilteredOrders() {
  const [search, setSearch] = useState('');
  return (
    <div className="w-full max-w-[390px]">
      <DataTable<Order>
        rows={orders.filter((order) => order.customer.toLowerCase().includes(search.toLowerCase()))}
        columns={flooredColumns}
        getRowId={(order) => order.id}
        toolbar={
          <InputGroup className="flex-1">
            <InputGroupAddon align="inline-start">
              <InputGroupText>
                <SearchIcon />
              </InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search customers"
              placeholder="Search customers"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </InputGroup>
        }
        emptyState={
          <EmptyState
            title="No results"
            description="No orders match your current search. Try clearing it to see more."
          >
            <Button variant="outline" size="sm" onClick={() => setSearch('')}>
              Clear search
            </Button>
          </EmptyState>
        }
      />
    </div>
  );
}

/**
 * A table wider than its card keeps its empty state in the visible part: the
 * copy and its action stay readable at every sideways scroll position, also
 * when a search empties a table that is already scrolled. Clearing the search
 * brings the rows back with the same column widths.
 */
export const NarrowEmpty: Story = {
  render: () => <NarrowFilteredOrders />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const container = tableContainer(canvasElement);
    const search = canvas.getByRole('textbox', { name: 'Search customers' });
    const widths = () =>
      Array.from(canvasElement.querySelectorAll('thead th'), (cell) =>
        Math.round(cell.getBoundingClientRect().width),
      );
    const rowCount = canvasElement.querySelectorAll('tbody tr').length;
    const withRows = widths();

    await step('a search that matches nothing, on a scrolled table', async () => {
      await scrollTable(container, container.scrollWidth - container.clientWidth);
      await userEvent.type(search, 'zzzz');
      await canvas.findByText('No results');
      await expectEmptyContentInView(container);
      await expect(widths()).toEqual(withRows);
    });

    await step('Clear search brings the rows back', async () => {
      await scrollTable(container, container.scrollWidth - container.clientWidth);
      await userEvent.click(canvas.getByRole('button', { name: 'Clear search' }));
      await waitFor(() =>
        expect(canvasElement.querySelectorAll('tbody tr')).toHaveLength(rowCount),
      );
      await expect(widths()).toEqual(withRows);
    });

    await step('the story ends on the empty state, at the start', async () => {
      await userEvent.type(search, 'zzzz');
      await canvas.findByText('No results');
      await scrollTable(container, 0);
    });
  },
};

const LONG_EMPTY_LABEL =
  'Keine Bestellungen entsprechen den ausgewählten Versandbedingungen und Zahlungsbedingungen';

/**
 * Long and translated empty copy wraps inside the visible part of the table.
 * From the top: the default label, a long label, the same label held hidden
 * during the first load, a translated `EmptyState`, one right to left, and one
 * under a pinned first column.
 */
export const NarrowEmptyCopy: Story = {
  render: () => {
    const table = { rows: [], columns: flooredColumns, getRowId: (order: Order) => order.id };
    return (
      <div className="flex w-full max-w-[390px] flex-col gap-6">
        <div data-testid="default">
          <DataTable<Order> {...table} />
        </div>
        <div data-testid="long">
          <DataTable<Order> {...table} labels={{ empty: LONG_EMPTY_LABEL }} />
        </div>
        <div data-testid="long-loading">
          <DataTable<Order>
            {...table}
            rows={undefined}
            isLoading
            expectedTotal={0}
            labels={{ empty: LONG_EMPTY_LABEL }}
          />
        </div>
        <div data-testid="translated" lang="de">
          <DataTable<Order>
            {...table}
            emptyState={
              <EmptyState
                illustration={null}
                title="Keine Bestellungen gefunden"
                description="Keine Bestellung entspricht den aktuellen Filtereinstellungen. Setzen Sie die Filter zurück, um mehr zu sehen."
              >
                <Button variant="outline" size="sm">
                  Filter zurücksetzen
                </Button>
              </EmptyState>
            }
          />
        </div>
        <div data-testid="rtl" dir="rtl" lang="ar">
          <DataTable<Order>
            {...table}
            emptyState={
              <EmptyState
                illustration={null}
                title="لا توجد نتائج"
                description="لا توجد طلبات تطابق عوامل التصفية الحالية. جرّب مسحها لعرض المزيد من الطلبات."
              >
                <Button variant="outline" size="sm">
                  مسح عوامل التصفية
                </Button>
              </EmptyState>
            }
          />
        </div>
        <div data-testid="pinned">
          <DataTable<Order> {...table} pinFirstColumn labels={{ empty: LONG_EMPTY_LABEL }} />
        </div>
      </div>
    );
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    for (const testId of ['default', 'long', 'translated', 'rtl', 'pinned']) {
      await step(testId, async () => {
        const container = tableContainer(canvas.getByTestId(testId));
        await expectEmptyContentInView(container);
        await scrollTable(container, 0);
      });
    }
    await step('the hidden copy of the first load holds the same height', async () => {
      await expect(bodyHeight(canvasElement, 'long-loading')).toBe(bodyHeight(canvasElement, 'long'));
    });
  },
};

// Row actions — a per-row menu appended as a trailing actions column. The first
// argument is `row.original`; the second gives the live TanStack row + table.
export const RowActions: Story = {
  render: () => (
    <DataTable<Order>
      rows={orders}
      columns={columns}
      getRowId={(order) => order.id}
      rowActions={(order) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon" className="size-8">
                <MoreHorizontalIcon />
                <span className="sr-only">Open menu for {order.code}</span>
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuItem>View order</DropdownMenuItem>
            <DropdownMenuItem>Edit</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">Cancel order</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    />
  ),
};

// One action list, two triggers. `rowActions` renders the discoverable `...`
// button (keyboard- and touch-accessible); `contextActions` exposes the SAME
// actions on right-click of the whole row as a power-user accelerator. Driving
// both from a single `orderActions` list keeps the two menus from drifting.
const orderActions = (order: Order) => [
  { label: `View ${order.code}` },
  { label: 'Edit' },
  { label: 'Cancel order', destructive: true },
];

// Row actions reachable two ways — the trailing `...` button AND a right-click
// context menu on the row. Right-click any row to open the same menu.
export const RowActionsWithContextMenu: Story = {
  render: () => (
    <DataTable<Order>
      rows={orders}
      columns={columns}
      getRowId={(order) => order.id}
      rowActions={(order) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon" className="size-8">
                <MoreHorizontalIcon />
                <span className="sr-only">Open menu for {order.code}</span>
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            {orderActions(order).map((action) => (
              <Fragment key={action.label}>
                {action.destructive && <DropdownMenuSeparator />}
                <DropdownMenuItem variant={action.destructive ? 'destructive' : 'default'}>
                  {action.label}
                </DropdownMenuItem>
              </Fragment>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      contextActions={(order) =>
        orderActions(order).map((action) => (
          <Fragment key={action.label}>
            {action.destructive && <ContextMenuSeparator />}
            <ContextMenuItem variant={action.destructive ? 'destructive' : 'default'}>
              {action.label}
            </ContextMenuItem>
          </Fragment>
        ))
      }
    />
  ),
};

// Row selection + bulk actions — a controlled `RowSelectionState`, a leading
// checkbox column, and replace-on-select: while rows are selected the bulk bar
// takes the place of `toolbar` (the views); `toolbarEnd` (search, Columns)
// stays, so you can search for another order and add it to the selection.
// Clearing the selection brings the views back. Rows are filtered outside the
// table, as a server would: a selected order the query hides stays selected
// and counted.
const orderViews = [
  { value: 'all', label: 'All', states: null },
  { value: 'open', label: 'Open', states: ['PaymentAuthorized', 'PaymentSettled', 'PartiallyShipped'] },
  { value: 'done', label: 'Done', states: ['Shipped', 'Delivered'] },
] as const;

export const RowSelection: Story = {
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({});
    const [view, setView] = useState<string>('all');
    const [query, setQuery] = useState('');
    const shown = useMemo(() => {
      const states = orderViews.find((option) => option.value === view)?.states;
      const needle = query.trim().toLowerCase();
      return orders.filter(
        (order) =>
          (states == null || (states as readonly string[]).includes(order.state)) &&
          (needle === '' ||
            order.customer.toLowerCase().includes(needle) ||
            order.code.toLowerCase().includes(needle)),
      );
    }, [view, query]);
    return (
      <DataTable<Order>
        rows={shown}
        columns={columns}
        getRowId={(order) => order.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
        toolbar={
          <Tabs value={view} onValueChange={(next) => setView(String(next))}>
            <TabsList>
              {orderViews.map((option) => (
                <TabsTrigger key={option.value} value={option.value}>
                  {option.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        }
        toolbarEnd={
          <InputGroup className="w-full @sm/table:w-64">
            <InputGroupAddon align="inline-start">
              <InputGroupText>
                <SearchIcon />
              </InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              placeholder="Search orders"
              aria-label="Search orders"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </InputGroup>
        }
        columnVisibility={{ defaultValue: {} }}
        bulkActions={({ selectedCount, clearSelection }) => (
          <>
            <span className="text-sm font-medium">{selectedCount} selected</span>
            <Button variant="outline" size="sm">
              Mark as shipped
            </Button>
            <Button variant="outline" size="sm" onClick={clearSelection}>
              Clear
            </Button>
          </>
        )}
        className="@container/table"
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const search = canvas.getByRole('textbox', { name: 'Search orders' });
    const rowOf = (name: string) =>
      canvas.getByText(name).closest('tr') as HTMLTableRowElement;
    const checkboxOf = (name: string) => within(rowOf(name)).getByRole('checkbox');
    const bulkBar = () => canvasElement.querySelector('[data-slot=data-table-bulk-actions]');
    const searchBox = search.getBoundingClientRect();
    const firstRowTop = rowOf('Ada Lovelace').getBoundingClientRect().top;

    await step('selecting a row keeps search in place and usable', async () => {
      await userEvent.click(checkboxOf('Ada Lovelace'));
      await waitFor(() => expect(bulkBar()).toHaveTextContent('1 selected'));
      await expect(search.closest('[inert]')).toBeNull();
      await expectPx(search.getBoundingClientRect().top, searchBox.top);
      await expectPx(search.getBoundingClientRect().left, searchBox.left);
      await expectPx(rowOf('Ada Lovelace').getBoundingClientRect().top, firstRowTop);
    });

    await step('Tab reaches search after the bulk actions', async () => {
      const clear = within(bulkBar() as HTMLElement).getByRole('button', { name: 'Clear' });
      clear.focus();
      await userEvent.tab();
      await expect(search).toHaveFocus();
    });

    await step('a query keeps the selection, and another row adds to it', async () => {
      await userEvent.type(search, 'Grace');
      await waitFor(() => expect(canvas.queryByText('Ada Lovelace')).toBeNull());
      await expect(bulkBar()).toHaveTextContent('1 selected');
      await userEvent.click(checkboxOf('Grace Hopper'));
      await waitFor(() => expect(bulkBar()).toHaveTextContent('2 selected'));
      await userEvent.clear(search);
      await waitFor(() => expect(checkboxOf('Ada Lovelace')).toHaveAttribute('aria-checked', 'true'));
      await expect(checkboxOf('Grace Hopper')).toHaveAttribute('aria-checked', 'true');
    });

    await step('clearing the selection brings the views back; search stays put', async () => {
      await userEvent.click(within(bulkBar() as HTMLElement).getByRole('button', { name: 'Clear' }));
      await waitFor(() => expect(bulkBar()).toBeNull());
      await expect(canvas.getByRole('tab', { name: 'All' }).closest('[inert]')).toBeNull();
      await expectPx(search.getBoundingClientRect().top, searchBox.top);
      await expectPx(search.getBoundingClientRect().left, searchBox.left);
    });
  },
};

// A sorted leading column beside the select checkbox. The header pill pulls
// back by its `--content-inset` so its label starts with the cell text; the
// select gutter leaves room for that, so the pill (hovered or sorted) does not
// run into the select-all checkbox and stays inside the table.
export const SortedLeadingColumnWithSelection: Story = {
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({});
    const [sorting, setSorting] = useState<SortingState>([{ id: 'code', desc: true }]);
    return (
      <DataTable<Order>
        rows={orders}
        columns={columns}
        getRowId={(order) => order.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
        sorting={{ value: sorting, onValueChange: setSorting, mode: 'client' }}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    const headerRow = canvasElement.querySelector('thead tr') as HTMLElement;
    const pill = canvasElement.querySelector('thead [data-slot=data-table-column-header]') as HTMLElement;
    const checkbox = canvasElement.querySelector('thead [role=checkbox]') as HTMLElement;
    const container = canvasElement.querySelector('[data-slot=table-container]') as HTMLElement;
    const firstCell = canvasElement.querySelector('tbody tr td[data-column-id=code]') as HTMLElement;
    await step('the pill and the checkbox do not touch', async () => {
      await userEvent.hover(headerRow);
      await userEvent.hover(pill);
      const pillBox = pill.getBoundingClientRect();
      const checkboxBox = checkbox.getBoundingClientRect();
      await expect(pillBox.left - checkboxBox.right, 'gap between checkbox and pill').toBeGreaterThanOrEqual(4);
    });
    await step('the pill stays inside the table', async () => {
      const pillBox = pill.getBoundingClientRect();
      const containerBox = container.getBoundingClientRect();
      await expect(pillBox.left).toBeGreaterThanOrEqual(containerBox.left);
      await expect(pillBox.right).toBeLessThanOrEqual(containerBox.right);
    });
    await step('the header label starts with the cell text', async () => {
      await expectPx(textLeft(pill), textLeft(firstCell));
    });
  },
};

// The selection kept in session storage. `selectionStorageKey` names the list
// and anything that scopes its rows (here a channel). The table restores the
// stored ids on its first load, stores every change (with the ids of rows on
// other pages) and switches to the key's own selection when the key changes.
// Select rows, reload the story: they are selected again.
function StoredSelectionTable({
  storageKey,
  controlled = true,
  channels = false,
}: {
  storageKey: string;
  controlled?: boolean;
  channels?: boolean;
}) {
  const [page, setPage] = useState(1);
  const [channel, setChannel] = useState('a');
  const [mount, setMount] = useState(0);
  const [received, setReceived] = useState<number>();
  const [selection, setSelection] = useState<RowSelectionState>({});
  const pageRows = useMemo(() => pagedOrders.slice((page - 1) * 10, page * 10), [page]);
  const count = Object.keys(selection).filter((id) => selection[id]).length;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setMount((n) => n + 1)}>
          Remount the table
        </Button>
        {channels &&
          ['a', 'b'].map((id) => (
            <Button
              key={id}
              variant={channel === id ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setChannel(id)}
            >
              {`Channel ${id.toUpperCase()}`}
            </Button>
          ))}
        <span data-testid="selected-count" className="text-muted-foreground text-sm">
          {count} selected
        </span>
      </div>
      <DataTable<Order>
        key={mount}
        rows={pageRows}
        columns={columns}
        getRowId={(order) => order.id}
        selectionStorageKey={channels ? `${storageKey}:${channel}` : storageKey}
        rowSelection={
          controlled
            ? { value: selection, onValueChange: setSelection }
            : { defaultValue: {}, onValueChange: setSelection }
        }
        pagination={{
          page,
          pageSize: 10,
          totalItems: pagedOrders.length,
          onPageChange: setPage,
        }}
        // The count is the count of the ids. The action acts on the ids, and says
        // so when the rows it has are fewer than the ids.
        bulkActions={({ selectedCount, selectedRowIds, selection: loaded, missingRowIds }) => (
          <>
            <span className="text-sm font-medium">{selectedCount} selected</span>
            <Button variant="outline" size="sm" onClick={() => setReceived(selectedRowIds.length)}>
              Archive
            </Button>
            <span data-testid="bulk-received" className="text-sm">
              {received == null ? 'Not run' : `Archived ${received} ids`}
              {missingRowIds.length > 0 && ` (${loaded.length} loaded, ${missingRowIds.length} not)`}
            </span>
          </>
        )}
      />
    </div>
  );
}

export const SelectionStorage: Story = {
  render: () => <StoredSelectionTable storageKey="story:selection-storage" />,
};

const storedIds = (key: string) =>
  JSON.parse(sessionStorage.getItem(`vendure-ui:data-table:selection:${key}`) ?? '[]') as string[];

const clearStoredSelection = (key: string) => {
  for (const suffix of ['', ':a', ':b']) {
    sessionStorage.removeItem(`vendure-ui:data-table:selection:${key}${suffix}`);
  }
};

// Restore on first load, a write on every change, other pages' ids kept, a key
// change that carries nothing over, and a remount (a reload, or a visit to
// another page and back) that selects the same rows again.
const playStoredSelection =
  (key: string): Story['play'] =>
  async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const row = (n: number) => canvas.getByRole('checkbox', { name: `Select row ${n}` });
    const count = () => canvas.getByTestId('selected-count');
    await step('select rows on two pages', async () => {
      await userEvent.click(row(1));
      await userEvent.click(row(2));
      await waitFor(() => expect(count()).toHaveTextContent('2 selected'));
      await userEvent.click(canvas.getByRole('button', { name: 'Go to next page' }));
      await waitFor(() => expect(row(1)).toHaveAttribute('aria-checked', 'false'));
      await userEvent.click(row(1));
      await waitFor(() => expect(count()).toHaveTextContent('3 selected'));
    });

    await step('the ids of every page are stored', async () => {
      const keyForCurrentChannel = canvas.queryByRole('button', { name: 'Channel A' })
        ? `${key}:a`
        : key;
      await expect(storedIds(keyForCurrentChannel).sort()).toEqual(['p1', 'p11', 'p2']);
    });

    await step('a remount restores the selection on its first load', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Remount the table' }));
      await waitFor(() => expect(row(1)).toHaveAttribute('aria-checked', 'true'));
      await expect(count()).toHaveTextContent('3 selected');
      // The bar and the action agree on 3, though only the rows of the loaded page
      // (p11) are known after the remount: the action is told the others are missing.
      // The bar eases in after the remount: wait until it shows.
      await waitFor(() =>
        expect(canvas.getByText('3 selected', { selector: '.font-medium' })).toBeVisible(),
      );
      await userEvent.click(canvas.getByRole('button', { name: 'Archive' }));
      await expect(canvas.getByTestId('bulk-received')).toHaveTextContent(
        'Archived 3 ids (1 loaded, 2 not)',
      );
      await userEvent.click(canvas.getByRole('button', { name: 'Go to previous page' }));
      await waitFor(() => expect(row(2)).toHaveAttribute('aria-checked', 'true'));
    });

    if (canvas.queryByRole('button', { name: 'Channel B' })) {
      await step('a new key shows its own selection and carries nothing over', async () => {
        await userEvent.click(canvas.getByRole('button', { name: 'Channel B' }));
        await waitFor(() => expect(count()).toHaveTextContent('0 selected'));
        await expect(row(1)).toHaveAttribute('aria-checked', 'false');
        await expect(storedIds(`${key}:b`)).toEqual([]);
        // The switch stored nothing under either key.
        await expect(storedIds(`${key}:a`).sort()).toEqual(['p1', 'p11', 'p2']);
        await userEvent.click(row(3));
        await waitFor(() => expect(count()).toHaveTextContent('1 selected'));
        await expect(storedIds(`${key}:b`)).toEqual(['p3']);
        await userEvent.click(canvas.getByRole('button', { name: 'Channel A' }));
        await waitFor(() => expect(count()).toHaveTextContent('3 selected'));
        await expect(row(1)).toHaveAttribute('aria-checked', 'true');
      });
    }

    await step('an empty selection removes its entry', async () => {
      await userEvent.click(row(1));
      await userEvent.click(row(2));
      await userEvent.click(canvas.getByRole('button', { name: 'Go to next page' }));
      await waitFor(() => expect(row(1)).toHaveAttribute('aria-checked', 'true'));
      await userEvent.click(row(1));
      await waitFor(() => expect(count()).toHaveTextContent('0 selected'));
      const stored = canvas.queryByRole('button', { name: 'Channel A' }) ? `${key}:a` : key;
      await expect(sessionStorage.getItem(`vendure-ui:data-table:selection:${stored}`)).toBeNull();
    });

    clearStoredSelection(key);
  };

export const SelectionStorageControlled: Story = {
  name: 'Selection storage · controlled, with channels',
  render: () => <StoredSelectionTable storageKey="story:stored-controlled" channels />,
  beforeEach: () => clearStoredSelection('story:stored-controlled'),
  play: playStoredSelection('story:stored-controlled'),
};

export const SelectionStorageUncontrolled: Story = {
  name: 'Selection storage · uncontrolled',
  render: () => (
    <StoredSelectionTable storageKey="story:stored-uncontrolled" controlled={false} />
  ),
  beforeEach: () => clearStoredSelection('story:stored-uncontrolled'),
  play: playStoredSelection('story:stored-uncontrolled'),
};

// Storage that throws, as a blocked or full store does. The table still works:
// the selection lasts until it unmounts.
export const SelectionStorageBlocked: Story = {
  render: () => <StoredSelectionTable storageKey="story:stored-blocked" />,
  beforeEach: () => {
    const real = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
    const blocked = () => {
      throw new DOMException('blocked', 'QuotaExceededError');
    };
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      get: () => ({ getItem: blocked, setItem: blocked, removeItem: blocked }),
    });
    return () => {
      if (real) Object.defineProperty(window, 'sessionStorage', real);
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select row 1' }));
    await waitFor(() =>
      expect(canvas.getByRole('checkbox', { name: 'Select row 1' })).toHaveAttribute(
        'aria-checked',
        'true',
      ),
    );
    await expect(canvas.getByTestId('selected-count')).toHaveTextContent('1 selected');
  },
};

// Column visibility — a controlled `VisibilityState` and the "Columns" column picker.
// Toggling an item hides its column live; the checkbox column is never listed.
export const ColumnVisibility: Story = {
  render: () => {
    const [visibility, setVisibility] = useState<VisibilityState>({ items: false });
    return (
      <DataTable<Order>
        rows={orders}
        columns={columns}
        getRowId={(order) => order.id}
        header={
          <PageHeader>
            <PageHeaderContent>
              <PageHeaderTitle>Orders</PageHeaderTitle>
              <PageHeaderDescription>Choose which columns to show.</PageHeaderDescription>
            </PageHeaderContent>
          </PageHeader>
        }
        columnVisibility={{ value: visibility, onValueChange: setVisibility }}
      />
    );
  },
};

// Toolbar with everything — search, the add-filter menu and the column picker.
// The column picker stays at the end of the row; the search takes the slack.
export const ToolbarWithSearchFiltersAndColumns: Story = {
  render: () => {
    const [filters, setFilters] = useState<ColumnFiltersState>([]);
    return (
      <DataTable<Order>
        rows={orders}
        columns={columns}
        getRowId={(order) => order.id}
        header={
          <PageHeader>
            <PageHeaderContent>
              <PageHeaderTitle>Orders</PageHeaderTitle>
              <PageHeaderDescription>Search, filter and choose columns.</PageHeaderDescription>
            </PageHeaderContent>
          </PageHeader>
        }
        toolbar={
          <InputGroup className="flex-1">
            <InputGroupAddon align="inline-start">
              <InputGroupText>
                <SearchIcon />
              </InputGroupText>
            </InputGroupAddon>
            <InputGroupInput placeholder="Search orders" />
          </InputGroup>
        }
        filters={{ value: filters, onValueChange: setFilters, columns: filterColumns }}
        columnVisibility={{ defaultValue: {} }}
      />
    );
  },
};

// Add filter and Columns with no search input: Add filter stays at the start
// of the row, the column picker at the end.
export const ToolbarWithFiltersAndColumns: Story = {
  render: () => {
    const [filters, setFilters] = useState<ColumnFiltersState>([]);
    return (
      <DataTable<Order>
        rows={orders}
        columns={columns}
        getRowId={(order) => order.id}
        header={
          <PageHeader>
            <PageHeaderContent>
              <PageHeaderTitle>Orders</PageHeaderTitle>
              <PageHeaderDescription>Filter and choose columns.</PageHeaderDescription>
            </PageHeaderContent>
          </PageHeader>
        }
        filters={{ value: filters, onValueChange: setFilters, columns: filterColumns }}
        columnVisibility={{ defaultValue: {} }}
      />
    );
  },
};

function FilterValueTable({ labels }: { labels?: DataTableProps<Order>['labels'] }) {
  const [filters, setFilters] = useState<ColumnFiltersState>([]);
  return (
    <DataTable<Order>
      rows={orders}
      columns={columns}
      getRowId={(order) => order.id}
      filters={{ value: filters, onValueChange: setFilters, columns: filterColumns }}
      labels={labels}
    />
  );
}

/** Opens Add filter, picks the Order column and returns the value input named `name`. */
async function openFilterValueInput(canvasElement: HTMLElement, name: string) {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'Add filter' }));
  const popover = await waitFor(() => {
    const element = canvasElement.ownerDocument.querySelector<HTMLElement>(
      '[data-slot="popover-content"]',
    );
    if (!element) throw new Error('The filter popover is not open');
    return element;
  });
  await expect(popover).toHaveAccessibleName('Add filter');
  await userEvent.click(within(popover).getByRole('button', { name: 'Order' }));
  return within(popover).findByRole('textbox', { name });
}

// The default filter editor's value input: "Value" is its placeholder and its
// accessible name.
export const FilterValueInput: Story = {
  render: () => <FilterValueTable />,
  play: async ({ canvasElement }) => {
    const input = await openFilterValueInput(canvasElement, 'Value');
    await expect(input).toHaveAttribute('placeholder', 'Value');
  },
};

// `FormatProvider`'s `messages.dataTable.filterValue` names the value input.
export const FilterValueInputMessages: Story = {
  render: () => (
    <FormatProvider messages={{ dataTable: { filterValue: 'Wert' } }}>
      <FilterValueTable />
    </FormatProvider>
  ),
  play: async ({ canvasElement }) => {
    const input = await openFilterValueInput(canvasElement, 'Wert');
    await expect(input).toHaveAttribute('placeholder', 'Wert');
  },
};

// `labels.filterValue` wins over `messages`.
export const FilterValueInputLabel: Story = {
  render: () => (
    <FormatProvider messages={{ dataTable: { filterValue: 'Wert' } }}>
      <FilterValueTable labels={{ filterValue: 'Contains' }} />
    </FormatProvider>
  ),
  play: async ({ canvasElement }) => {
    const input = await openFilterValueInput(canvasElement, 'Contains');
    await expect(input).toHaveAttribute('placeholder', 'Contains');
  },
};

function MessagesTable() {
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [visibility, setVisibility] = useState<VisibilityState>({});
  return (
    <DataTable<Order>
      rows={orders.slice(0, 3)}
      columns={columns}
      getRowId={(order) => order.id}
      rowSelection={{ value: selection, onValueChange: setSelection }}
      columnVisibility={{ value: visibility, onValueChange: setVisibility }}
    />
  );
}

// The header checkbox's tooltips and the Columns menu heading come from
// `FormatProvider`'s `messages.dataTable`, like every other DataTable text.
export const Messages: Story = {
  tags: ['!autodocs'],
  render: () => (
    <FormatProvider
      messages={{
        dataTable: {
          selectAllRows: 'Alle Zeilen auswählen',
          selectAllOnPage: 'Alle auf dieser Seite auswählen',
          clearPageSelection: 'Auswahl auf dieser Seite aufheben',
          columnsTrigger: 'Spalten',
          columnsHeading: 'Spalten ein- und ausblenden',
        },
      }}
    >
      <MessagesTable />
    </FormatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const selectAll = canvas.getByRole('checkbox', { name: 'Alle Zeilen auswählen' });
    await afterEffects();
    await userEvent.hover(selectAll);
    await expect(await body.findByText('Alle auf dieser Seite auswählen')).toBeInTheDocument();
    await userEvent.click(selectAll);
    await userEvent.unhover(selectAll);
    await userEvent.hover(selectAll);
    await expect(await body.findByText('Auswahl auf dieser Seite aufheben')).toBeInTheDocument();
    await userEvent.click(selectAll);
    await userEvent.unhover(selectAll);
    await userEvent.click(canvas.getByRole('button', { name: 'Spalten' }));
    const heading = await body.findByText('Spalten ein- und ausblenden');
    // The menu fades in.
    await waitFor(() => expect(heading).toBeVisible());
    await userEvent.keyboard('{Escape}');
  },
};

// Filters with applied chips — a controlled `ColumnFiltersState` seeded with one
// filter, the core add-filter menu (from `filters.columns`), and the chip row.
// An applied filter is a `Chip` with `onRemove`, by decision — not a FilterChip.
export const FiltersWithAppliedChips: Story = {
  render: () => {
    const [filters, setFilters] = useState<ColumnFiltersState>([
      { id: 'customer', value: { contains: 'Ada' } },
    ]);
    return (
      <DataTable<Order>
        rows={orders}
        columns={columns}
        getRowId={(order) => order.id}
        header={
          <PageHeader>
            <PageHeaderContent>
              <PageHeaderTitle>Orders</PageHeaderTitle>
              <PageHeaderDescription>Filter with the chip row.</PageHeaderDescription>
            </PageHeaderContent>
            <PageHeaderActions>
              <Button>New order</Button>
            </PageHeaderActions>
          </PageHeader>
        }
        toolbar={
          <InputGroup className="flex-1">
            <InputGroupAddon align="inline-start">
              <InputGroupText>
                <SearchIcon />
              </InputGroupText>
            </InputGroupAddon>
            <InputGroupInput placeholder="Search orders" />
          </InputGroup>
        }
        filters={{
          value: filters,
          onValueChange: setFilters,
          columns: filterColumns,
          inlineChipLimit: 2,
        }}
      />
    );
  },
};

/** Orders whose fields contain each applied filter: a stand-in for a server read. */
function filterOrders(filters: ColumnFiltersState): Order[] {
  return orders.filter((order) =>
    filters.every((filter) => {
      const needle = String((filter.value as { contains?: unknown }).contains ?? '').toLowerCase();
      return String(order[filter.id as keyof Order]).toLowerCase().includes(needle);
    }),
  );
}

function ClearFiltersTable({ initial }: { initial: ColumnFiltersState }) {
  const [filters, setFilters] = useState<ColumnFiltersState>(initial);
  return (
    <DataTable<Order>
      rows={filterOrders(filters)}
      columns={columns}
      getRowId={(order) => order.id}
      header={
        <PageHeader>
          <PageHeaderContent>
            <PageHeaderTitle>Orders</PageHeaderTitle>
            <PageHeaderDescription>Clear filters after the chips.</PageHeaderDescription>
          </PageHeaderContent>
        </PageHeader>
      }
      filters={{
        value: filters,
        onValueChange: setFilters,
        columns: filterColumns,
        clearFilters: true,
      }}
      emptyState={
        <EmptyState
          illustration={null}
          title="No matching orders"
          description="Change your filters."
        >
          <Button variant="outline" onClick={() => setFilters([])}>
            Clear filters
          </Button>
        </EmptyState>
      }
    />
  );
}

const clearFiltersButtons = (canvasElement: HTMLElement) => {
  const buttons = [...canvasElement.querySelectorAll('button')].filter(
    (button) => button.textContent?.trim() === 'Clear filters',
  );
  return {
    toolbar: buttons.filter((button) => !button.closest('[data-slot="empty-state"]')).length,
    emptyState: buttons.filter((button) => button.closest('[data-slot="empty-state"]')).length,
  };
};

// `filters.clearFilters` — "Clear filters" after the chips, while a chip
// applies and rows match. A search alone shows no button: the field has its
// own clear. The chip line keeps the button's height (h-7), so the table does
// not move when the button hides.
export const FiltersWithClearFilters: Story = {
  render: () => <ClearFiltersTable initial={[{ id: 'customer', value: { contains: 'Ada' } }]} />,
  play: async ({ canvasElement }) => {
    const chips = canvasElement.querySelector<HTMLElement>('[data-slot="list-header-chips"]');
    await expect(chips?.lastElementChild?.textContent).toBe('Clear filters');
    await expect(clearFiltersButtons(canvasElement)).toEqual({ toolbar: 1, emptyState: 0 });
    await expectPx(chips?.getBoundingClientRect().height, 28);
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Clear filters' }));
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-slot="list-header-chips"]')).toBeNull(),
    );
    await expect(clearFiltersButtons(canvasElement)).toEqual({ toolbar: 0, emptyState: 0 });
  },
};

// A chip with no matching rows: the empty state holds the only "Clear
// filters". The chip line keeps the height it has with the button.
export const FiltersWithClearFiltersNoMatches: Story = {
  render: () => <ClearFiltersTable initial={[{ id: 'customer', value: { contains: 'Nobody' } }]} />,
  play: async ({ canvasElement }) => {
    await expect(clearFiltersButtons(canvasElement)).toEqual({ toolbar: 0, emptyState: 1 });
    const chips = canvasElement.querySelector<HTMLElement>('[data-slot="list-header-chips"]');
    await expectPx(chips?.getBoundingClientRect().height, 28);
  },
};

/** A text editor for one filter, in a popover anchored to its chip. */
function ContainsEditor({ open, onOpenChange, anchor, value, onChange, column }: DataTableFilterEditorContext<Order>) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverContent anchor={anchor} className="w-64 gap-2 p-2">
        <Input
          autoFocus
          aria-label={`${String(column.label)} contains`}
          defaultValue={String(value?.contains ?? '')}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            const next = event.currentTarget.value;
            onChange(next ? { contains: next } : undefined);
            onOpenChange(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

const editableFilterColumns: DataTableFilterColumn<Order>[] = filterColumns.map((column) => ({
  ...column,
  renderEditor: (ctx) => <ContainsEditor {...ctx} />,
}));

// `filters.columns[].renderEditor` — an editable chip. Its label is a button
// that opens the consumer's editor, anchored to the chip; × still removes.
export const FiltersWithEditableChips: Story = {
  render: () => {
    const [filters, setFilters] = useState<ColumnFiltersState>([
      { id: 'customer', value: { contains: 'Ada' } },
    ]);
    return (
      <DataTable<Order>
        rows={filterOrders(filters)}
        columns={columns}
        getRowId={(order) => order.id}
        header={
          <PageHeader>
            <PageHeaderContent>
              <PageHeaderTitle>Orders</PageHeaderTitle>
              <PageHeaderDescription>Click a chip to edit its filter.</PageHeaderDescription>
            </PageHeaderContent>
          </PageHeader>
        }
        filters={{
          value: filters,
          onValueChange: setFilters,
          columns: editableFilterColumns,
          clearFilters: true,
        }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const edit = canvasElement.querySelector<HTMLButtonElement>('[data-slot="chip-edit"]');
    await expect(edit).not.toBeNull();
    await expect(edit).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(edit!);
    const input = await within(document.body).findByRole('textbox', { name: 'Customer contains' });
    await expect(edit).toHaveAttribute('aria-expanded', 'true');
    await userEvent.clear(input);
    await userEvent.type(input, 'Grace{Enter}');
    await waitFor(() => expect(canvas.getByText(/contains Grace/)).toBeInTheDocument());
  },
};

// footerRows — presentational rows appended after the data rows: the
// order-detail totals shape. They render only alongside real rows (never with
// the skeleton or empty states) and ignore selection, sorting, and pagination.
export const FooterRows: Story = {
  render: () => {
    const items = orders.slice(0, 4);
    const subtotal = items.reduce((sum, order) => sum + order.total, 0);
    const shipping = 950;
    return (
      <DataTable<Order>
        rows={items}
        columns={columns}
        getRowId={(order) => order.id}
        footerRows={({ columnCount }) => (
          <>
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columnCount - 1} className="text-muted-foreground text-right">
                Subtotal
              </TableCell>
              <TableCell>
                <Money value={subtotal} currency="USD" locale="en-US" />
              </TableCell>
            </TableRow>
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columnCount - 1} className="text-muted-foreground text-right">
                Shipping
              </TableCell>
              <TableCell>
                <Money value={shipping} currency="USD" locale="en-US" />
              </TableCell>
            </TableRow>
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columnCount - 1} className="text-right font-medium">
                Total
              </TableCell>
              <TableCell className="font-medium">
                <Money value={subtotal + shipping} currency="USD" locale="en-US" />
              </TableCell>
            </TableRow>
          </>
        )}
      />
    );
  },
};

// onTableReady — capture the referentially stable TanStack table instance for
// controls that live OUTSIDE the DataTable (saved-view controls, an external
// toolbar) without rendering a slot just to reach the table. The callback fires
// once after mount; the captured instance stays live, so the external "Clear
// sorting" button drives the same table the header sort toggles do.
export const OnTableReady: Story = {
  render: () => {
    const [sorting, setSorting] = useState<SortingState>([{ id: 'total', desc: true }]);
    const [table, setTable] = useState<TableInstance<Order> | null>(null);
    return (
      <div className="flex flex-col gap-3">
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            disabled={sorting.length === 0}
            onClick={() => table?.resetSorting()}
          >
            Clear sorting
          </Button>
        </div>
        <DataTable<Order>
          rows={orders}
          columns={columns}
          getRowId={(order) => order.id}
          sorting={{ value: sorting, onValueChange: setSorting, mode: 'client' }}
          onTableReady={setTable}
        />
      </div>
    );
  },
};

// frame="plain" — the same band structure without the card chrome, for a table
// embedded in an existing card (dashboard-widget shape): the host card is the
// frame, and the table still bleeds to its edges.
export const PlainFrame: Story = {
  render: () => (
    <Card className="w-[640px]">
      <CardHeader>
        <CardTitle>Latest orders</CardTitle>
        <CardAction>
          <Button variant="ghost" size="xs">
            View all
          </Button>
        </CardAction>
      </CardHeader>
      <DataTable<Order>
        rows={orders.slice(0, 5)}
        columns={columns}
        getRowId={(order) => order.id}
        frame="plain"
      />
    </Card>
  ),
};

// Cell text lines up with its header text, also in styled cells. Each styled
// atom (StatusBadge, Badge, Button, IdChip) sets `--content-inset`, the
// distance from its box to its first letter, and the cell pulls it back by
// that much. The Status chips' 27px inset reaches past the cell padding, so
// that column indents its header and its plain "Draft" cell instead: no chip
// leaves its cell. The name comes first and the status directly after it, so
// no chip sits against the card border. The Hidden chip sits one wrapper deep, as in a tooltip
// trigger. The Channel column mixes a Badge with an icon and plain text. The
// play function measures every column, row by row.
interface Product {
  id: string;
  name: string;
  state: 'Live' | 'Hidden' | 'Draft';
  channel: string | null;
  sku: string;
}

const products: Product[] = [
  { id: 'prod_8f2k1m9qz4', name: 'Laptop Stand', state: 'Live', channel: 'Default', sku: 'LS-001' },
  { id: 'prod_3n7c0w2yx8', name: 'USB-C Hub', state: 'Hidden', channel: null, sku: 'HUB-07' },
  { id: 'prod_5t9b4r6vd1', name: 'Desk Lamp', state: 'Draft', channel: 'Outlet', sku: 'DL-220' },
];

const alignmentColumns: ColumnDef<Product>[] = [
  { accessorKey: 'name', header: 'Name' },
  {
    accessorKey: 'state',
    header: 'Status',
    cell: ({ row }) =>
      row.original.state === 'Draft' ? (
        <span className="text-muted-foreground">Draft</span>
      ) : row.original.state === 'Hidden' ? (
        // One wrapper deep, as inside a tooltip trigger: the chip still lines up.
        <span className="inline-flex">
          <StatusBadge tone="neutral">Hidden</StatusBadge>
        </span>
      ) : (
        <StatusBadge tone="success">Live</StatusBadge>
      ),
  },
  {
    accessorKey: 'channel',
    header: 'Channel',
    cell: ({ row }) =>
      row.original.channel ? (
        <Badge>
          <StoreIcon data-icon="inline-start" />
          {row.original.channel}
        </Badge>
      ) : (
        'None'
      ),
  },
  {
    accessorKey: 'sku',
    header: 'SKU',
    enableSorting: false,
    cell: ({ row }) => <Badge variant="outline">{row.original.sku}</Badge>,
  },
  {
    accessorKey: 'id',
    header: 'ID',
    enableSorting: false,
    cell: ({ row }) => <IdChip value={row.original.id} />,
  },
  {
    id: 'variants',
    header: 'Variants',
    enableSorting: false,
    cell: () => (
      <Button variant="outline" size="sm">
        Edit variants
      </Button>
    ),
  },
];

// The left edge of the first visible letter in an element. Screen-reader-only
// and aria-hidden text does not count: nobody sees it.
function textLeft(element: Element): number {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.textContent?.trim() &&
      !node.parentElement?.closest('.sr-only, [aria-hidden="true"]')
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT,
  });
  const node = walker.nextNode();
  if (!node?.textContent) throw new Error(`No visible text in ${element.outerHTML}`);
  const range = document.createRange();
  const start = node.textContent.search(/\S/);
  range.setStart(node, start);
  range.setEnd(node, start + 1);
  return range.getBoundingClientRect().left;
}

export const CellTextAlignment: Story = {
  render: () => {
    const [sorting, setSorting] = useState<SortingState>([]);
    return (
      <DataTable<Product>
        rows={products}
        columns={alignmentColumns}
        getRowId={(product) => product.id}
        sorting={{ value: sorting, onValueChange: setSorting, mode: 'client' }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const headers = [...canvasElement.querySelectorAll('thead th')];
    await expect(headers).toHaveLength(alignmentColumns.length);
    // A plain header label looks the same as a sortable one: only the sort
    // icon tells them apart.
    const labelStyle = (header: Element) => {
      const label = header.querySelector('[data-slot=data-table-column-header]') ?? header;
      const { fontSize, fontWeight, color } = getComputedStyle(label);
      return { fontSize, fontWeight, color };
    };
    const sortable = headers.find((header) => header.querySelector('button')) as Element;
    const plain = headers.find((header) => !header.querySelector('button')) as Element;
    await expect(sortable).toBeDefined();
    await expect(plain).toBeDefined();
    for (const header of headers) {
      await expect(labelStyle(header), header.textContent ?? '').toEqual(labelStyle(sortable));
    }
    // Both labels start at the header's padding edge.
    const labelInset = (header: Element) =>
      textLeft(header) -
      header.getBoundingClientRect().left -
      Number.parseFloat(getComputedStyle(header).paddingLeft);
    await expectPx(labelInset(plain), labelInset(sortable));
    for (const row of canvasElement.querySelectorAll('tbody tr')) {
      const cells = [...row.querySelectorAll('td')];
      for (const [index, cell] of cells.entries()) {
        const header = headers[index] as Element;
        const offset = textLeft(cell) - textLeft(header);
        await expect(Math.abs(offset), `${header.textContent}: ${cell.textContent}`).toBeLessThanOrEqual(0.5);
        // Nothing leaves its cell: the content box (also one wrapper deep)
        // starts inside the cell.
        const first = cell.firstElementChild;
        // In the first column the chip keeps the card inset clear, less one
        // gutter (the cell's end padding).
        const style = getComputedStyle(cell);
        const indent = Number.parseFloat(cell.style.getPropertyValue('--column-indent')) || 0;
        const padding = Number.parseFloat(style.paddingLeft) - indent;
        const clear = padding - Math.min(padding, Number.parseFloat(style.paddingRight));
        for (const content of [first, first?.firstElementChild]) {
          if (!content) continue;
          const offset = content.getBoundingClientRect().left - cell.getBoundingClientRect().left;
          await expect(offset, `${header.textContent} box`).toBeGreaterThanOrEqual(clear - PIXEL_TOLERANCE);
        }
      }
    }
  },
};

// Number columns set `meta: { align: 'end' }`: the header label, its sort
// icon and the cells line up on the end side, so the digits line up.
const endAlignedColumns: ColumnDef<Order>[] = columns.map((column) =>
  'accessorKey' in column && (column.accessorKey === 'items' || column.accessorKey === 'total')
    ? { ...column, meta: { align: 'end' } satisfies DataTableColumnMeta }
    : column,
);

// The inline-end edge of the visible text: its rightmost edge, or its leftmost
// edge (negated) in right-to-left. Measured over all text boxes, so an LTR run
// inside an RTL cell (a price) still counts by where it sits on screen.
function textEnd(element: Element): number {
  const rtl = getComputedStyle(element).direction === 'rtl';
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.textContent?.trim() && !node.parentElement?.closest('.sr-only, [aria-hidden="true"]')
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT,
  });
  let edge = Number.NEGATIVE_INFINITY;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (rect.width === 0) continue;
      edge = Math.max(edge, rtl ? -rect.left : rect.right);
    }
  }
  if (edge === Number.NEGATIVE_INFINITY) throw new Error(`No visible text in ${element.outerHTML}`);
  return edge;
}

function EndAlignedTable() {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'total', desc: true }]);
  return (
    <DataTable<Order>
      rows={orders}
      columns={endAlignedColumns}
      getRowId={(order) => order.id}
      sorting={{ value: sorting, onValueChange: setSorting, mode: 'client' }}
    />
  );
}

async function expectEndAligned(canvasElement: HTMLElement) {
  const headers = [...canvasElement.querySelectorAll('thead th')];
  for (const id of ['items', 'total']) {
    const index = headers.findIndex((header) => header.getAttribute('data-column-id') === id);
    const header = headers[index] as Element;
    // The sort icon comes before the label, so the label ends where the cells end.
    const button = header.querySelector('[data-slot=data-table-column-header]') as HTMLElement;
    await expect(button).toBeTruthy();
    const icon = button.querySelector('svg') as SVGElement;
    const rtl = getComputedStyle(button).direction === 'rtl';
    const iconEnd = rtl ? -icon.getBoundingClientRect().left : icon.getBoundingClientRect().right;
    await expect(iconEnd, `${id} icon before label`).toBeLessThan(textEnd(button));
    for (const row of canvasElement.querySelectorAll('tbody tr')) {
      const cell = row.querySelectorAll('td')[index] as Element;
      await expectPx(textEnd(cell), textEnd(button));
    }
  }
}

export const EndAlignedColumns: Story = {
  render: () => <EndAlignedTable />,
  play: async ({ canvasElement }) => {
    await expectEndAligned(canvasElement);
  },
};

// The same table in right-to-left: the end side is the left.
export const EndAlignedColumnsRtl: Story = {
  render: () => (
    <div dir="rtl">
      <EndAlignedTable />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectEndAligned(canvasElement);
  },
};

// Product variants: every row opens its variant. The name is a DataTableRowLink,
// whose link covers the row; the SKU copy chip, the select checkbox, the
// Product link and the actions menu sit above it and keep their own action.
interface Variant {
  id: string;
  name: string;
  sku: string;
  enabled: boolean;
  price: number; // minor units (cents)
  product: { id: string; name: string };
}

const variants: Variant[] = [
  {
    id: '1',
    name: 'Laptop 13 inch 8GB',
    sku: 'L2201308',
    enabled: true,
    price: 155880,
    product: { id: 'laptop', name: 'Laptop' },
  },
  {
    id: '2',
    name: 'Laptop 15 inch 8GB',
    sku: 'L2201508',
    enabled: true,
    price: 167880,
    product: { id: 'laptop', name: 'Laptop' },
  },
  {
    id: '3',
    name: 'Tablet 32GB',
    sku: 'TBL200032',
    enabled: false,
    price: 39480,
    product: { id: 'tablet', name: 'Tablet' },
  },
  {
    id: '4',
    name: 'Wireless Optical Mouse',
    sku: '834444',
    enabled: true,
    price: 2279,
    product: { id: 'mouse', name: 'Wireless Optical Mouse' },
  },
];

const variantColumns: ColumnDef<Variant>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => (
      <DataTableRowLink href={`#/variants/${row.original.id}`}>{row.original.name}</DataTableRowLink>
    ),
  },
  {
    accessorKey: 'sku',
    header: 'SKU',
    cell: ({ row }) => (
      <IdChip
        value={row.original.sku}
        truncate="none"
        reveal="row"
        copyLabel="Copy SKU"
      />
    ),
  },
  {
    accessorKey: 'enabled',
    header: 'Status',
    cell: ({ row }) =>
      row.original.enabled ? (
        <StatusBadge tone="success" reveal="row">
          Enabled
        </StatusBadge>
      ) : (
        <StatusBadge tone="neutral">Disabled</StatusBadge>
      ),
  },
  {
    accessorKey: 'price',
    header: 'Price',
    cell: ({ row }) => <Money value={row.original.price} currency="USD" locale="en-US" />,
  },
  {
    id: 'product',
    header: 'Product',
    cell: ({ row }) => (
      <a
        href={`#/products/${row.original.product.id}`}
        className="underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        {row.original.product.name}
      </a>
    ),
  },
];

function stubClipboard() {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async () => {} },
  });
}

// The topmost element at the centre of `element`, as a real pointer hits it.
function hitAt(element: Element): Element {
  const box = element.getBoundingClientRect();
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  if (!hit) throw new Error(`Nothing at the centre of ${element.outerHTML}`);
  return hit;
}

// `userEvent.click` moves a pointer onto the element first and never moves it
// off. On a copy chip that hover can open the chip's tooltip, and only a
// pointer leaving the chip closes it again. The test runner's real mouse never
// entered the chip, so after the play function it cannot close that tooltip.
async function clickCopyChip(chip: Element) {
  await userEvent.click(chip);
  await userEvent.unhover(chip);
}

function clearHash() {
  history.replaceState(null, '', `${location.pathname}${location.search}`);
}

/** Each column header's left edge and width in the DataTable inside `[data-testid=testId]`. */
function headerRects(canvasElement: HTMLElement, testId: string) {
  return Array.from(
    within(canvasElement).getByTestId(testId).querySelectorAll('thead th'),
    (cell) => {
      const box = cell.getBoundingClientRect();
      return [Math.round(box.left), Math.round(box.width)];
    },
  );
}

// The variant columns with widths, as a list page sets them. The actions
// column after them takes the rest of the row.
const variantWidths: Record<string, number> = {
  name: 320,
  sku: 176,
  enabled: 144,
  price: 128,
  product: 192,
};
const variantActions = () => (
  <Button variant="ghost" size="icon" className="size-8" aria-label="More actions">
    <MoreHorizontalIcon />
  </Button>
);
const sizedVariantColumns: ColumnDef<Variant>[] = variantColumns.map((column) => {
  const key = (column as { accessorKey?: string }).accessorKey ?? column.id ?? '';
  const width = variantWidths[key];
  if (width == null) return column;
  const meta: DataTableColumnMeta = { ...column.meta, width };
  // Status is a StatusBadge chip with an icon: its header sits where the
  // label will be in every state.
  if (key === 'enabled') meta.contentInset = 'status-badge';
  return { ...column, meta };
});

/** The end padding of the last header cell: it holds the row chevron's slot. */
function chevronSlot(canvasElement: HTMLElement, testId: string) {
  const last = within(canvasElement).getByTestId(testId).querySelector('thead th:last-child');
  return last ? getComputedStyle(last).paddingInlineEnd : '';
}

/**
 * With `rowLinks`, the table keeps the row chevron's slot after the last
 * column while it loads, so the columns do not move when the linked rows
 * arrive. Loaded (top) and loading (bottom) have the same header cells.
 */
export const LoadingKeepsRowLinkSlot: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <div data-testid="loaded">
        <DataTable<Variant>
          rows={variants.slice(0, 3)}
          columns={sizedVariantColumns}
          getRowId={(variant) => variant.id}
          rowActions={variantActions}
          rowLinks
        />
      </div>
      <div data-testid="loading">
        <DataTable<Variant>
          rows={undefined}
          columns={sizedVariantColumns}
          getRowId={(variant) => variant.id}
          isLoading
          skeletonRowCount={3}
          rowActions={variantActions}
          rowLinks
        />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    // The skeleton has no row link, and still keeps the slot.
    await expect(
      within(canvasElement).getByTestId('loading').querySelector('[data-slot=data-table-row-link]'),
    ).toBeNull();
    await expect(chevronSlot(canvasElement, 'loading')).toBe(chevronSlot(canvasElement, 'loaded'));
    await expect(headerRects(canvasElement, 'loading')).toEqual(
      headerRects(canvasElement, 'loaded'),
    );
    await expect(headerLabelLefts(canvasElement, 'loading')).toEqual(
      headerLabelLefts(canvasElement, 'loaded'),
    );
  },
};

/**
 * The whole row opens the item. Render a `DataTableRowLink` around the name:
 * a click on any point of the row opens it, and the row has one tab stop. A
 * chevron appears at the end of a hovered or focused row. The SKU chip copies,
 * the checkbox selects, the Product link opens the product and the `...` menu
 * opens; none of them opens the variant. The test runner also presses the
 * price text with a real mouse and expects the variant to open.
 */
export const RowLink: Story = {
  parameters: { pressRowText: { text: '$1,678.80', expectHash: '#/variants/2' } },
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({});
    return (
      <DataTable<Variant>
        rows={variants}
        columns={variantColumns}
        getRowId={(variant) => variant.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
        rowActions={(variant) => (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" className="size-8">
                  <MoreHorizontalIcon />
                  <span className="sr-only">Open menu for {variant.name}</span>
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">Delete variant</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    stubClipboard();
    const canvas = within(canvasElement);
    const link = canvas.getByRole('link', { name: 'Laptop 13 inch 8GB' });
    const row = link.closest('tr') as HTMLTableRowElement;
    const rowCanvas = within(row);
    clearHash();

    await step('one link per row, named by the item name', async () => {
      for (const tableRow of canvasElement.querySelectorAll('tbody tr')) {
        await expect(tableRow.querySelectorAll('[data-slot=data-table-row-link]')).toHaveLength(1);
      }
      await expect(row.querySelector('[data-slot=data-table-row-chevron]')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
    });

    await step('a click on plain cell text opens the item', async () => {
      const hit = hitAt(rowCanvas.getByText('$1,558.80'));
      await expect(hit).toBe(link);
      await userEvent.click(hit);
      await expect(location.hash).toBe('#/variants/1');
      clearHash();
    });

    await step('a click on a row-revealed status badge opens the item', async () => {
      // Row 2 holds no focus, so its badge rests transparent, which gives it
      // its own stacking context.
      const secondLink = canvas.getByRole('link', { name: 'Laptop 15 inch 8GB' });
      const secondRow = within(secondLink.closest('tr') as HTMLTableRowElement);
      await expect(hitAt(secondRow.getByText('Enabled'))).toBe(secondLink);
    });

    await step('the SKU chip copies and does not open the item', async () => {
      const hit = hitAt(rowCanvas.getByText('L2201308'));
      await expect(hit).toBe(rowCanvas.getByRole('button', { name: 'Copy SKU L2201308' }));
      await clickCopyChip(hit);
      await expect(location.hash).toBe('');
    });

    await step('the Product link opens the product', async () => {
      const product = rowCanvas.getByRole('link', { name: 'Laptop' });
      await expect(hitAt(product)).toBe(product);
      await userEvent.click(product);
      await expect(location.hash).toBe('#/products/laptop');
      clearHash();
    });

    await step('the checkbox selects and does not open the item', async () => {
      // The cell re-renders on selection, so query the checkbox each time.
      const checkbox = () => canvas.getByRole('checkbox', { name: 'Select row 1' });
      await expect(hitAt(checkbox()).closest('[data-slot=checkbox]')).toBe(checkbox());
      await userEvent.click(checkbox());
      await waitFor(() => expect(checkbox()).toHaveAttribute('aria-checked', 'true'));
      await expect(location.hash).toBe('');
      await userEvent.click(checkbox());
      await waitFor(() => expect(checkbox()).toHaveAttribute('aria-checked', 'false'));
    });

    await step('the actions menu opens and does not open the item', async () => {
      const trigger = canvas.getByRole('button', { name: 'Open menu for Laptop 13 inch 8GB' });
      await expect(hitAt(trigger).closest('button')).toBe(trigger);
      await userEvent.click(trigger);
      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
      await expect(location.hash).toBe('');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    });
  },
};

// Pinned first column with row links: the variants table in a narrow frame,
// so it scrolls sideways. The select checkbox and the name stay at the
// inline-start edge; the other columns scroll under them.
function PinnedVariants({ dir, selected }: { dir?: 'rtl'; selected?: string }) {
  const [selection, setSelection] = useState<RowSelectionState>(selected ? { [selected]: true } : {});
  return (
    <div dir={dir} className="max-w-md">
      <DataTable<Variant>
        pinFirstColumn
        rows={variants}
        columns={variantColumns}
        getRowId={(variant) => variant.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
        rowActions={(variant) => (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" className="size-8">
                  <MoreHorizontalIcon />
                  <span className="sr-only">Open menu for {variant.name}</span>
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">Delete variant</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />
    </div>
  );
}

function tableContainer(canvasElement: HTMLElement): HTMLElement {
  const container = canvasElement.querySelector<HTMLElement>('[data-slot=table-container]');
  if (!container) throw new Error('No table container');
  return container;
}

/** Scrolls the table sideways and waits for its scroll cue to follow. */
async function scrollTable(container: HTMLElement, left: number) {
  container.scrollLeft = left;
  container.dispatchEvent(new Event('scroll'));
  await waitFor(() => expect(container.hasAttribute('data-overflow-start')).toBe(left !== 0));
}

/** The inline-start offset of an element inside the table container, in px. */
function startOffset(element: Element, container: HTMLElement) {
  const rtl = getComputedStyle(container).direction === 'rtl';
  const box = element.getBoundingClientRect();
  const frame = container.getBoundingClientRect();
  return rtl ? frame.right - box.right : box.left - frame.left;
}

/** The select cell and the name cell of each row: the pinned cells. */
function pinnedCellsOf(canvasElement: HTMLElement) {
  return [
    ...canvasElement.querySelectorAll('tr > :first-child, tr > [data-pinned]'),
  ] as HTMLElement[];
}

async function expectPinnedAtStart(canvasElement: HTMLElement) {
  const container = tableContainer(canvasElement);
  const cells = pinnedCellsOf(canvasElement);
  // Header, four body rows: a select cell and a name cell each.
  await expect(cells).toHaveLength(10);
  for (const cell of cells) {
    await expect(getComputedStyle(cell).position).toBe('sticky');
    await expect(Math.abs(startOffset(cell, container))).toBeLessThanOrEqual(PIXEL_TOLERANCE);
  }
}

/**
 * `pinFirstColumn` with row links and selection: the select checkbox and the
 * name stay at the inline-start edge while the other columns scroll under
 * them. The name keeps the row's one link. The rest of the row opens the item
 * through a second anchor with the same href, hidden from assistive
 * technology and from the tab order, so a click, Cmd+click, middle-click and
 * the hover URL work from any cell.
 */
export const PinnedFirstColumn: Story = {
  render: () => <PinnedVariants />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step('the select cell and the name cell are pinned together', async () => {
      await expect(tableContainer(canvasElement)).toHaveAttribute('data-pin-first-column');
      await expectPinnedAtStart(canvasElement);
    });

    await step('a screen reader finds one link per row to its item', async () => {
      for (const variant of variants) {
        const link = canvas.getByText(variant.name, {
          selector: '[data-slot=data-table-row-link]',
        }) as HTMLAnchorElement;
        const row = within(link.closest('tr') as HTMLTableRowElement);
        const overlay = link
          .closest('tr')
          ?.querySelector('[data-slot=data-table-row-link-overlay]') as HTMLAnchorElement;
        await expect(overlay.href).toBe(link.href);
        await expect(overlay).toHaveAttribute('aria-hidden', 'true');
        await expect(overlay).toHaveAttribute('tabindex', '-1');
        // The DOM holds three links: the name, the overlay and the Product
        // link. The accessibility tree and the tab order hold two: the
        // overlay is in neither.
        await expect(row.getAllByRole('link', { hidden: true })).toHaveLength(3);
        const accessible = row.getAllByRole('link');
        await expect(accessible).toHaveLength(2);
        await expect(accessible).toContain(link);
        await expect(accessible).not.toContain(overlay);
        await expect(row.getAllByRole('link', { name: variant.name })[0]).toBe(link);
      }
    });
  },
};

/** The cell that draws the selected-row bar of a row: its first cell. */
const barCell = (row: HTMLElement) => row.firstElementChild as HTMLElement;

/** A pseudo-element of a row takes a column, so no row has one. */
async function expectNoRowPseudoElements(canvasElement: HTMLElement) {
  for (const row of canvasElement.querySelectorAll('tr')) {
    for (const part of ['::before', '::after']) {
      await expect(getComputedStyle(row, part).content).toBe('none');
    }
  }
}

/**
 * Scrolled: the pinned cells stay at the edge. A click on a cell that scrolled
 * under them opens the item; the checkbox still selects, and the selected-row
 * bar stays on the pinned edge. The test runner also presses the price text
 * with a real mouse and expects the variant to open.
 */
export const PinnedFirstColumnScrolled: Story = {
  parameters: { pressRowText: { text: '$1,678.80', expectHash: '#/variants/2' } },
  render: () => <PinnedVariants />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const container = tableContainer(canvasElement);
    const link = canvas.getByRole('link', { name: 'Laptop 13 inch 8GB' });
    const row = within(link.closest('tr') as HTMLTableRowElement);
    clearHash();
    await scrollTable(container, 160);

    await step('the pinned cells stay at the edge', async () => {
      await expectPinnedAtStart(canvasElement);
    });

    await step('a click on a cell that scrolled under them opens the item', async () => {
      const hit = hitAt(row.getByText('$1,558.80'));
      await expect(hit).toHaveAttribute('data-slot', 'data-table-row-link-overlay');
      await expect((hit as HTMLAnchorElement).href).toBe((link as HTMLAnchorElement).href);
      await userEvent.click(hit);
      await expect(location.hash).toBe('#/variants/1');
      clearHash();
    });

    await step('the name opens the item through its own link', async () => {
      await expect(hitAt(link)).toBe(link);
    });

    await step('the Product link and the actions menu keep their own action', async () => {
      const product = row.getByRole('link', { name: 'Laptop' });
      await expect(hitAt(product)).toBe(product);
      // The actions column is at the far end.
      await scrollTable(container, container.scrollWidth);
      const trigger = row.getByRole('button', { name: 'Open menu for Laptop 13 inch 8GB' });
      await expect(hitAt(trigger).closest('button')).toBe(trigger);
      await scrollTable(container, 160);
    });

    await step('the checkbox selects, and the selected-row bar stays on the edge', async () => {
      const checkbox = () => canvas.getByRole('checkbox', { name: 'Select row 2' });
      await expect(hitAt(checkbox()).closest('[data-slot=checkbox]')).toBe(checkbox());
      await userEvent.click(checkbox());
      await waitFor(() => expect(checkbox()).toHaveAttribute('aria-checked', 'true'));
      await expect(location.hash).toBe('');
      const selectedRow = checkbox().closest('tr') as HTMLTableRowElement;
      await expectNoRowPseudoElements(canvasElement);
      const cell = selectedRow.firstElementChild as HTMLElement;
      await waitFor(() => expect(getComputedStyle(cell, '::before').opacity).toBe('1'));
      await expect(Math.abs(startOffset(cell, container))).toBeLessThanOrEqual(PIXEL_TOLERANCE);
      await userEvent.click(checkbox());
      await waitFor(() => expect(checkbox()).toHaveAttribute('aria-checked', 'false'));
    });
  },
};

/** Scrolled with a selected row, for the picture. */
export const PinnedFirstColumnSelected: Story = {
  render: () => <PinnedVariants selected="2" />,
  play: async ({ canvasElement }) => {
    const container = tableContainer(canvasElement);
    await scrollTable(container, 160);
    await expectPinnedAtStart(canvasElement);
    const cell = canvasElement.querySelector('tr[data-state=selected] > :first-child') as HTMLElement;
    await waitFor(() => expect(getComputedStyle(cell, '::before').opacity).toBe('1'));
  },
};

/**
 * Right to left, the pinned cells stay on the right, and a click on a cell
 * that scrolled under them still opens the item.
 */
export const PinnedFirstColumnRightToLeft: Story = {
  render: () => <PinnedVariants dir="rtl" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const container = tableContainer(canvasElement);
    clearHash();
    await scrollTable(container, -160);
    await expectPinnedAtStart(canvasElement);
    const link = canvas.getByRole('link', { name: 'Laptop 15 inch 8GB' });
    const row = within(link.closest('tr') as HTMLTableRowElement);
    const hit = hitAt(row.getByText('$1,678.80'));
    await expect(hit).toHaveAttribute('data-slot', 'data-table-row-link-overlay');
    await userEvent.click(hit);
    await expect(location.hash).toBe('#/variants/2');
    clearHash();
  },
};

// A pinned row the consumer renders itself: the table's cell props, and a
// row link host at the end of every cell, so the whole row opens the item.
const renderPinnedRow: NonNullable<DataTableProps<Variant>['renderRow']> = (
  row,
  { ripple, cellProps, rowLinkHost, selectProps },
) => (
  <TableRow
    {...selectProps}
    data-custom-row=""
    data-state={row.getIsSelected() ? 'selected' : undefined}
    className={cn('group/row', ripple.className)}
    style={ripple.style}
  >
    {row.getVisibleCells().map((cell) => (
      <TableCell key={cell.id} {...cellProps(cell.column.id)}>
        {flexRender(cell.column.columnDef.cell, cell.getContext())}
        {rowLinkHost(cell.column.id)}
      </TableCell>
    ))}
  </TableRow>
);

/**
 * `pinFirstColumn` with a row from `renderRow`. Render
 * `ctx.rowLinkHost(cell.column.id)` after the content of every cell and the
 * row behaves like a built-in one: a click on a cell that scrolled under the
 * pinned column opens the item, and the row keeps one link in the
 * accessibility tree and one tab stop. A row that leaves the host out opens
 * the item only from the cells on the name's side of the pinned edge.
 */
export const PinnedFirstColumnCustomRows: Story = {
  parameters: { pressRowText: { text: '$1,678.80', expectHash: '#/variants/2' } },
  render: () => (
    <div className="max-w-md">
      <DataTable<Variant>
        pinFirstColumn
        rows={variants}
        columns={variantColumns}
        getRowId={(variant) => variant.id}
        rowSelection={{ defaultValue: {} }}
        renderRow={renderPinnedRow}
      />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const container = tableContainer(canvasElement);
    const user = userEvent.setup();
    clearHash();
    await scrollTable(container, 160);

    await step('the rows are the custom rows, pinned like the built-in ones', async () => {
      await expect(canvasElement.querySelectorAll('[data-custom-row]')).toHaveLength(variants.length);
      await expectPinnedAtStart(canvasElement);
    });

    await step('a click on a cell that scrolled under the pinned column opens the item', async () => {
      const link = canvas.getByRole('link', { name: 'Laptop 13 inch 8GB' }) as HTMLAnchorElement;
      const row = within(link.closest('tr') as HTMLTableRowElement);
      const hit = hitAt(row.getByText('$1,558.80'));
      await expect(hit).toHaveAttribute('data-slot', 'data-table-row-link-overlay');
      await expect((hit as HTMLAnchorElement).href).toBe(link.href);
      await user.click(hit);
      await expect(location.hash).toBe('#/variants/1');
      clearHash();
    });

    await step('the row has one link in the accessibility tree and one tab stop', async () => {
      for (const variant of variants) {
        const link = canvas.getByText(variant.name, {
          selector: '[data-slot=data-table-row-link]',
        }) as HTMLAnchorElement;
        const tr = link.closest('tr') as HTMLTableRowElement;
        const overlays = tr.querySelectorAll<HTMLAnchorElement>(
          '[data-slot=data-table-row-link-overlay]',
        );
        await expect(overlays).toHaveLength(1);
        const overlay = overlays[0] as HTMLAnchorElement;
        await expect(overlay.href).toBe(link.href);
        await expect(overlay).toHaveAttribute('aria-hidden', 'true');
        await expect(overlay).toHaveAttribute('tabindex', '-1');
        const row = within(tr);
        // The name, the overlay and the Product link are in the DOM; the
        // overlay is in neither the accessibility tree nor the tab order.
        await expect(row.getAllByRole('link', { hidden: true })).toHaveLength(3);
        const accessible = row.getAllByRole('link');
        await expect(accessible).toHaveLength(2);
        await expect(accessible).not.toContain(overlay);
        await expect(accessible[0]).toBe(link);
      }
    });

    await step('the name is the only tab stop of the row link', async () => {
      const link = canvas.getByRole('link', { name: 'Laptop 15 inch 8GB' });
      const checkbox = canvas.getByRole('checkbox', { name: 'Select row 2' });
      checkbox.focus();
      await user.tab();
      await expect(document.activeElement).toBe(link);
      await user.tab();
      await expect(document.activeElement).not.toHaveAttribute(
        'data-slot',
        'data-table-row-link-overlay',
      );
      (document.activeElement as HTMLElement).blur();
    });
  },
};

// Access tokens: every row opens its token. The token preview is an
// AnonymizedToken, which copies from any point of the chip, as IdChip does.
interface AccessToken {
  id: string;
  name: string;
  token: string;
  lastUsed: string;
}

const accessTokens: AccessToken[] = [
  { id: 'ci', name: 'CI deploys', token: 'vc_pat_7JjK9mN2pQ4rS6tU8vW0xY1zA3bC5dE7', lastUsed: 'Today' },
  { id: 'staging', name: 'Staging sync', token: 'vc_pat_2bH4kL6nP8rT0vX3zB5dF7hJ9mQ1sU4wY6', lastUsed: 'Yesterday' },
];

const accessTokenColumns: ColumnDef<AccessToken>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => (
      <DataTableRowLink href={`#/tokens/${row.original.id}`}>{row.original.name}</DataTableRowLink>
    ),
  },
  {
    accessorKey: 'token',
    header: 'Token',
    cell: ({ row }) => (
      <AnonymizedToken
        value={row.original.token}
        copyLabel={`Copy ${row.original.name} token`}
        copiedLabel="Token copied"
      />
    ),
  },
  { accessorKey: 'lastUsed', header: 'Last used' },
];

/**
 * An AnonymizedToken in a linked row copies from any point of the chip and
 * does not open the row. The test runner presses the token text with a real
 * mouse (`pressText`) and expects the copy and no navigation.
 */
export const RowLinkWithToken: Story = {
  parameters: { pressText: { text: 'vc_pat_7...5dE7', expectButton: 'Token copied' } },
  render: () => (
    <DataTable<AccessToken>
      rows={accessTokens}
      columns={accessTokenColumns}
      getRowId={(token) => token.id}
    />
  ),
  play: async ({ canvasElement }) => {
    stubClipboard();
    const canvas = within(canvasElement);
    const row = within(
      canvas.getByRole('link', { name: 'CI deploys' }).closest('tr') as HTMLTableRowElement,
    );
    clearHash();
    const hit = hitAt(row.getByText('vc_pat_7...5dE7'));
    await expect(hit).toBe(row.getByRole('button', { name: 'Copy CI deploys token' }));
    await clickCopyChip(hit);
    await expect(location.hash).toBe('');
  },
};

// Orders: the order code is both the row's name and the key people look an
// order up by. The visible code is an IdChip with `reveal="row"`; the
// DataTableRowLink holds the code as screen-reader text only, so the row keeps
// one link named by the code. A click on the chip copies; a click anywhere
// else opens the order.
interface OrderRow {
  code: string;
  customer: string;
  state: OrderState;
  total: number; // minor units (cents)
}

const orderRows: OrderRow[] = [
  { code: 'YVWJLP9HGJHH7EVK', customer: 'Trevor Donnelly', state: 'PaymentSettled', total: 37000 },
  { code: 'AX3KCVNM39QM6R1A', customer: 'Hilario Thompson', state: 'PaymentAuthorized', total: 3999 },
  { code: '314NGLFNXPVUXEBN', customer: 'Eliezer Kulas', state: 'Shipped', total: 34600 },
];

const orderRowColumns: ColumnDef<OrderRow>[] = [
  {
    accessorKey: 'code',
    header: 'Code',
    cell: ({ row }) => (
      <>
        <DataTableRowLink href={`#/orders/${row.original.code}`}>
          <span className="sr-only">{row.original.code}</span>
        </DataTableRowLink>
        <IdChip
          value={row.original.code}
          truncate="none"
          reveal="row"
          copyLabel="Copy order code"
        />
      </>
    ),
  },
  { accessorKey: 'customer', header: 'Customer' },
  {
    accessorKey: 'state',
    header: 'State',
    cell: ({ row }) => <OrderStatus state={row.original.state} />,
  },
  {
    accessorKey: 'total',
    header: 'Total',
    cell: ({ row }) => <Money value={row.original.total} currency="USD" locale="en-US" />,
  },
];

/**
 * A lookup key that names the row. The order code is the item's name and the
 * key people search by, so it shows as an IdChip with `reveal="row"`: plain
 * text at rest, a copy chip on row hover or focus. The DataTableRowLink holds
 * the code as `sr-only` text, so the row keeps one link named by the code and
 * its end chevron. A click on the chip copies and the row does not open; a
 * click anywhere else opens the order. The test runner presses the customer
 * name with a real mouse and expects the order to open.
 */
export const LookupKeyNamesTheRow: Story = {
  parameters: {
    pressRowText: { text: 'Hilario Thompson', expectHash: '#/orders/AX3KCVNM39QM6R1A' },
  },
  render: () => (
    <DataTable<OrderRow> rows={orderRows} columns={orderRowColumns} getRowId={(order) => order.code} />
  ),
  play: async ({ canvasElement, step }) => {
    stubClipboard();
    const canvas = within(canvasElement);
    const link = canvas.getByRole('link', { name: 'YVWJLP9HGJHH7EVK' });
    const row = within(link.closest('tr') as HTMLTableRowElement);
    clearHash();

    await step('the row has one link, named by the code', async () => {
      await expect(link.closest('tr')?.querySelectorAll('a')).toHaveLength(1);
    });

    await step('a click on the code copies and does not open the order', async () => {
      const hit = hitAt(row.getByText('YVWJLP9HGJHH7EVK', { selector: 'code, span:not(.sr-only)' }));
      await expect(hit).toBe(row.getByRole('button', { name: 'Copy order code YVWJLP9HGJHH7EVK' }));
      await clickCopyChip(hit);
      await expect(location.hash).toBe('');
    });

    await step('a click anywhere else opens the order', async () => {
      await expect(hitAt(row.getByText('Trevor Donnelly'))).toBe(link);
    });
  },
};

/**
 * The same orders while a row is selected. The code is screen-reader text in
 * the link, so the row has no visible name to click. The chevron at the end of
 * the row is the target instead: it shows on row hover, turns blue on its own
 * hover or focus, and its click area is the full row height at the row end. A
 * click anywhere else selects the row, and the code chip still copies. The
 * test runner presses the code chip, then the customer of row 3, then the end
 * of row 2 with a real mouse: the first copies, the second selects row 3, the
 * third opens order 2.
 */
export const LookupKeyWhileSelecting: Story = {
  parameters: {
    pressText: { text: '314NGLFNXPVUXEBN', expectButton: 'Copied' },
    pressSelectsRow: { text: 'Eliezer Kulas', expectChecked: 'Select row 3' },
    pressRowEnd: { row: 'Hilario Thompson', expectHash: '#/orders/AX3KCVNM39QM6R1A' },
  },
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({ YVWJLP9HGJHH7EVK: true });
    return (
      <DataTable<OrderRow>
        rows={orderRows}
        columns={orderRowColumns}
        getRowId={(order) => order.code}
        rowSelection={{ value: selection, onValueChange: setSelection }}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    stubClipboard();
    const canvas = within(canvasElement);
    const user = userEvent.setup();
    const link = canvas.getByRole('link', { name: 'AX3KCVNM39QM6R1A' });
    const tr = link.closest('tr') as HTMLTableRowElement;
    const checkbox = canvas.getByRole('checkbox', { name: 'Select row 2' });
    clearHash();

    await step('the link has no visible name, and its target is the row end', async () => {
      await expect(link).toHaveAttribute('data-nameless');
      const target = getComputedStyle(link, '::after');
      await expect(target.display).toBe('block');
      const width = Number.parseFloat(target.width);
      await expect(width).toBeGreaterThanOrEqual(24);
      // The full row height, inside the row's 1px bottom border.
      await expectPx(Number.parseFloat(target.height), tr.getBoundingClientRect().height - 1);
      const row = tr.getBoundingClientRect();
      const end = document.elementFromPoint(row.right - 12, row.top + row.height / 2);
      await expect(end).toBe(link);
      await expect(getComputedStyle(link).cursor).toBe('pointer');
    });

    await step('the row-end chevron shows instead of hiding', async () => {
      const chevron = tr.querySelector('[data-slot=data-table-row-chevron]') as SVGElement;
      await expect(getComputedStyle(chevron).display).toBe('block');
    });

    await step('a click on the customer selects the row and opens nothing', async () => {
      await user.click(hitAt(within(tr).getByText('Hilario Thompson')));
      await waitFor(() => expect(checkbox).toHaveAttribute('aria-checked', 'true'));
      await expect(location.hash).toBe('');
      await user.click(checkbox);
      await waitFor(() => expect(checkbox).toHaveAttribute('aria-checked', 'false'));
    });

    await step('the link is a tab stop after the checkbox, and Enter opens the order', async () => {
      checkbox.focus();
      await user.tab();
      await expect(document.activeElement).toBe(link);
      await user.keyboard('{Enter}');
      await expect(location.hash).toBe('#/orders/AX3KCVNM39QM6R1A');
      clearHash();
      link.blur();
    });
  },
};

/**
 * Keyboard selection: Space toggles the focused checkbox and focus stays on
 * it, so a keyboard user selects several rows with Space and Tab. The
 * selection and the row actions are passed inline, as most consumers do; the
 * cells must not remount when the selection changes.
 */
export const KeyboardSelection: Story = {
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({});
    return (
      <DataTable<Variant>
        rows={variants}
        columns={variantColumns}
        getRowId={(variant) => variant.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
        rowActions={(variant) => (
          <Button variant="ghost" size="icon" className="size-8">
            <MoreHorizontalIcon />
            <span className="sr-only">Open menu for {variant.name}</span>
          </Button>
        )}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    // Query live each time: a remounted checkbox is a new DOM node.
    const checkbox = (name: string) => canvas.getByRole('checkbox', { name });
    // Press Space on a checkbox, wait for the new state, and expect the same
    // node to be in the document and focused.
    const toggleWithSpace = async (name: string, checked: 'true' | 'false') => {
      const before = checkbox(name);
      before.focus();
      await userEvent.keyboard(' ');
      await waitFor(() => expect(checkbox(name)).toHaveAttribute('aria-checked', checked));
      await expect(document.activeElement).toBe(checkbox(name));
      await expect(checkbox(name)).toBe(before);
    };
    // Cells that must survive a selection change as the same DOM nodes.
    const survivors = [
      canvas.getByRole('link', { name: 'Laptop 13 inch 8GB' }),
      canvas.getByRole('button', { name: 'Copy SKU L2201308' }),
      canvas.getAllByText('Enabled')[0] as HTMLElement,
      canvas.getByRole('button', { name: 'Open menu for Laptop 13 inch 8GB' }),
    ];

    await step('Space toggles a row checkbox and keeps focus on it', async () => {
      await toggleWithSpace('Select row 1', 'true');
    });

    await step('Tab moves on from the toggled checkbox to the next stop in its row', async () => {
      await userEvent.tab();
      await expect(document.activeElement).toBe(survivors[0]);
    });

    await step('a second row is added with Space', async () => {
      await toggleWithSpace('Select row 2', 'true');
      await expect(checkbox('Select row 1')).toHaveAttribute('aria-checked', 'true');
    });

    await step('Space on select all keeps focus on it', async () => {
      await toggleWithSpace('Select all rows', 'true');
      await toggleWithSpace('Select all rows', 'false');
    });

    await step('other cells do not remount on a selection change', async () => {
      for (const node of survivors) await expect(node.isConnected).toBe(true);
    });

    // Leave the toggled checkbox focused and checked for the screenshot.
    await toggleWithSpace('Select row 1', 'true');
  },
};

// Selection motion. This table has no toolbar, so the bulk bar opens a band of
// its own: the band eases its height open on the first selection and closed
// on the last, and the rows glide instead of jumping. Each selected row draws
// a brand-colour bar on its leading edge. The bar grows from where it touches
// a selected row: down from a selected row above, up from one below, from both
// ends when it closes a gap, and out from its middle when it touches none.
// Alone it also fades in and widens against the edge; next to a selection it
// only extends, so the line has no seam.
// Deselecting plays the same motion backwards. The play function selects rows
// 2 and 4, so rows 1, 3, 5 and 7 show each case's starting clip.
export const SelectionMotion: Story = {
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({});
    return (
      <DataTable<Order>
        rows={orders}
        columns={columns}
        getRowId={(order) => order.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
        bulkActions={({ selectedCount, clearSelection }) => (
          <>
            <span className="text-sm font-medium">{selectedCount} selected</span>
            <Button variant="outline" size="sm" onClick={clearSelection}>
              Clear
            </Button>
          </>
        )}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const rows = () => [...canvasElement.querySelectorAll<HTMLElement>('tbody tr')];
    const clips = (row: HTMLElement) => [
      getComputedStyle(barCell(row), '::before').clipPath,
      getComputedStyle(barCell(row), '::after').clipPath,
    ];
    const FULL = ['inset(0px 0px calc(50% - 0.5px))', 'inset(calc(50% - 0.5px) 0px 0px)'];

    await step('selecting rows 2 and 4 shows the bulk bar', async () => {
      await userEvent.click(canvas.getByRole('checkbox', { name: 'Select row 2' }));
      await userEvent.click(canvas.getByRole('checkbox', { name: 'Select row 4' }));
      // It fades in once the column labels it covers have faded out.
      await waitFor(() => expect(canvas.getByText('2 selected')).toBeVisible());
    });

    await step('a selected row shows the whole bar in the brand colour', async () => {
      const row = rows()[1] as HTMLElement;
      await waitFor(() => expect(clips(row)).toEqual(FULL));
      // Resolve the token through a probe, so both sides use the computed form.
      const probe = document.createElement('span');
      probe.style.backgroundColor = 'var(--brand-indicator)';
      row.append(probe);
      const brand = getComputedStyle(probe).backgroundColor;
      probe.remove();
      await expect(getComputedStyle(barCell(row), '::before').backgroundColor).toBe(brand);
      await expect(getComputedStyle(barCell(row), '::after').backgroundColor).toBe(brand);
    });

    await step('each unselected row starts its bar where it touches a selection', async () => {
      const [below, , gap, , above, , alone] = rows() as HTMLElement[];
      await waitFor(() => {
        // A selected row below: both halves start at the bottom.
        expect(clips(below as HTMLElement)).toEqual(['inset(100% 0px 0px)', 'inset(100% 0px 0px)']);
        // Selected rows on both sides: the halves start at their own ends.
        expect(clips(gap as HTMLElement)).toEqual(['inset(0px 0px 100%)', 'inset(100% 0px 0px)']);
        // A selected row above: both halves start at the top.
        expect(clips(above as HTMLElement)).toEqual(['inset(0px 0px 100%)', 'inset(0px 0px 100%)']);
        // No selected neighbour: both halves start in the middle.
        expect(clips(alone as HTMLElement)).toEqual(['inset(50% 0px)', 'inset(50% 0px)']);
      });
    });

    await step('a bar that grows alone fades and widens in; one that extends a selection does not', async () => {
      const [below, selected, gap, , above, , alone] = rows() as HTMLElement[];
      const look = (row: HTMLElement) =>
        ['::before', '::after'].map((part) => {
          const style = getComputedStyle(barCell(row), part);
          return `${style.opacity} ${style.scale}`;
        });
      await waitFor(() => {
        // At rest a selected bar has no opacity or scale of its own.
        expect(look(selected as HTMLElement)).toEqual(['1 none', '1 none']);
        // Next to a selection the bar starts opaque and full width: no seam.
        for (const row of [below, gap, above]) expect(look(row as HTMLElement)).toEqual(['1 none', '1 none']);
        // Alone it starts transparent and half as wide.
        expect(look(alone as HTMLElement)).toEqual(['0 0.5 1', '0 0.5 1']);
      });
    });

    // When a row clears, read when each half of its bar starts to lose height,
    // how long its fade runs, and whether it stays opaque. Read from the
    // computed transition, not the running one: a slow machine can finish a
    // 100ms transition before the first check.
    const clearing = (row: HTMLElement) =>
      ['::before', '::after'].map((part) => {
        const style = getComputedStyle(barCell(row), part);
        const properties = style.transitionProperty.split(', ');
        const ms = (list: string, property: string) => {
          const value = list.split(', ')[properties.indexOf(property)] ?? '0s';
          return value.endsWith('ms') ? Number.parseFloat(value) : Number.parseFloat(value) * 1000;
        };
        const clip = `clip after ${ms(style.transitionDelay, 'clip-path')}ms for ${ms(style.transitionDuration, 'clip-path')}ms`;
        return `${clip}, ${style.opacity === '1' ? 'opaque' : `fade ${ms(style.transitionDuration, 'opacity')}ms`}`;
      });

    await step('a bar that clears alone fades and narrows out before it loses height', async () => {
      // Row 4 has no selected neighbour; row 2 is then the last selected row.
      for (const n of [4, 2]) {
        const row = rows()[n - 1] as HTMLElement;
        await userEvent.click(canvas.getByRole('checkbox', { name: `Select row ${n}` }));
        await waitFor(() =>
          expect(clearing(row)).toEqual([
            'clip after 100ms for 0ms, fade 100ms',
            'clip after 100ms for 0ms, fade 100ms',
          ])
        );
      }
    });

    await step('a bar that clears next to a selection shrinks toward it at once', async () => {
      await userEvent.click(canvas.getByRole('checkbox', { name: 'Select row 2' }));
      await userEvent.click(canvas.getByRole('checkbox', { name: 'Select row 3' }));
      await waitFor(() => expect(clips(rows()[2] as HTMLElement)).toEqual(FULL));
      await userEvent.click(canvas.getByRole('checkbox', { name: 'Select row 3' }));
      await waitFor(() =>
        expect(clearing(rows()[2] as HTMLElement)).toEqual([
          'clip after 0ms for 150ms, opaque',
          'clip after 0ms for 150ms, opaque',
        ])
      );
    });
  },
};

// Select all and clear all from the header checkbox ripple down the page, row
// by row: the bar grows down from the header as one line, and each row's fill
// and checkbox follow it. Clear all retracts it in the same order, quicker. A
// page of 50 rows ripples as fast as one of 10. Reduced motion: no ripple. The
// header checkbox's tooltip says what a press does: select all on this page,
// or clear the selection on this page. One page of 10 or 50 rows, so both
// sizes can be compared. With a header, the bulk bar replaces the header
// controls, as on a list page, and the rows stay put.
// A row the consumer renders itself, as a draggable row does: it sets its own
// inline `transform` and `opacity`, takes the ripple from `ctx.ripple` and each
// cell's classes from `ctx.cellProps`. The ripple timing is custom properties
// only, so spreading it first loses nothing.
const renderCustomRippleRow: NonNullable<DataTableProps<Order>['renderRow']> = (
  row,
  { ripple, cellProps },
) => (
  <TableRow
    data-custom-row=""
    data-state={row.getIsSelected() ? 'selected' : undefined}
    className={cn('group/row', ripple.className)}
    style={{ ...ripple.style, transform: 'translate3d(0, 0, 0)', opacity: 1 }}
  >
    {row.getVisibleCells().map((cell) => (
      // The table hands over each cell's classes: the zero-width select cell,
      // the leading cell's checkbox gutter, the content inset. None is copied.
      <TableCell key={cell.id} {...cellProps(cell.column.id)}>
        {flexRender(cell.column.columnDef.cell, cell.getContext())}
      </TableCell>
    ))}
  </TableRow>
);

function RippleTable({
  count,
  custom = false,
  pinFirstColumn,
}: {
  count: number;
  custom?: boolean;
  pinFirstColumn?: boolean;
}) {
  const [selection, setSelection] = useState<RowSelectionState>({});
  const rows = useMemo(() => pagedOrders.concat(pagedOrders).slice(0, count), [count]);
  return (
    <DataTable<Order>
      pinFirstColumn={pinFirstColumn}
      rows={rows}
      renderRow={custom ? renderCustomRippleRow : undefined}
      columns={columns}
      getRowId={(order, index) => `${order.id}-${index}`}
      header={
        <PageHeader>
          <PageHeaderContent>
            <PageHeaderTitle>Orders</PageHeaderTitle>
          </PageHeaderContent>
        </PageHeader>
      }
      rowSelection={{ value: selection, onValueChange: setSelection }}
      bulkActions={({ selectedCount, clearSelection }) => (
        <>
          <span className="text-sm font-medium">{selectedCount} selected</span>
          <Button variant="outline" size="sm" onClick={clearSelection}>
            Clear
          </Button>
        </>
      )}
    />
  );
}

// Where each row starts in the ripple: the delay of its bar's fade, in ms.
// (The clip of a bar that clears alone waits for the fade at rest too.)
const rippleStarts = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll<HTMLElement>('tbody tr')].map((row) => {
    const style = getComputedStyle(barCell(row), '::before');
    const fade = style.transitionProperty.split(', ').indexOf('opacity');
    const delay = style.transitionDelay.split(', ')[fade] ?? '0s';
    return delay.endsWith('ms') ? Number.parseFloat(delay) : Number.parseFloat(delay) * 1000;
  });

// Select all starts at the top row and travels down, and its last row starts
// within `normal` (200ms) however many rows the page has. Clear all takes the
// same order within `fast` (100ms).
const playSelectAllRipple: Story['play'] = async ({ canvasElement, step, parameters }) => {
  const canvas = within(canvasElement);
  const expectedCustomRows = parameters.customRows as number | undefined;
  const table = canvasElement.querySelector('table[data-slot=table]') as HTMLElement;
  const columnWidths = () =>
    [...canvasElement.querySelectorAll('thead th')].map((cell) => cell.getBoundingClientRect().width);
  await document.fonts.ready;
  const widthsAtRest = columnWidths();
  const expectSameColumns = async () => {
    await expectNoRowPseudoElements(canvasElement);
    await expect(columnWidths()).toEqual(widthsAtRest);
  };
  const expectRipple = (starts: number[], ceiling: number) => {
    expect(starts[0]).toBe(0);
    expect(starts[1]).toBeGreaterThan(0);
    for (let index = 1; index < starts.length; index++) {
      expect(starts[index]).toBeGreaterThanOrEqual(starts[index - 1] as number);
    }
    expect(Math.max(...starts)).toBeLessThanOrEqual(ceiling);
  };

  if (expectedCustomRows != null) {
    await step('the rows are the consumer\'s own, each with its own inline transform', async () => {
      const customRows = canvasElement.querySelectorAll<HTMLElement>('tbody tr[data-custom-row]');
      await expect(customRows).toHaveLength(expectedCustomRows);
      for (const row of customRows) {
        await expect(row.style.transform).toBe('translate3d(0px, 0px, 0px)');
        await expect(row.style.getPropertyValue('--ripple-at')).not.toBe('');
      }
    });
  }

  await step('select all ripples down from the header checkbox', async () => {
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select all rows' }));
    await expect(table).toHaveAttribute('data-select-ripple', 'select');
    expectRipple(rippleStarts(canvasElement), 200);
    await expectSameColumns();
    // After the ripple each row shows its whole bar.
    await waitFor(() => expect(table).not.toHaveAttribute('data-select-ripple'));
    for (const row of canvasElement.querySelectorAll<HTMLElement>('tbody tr')) {
      await expect(getComputedStyle(barCell(row), '::before').clipPath).toBe('inset(0px 0px calc(50% - 0.5px))');
      await expect(getComputedStyle(barCell(row), '::after').clipPath).toBe('inset(calc(50% - 0.5px) 0px 0px)');
      await expect(getComputedStyle(barCell(row), '::before').opacity).toBe('1');
    }
    await expectSameColumns();
  });

  await step('clear all ripples down in half the time', async () => {
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select all rows' }));
    await expect(table).toHaveAttribute('data-select-ripple', 'clear');
    expectRipple(rippleStarts(canvasElement), 100);
    await expectSameColumns();
  });

  await step('the ripple ends, and a row click is not delayed', async () => {
    await waitFor(() => expect(table).not.toHaveAttribute('data-select-ripple'));
    await expect(Math.max(...rippleStarts(canvasElement))).toBe(0);
    await expectSameColumns();
  });

  if (expectedCustomRows != null) {
    await step('the custom rows kept their own transform through the ripple', async () => {
      for (const row of canvasElement.querySelectorAll<HTMLElement>('tbody tr[data-custom-row]')) {
        await expect(row.style.transform).toBe('translate3d(0px, 0px, 0px)');
      }
    });
  }
};

export const SelectAllRipple10: Story = {
  name: 'Select all ripple · 10 rows',
  render: () => <RippleTable count={10} />,
  play: playSelectAllRipple,
};

export const SelectAllRipplePinned: Story = {
  name: 'Select all ripple · pinned first column',
  render: () => <RippleTable count={10} pinFirstColumn />,
  play: playSelectAllRipple,
};

export const SelectAllRipple50: Story = {
  name: 'Select all ripple · 50 rows',
  render: () => <RippleTable count={50} />,
  play: playSelectAllRipple,
};

// A press on the select-all checkbox prepares its click in the frames before
// the release: the ripple's start and the row cursor. The rows do not change
// until the click. A release without a click puts both back. A pointer click
// takes the full ripple. Space changes all rows together.
export const SelectAllPressPrepares: Story = {
  name: 'Select all ripple · press prepares the click',
  render: () => <RippleTable count={10} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const table = canvasElement.querySelector('table[data-slot=table]') as HTMLElement;
    const box = () => canvas.getByRole('checkbox', { name: 'Select all rows' });
    const selectedRows = () => canvasElement.querySelectorAll('tbody tr[data-state=selected]').length;

    await step('a press prepares the ripple and the cursor, and selects nothing', async () => {
      fireEvent.pointerDown(box());
      await waitFor(() => expect(table).toHaveAttribute('data-select-ripple', 'select'));
      await expect(table).toHaveAttribute('data-selecting-cursor');
      await expect(selectedRows()).toBe(0);
    });

    await step('a release without a click puts both back', async () => {
      fireEvent.pointerUp(window);
      await waitFor(() => expect(table).not.toHaveAttribute('data-select-ripple'));
      await expect(table).not.toHaveAttribute('data-selecting-cursor');
    });

    await step('a press and its click select all, with the same ripple', async () => {
      fireEvent.pointerDown(box());
      await waitFor(() => expect(table).toHaveAttribute('data-selecting-cursor'));
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
      fireEvent.pointerUp(box());
      box().click();
      await waitFor(() => expect(selectedRows()).toBe(10));
      await expect(table).toHaveAttribute('data-select-ripple', 'select');
      await expect(table).toHaveAttribute('data-selecting-cursor');
      // The last of 10 rows starts after 100ms.
      const starts = rippleStarts(canvasElement);
      await expect(starts[0]).toBe(0);
      await expect(Math.max(...starts)).toBeGreaterThan(100);
      await expect(Math.max(...starts)).toBeLessThanOrEqual(200);
    });

    await step('a press and its click clear all, and the cursor follows', async () => {
      fireEvent.pointerDown(box());
      await waitFor(() => expect(table).not.toHaveAttribute('data-selecting-cursor'));
      fireEvent.pointerUp(box());
      box().click();
      await waitFor(() => expect(selectedRows()).toBe(0));
      await expect(table).not.toHaveAttribute('data-selecting-cursor');
    });

    await step('Space selects all rows together', async () => {
      box().focus();
      await userEvent.keyboard(' ');
      await waitFor(() => expect(selectedRows()).toBe(10));
      await expect(table).not.toHaveAttribute('data-select-ripple');
      await expect(Math.max(...rippleStarts(canvasElement))).toBe(0);
      await userEvent.keyboard(' ');
      await waitFor(() => expect(selectedRows()).toBe(0));
    });
  },
};

// Rows the consumer renders through `renderRow` take the same ripple from
// `ctx.ripple`: the same order from the top, within the same 200ms and 100ms.
// Each row sets its own inline `transform` and `opacity`, as a draggable row
// does, and keeps them. A row that ignores `ctx.ripple` changes at once.
export const SelectAllRippleCustomRows10: Story = {
  name: 'Select all ripple · custom rows · 10 rows',
  parameters: { customRows: 10 },
  render: () => <RippleTable count={10} custom />,
  play: playSelectAllRipple,
};

export const SelectAllRippleCustomRows50: Story = {
  name: 'Select all ripple · custom rows · 50 rows',
  parameters: { customRows: 50 },
  render: () => <RippleTable count={50} custom />,
  play: playSelectAllRipple,
};

// Body row heights for RowBarHeights: odd, even and fractional, as real rows
// have (a thumbnail, a wrapped line, a zoomed page). Each is above 32px, so
// with the cell padding the row grows past the 48px minimum.
const BAR_ROW_CONTENT_HEIGHTS = [33, 34, 33.5, 38, 33, 34, 33];

// Resolves a computed clip-path inset edge (`50%`, `0px`, `calc(50% - 0.5px)`)
// to pixels along a row of the given height.
function insetEdgePx(edge: string, height: number) {
  const calc = edge.match(/^calc\(([\d.]+)% ([+-]) ([\d.]+)px\)$/);
  if (calc) {
    const [, percent, sign, px] = calc;
    return (height * Number(percent)) / 100 + (sign === '-' ? -1 : 1) * Number(px);
  }
  if (edge.endsWith('%')) return (height * Number.parseFloat(edge)) / 100;
  return Number.parseFloat(edge);
}

/**
 * The bar on a selected row is one unbroken line for every row height: odd,
 * even and fractional, one row selected alone and several selected next to
 * each other. The bar is drawn as two halves; where they meet they overlap
 * by a pixel, so a row of an odd height has no lighter 1px notch in the
 * middle. The test measures the overlap in pixels.
 */
export const RowBarHeights: Story = {
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({
      '1': true,
      '2': true,
      '3': true,
      '5': true,
    });
    const rows = orders.slice(0, BAR_ROW_CONTENT_HEIGHTS.length);
    return (
      <DataTable<Order>
        rows={rows}
        columns={[
          { accessorKey: 'code', header: 'Order' },
          {
            accessorKey: 'customer',
            header: 'Customer',
            cell: ({ row }) => (
              <div
                className="flex items-center"
                style={{ height: BAR_ROW_CONTENT_HEIGHTS[row.index] }}
              >
                {row.original.customer}
              </div>
            ),
          },
        ]}
        getRowId={(order) => order.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    const rows = [...canvasElement.querySelectorAll<HTMLElement>('tbody tr')];

    await step('the rows have odd, even and fractional heights', async () => {
      const heights = rows.map((row) => row.getBoundingClientRect().height);
      await expect(heights.some((h) => Number.isInteger(h) && h % 2 === 1)).toBe(true);
      await expect(heights.some((h) => Number.isInteger(h) && h % 2 === 0)).toBe(true);
      await expect(heights.some((h) => !Number.isInteger(h))).toBe(true);
    });

    await step('on every selected row the two halves overlap by at least 1px', async () => {
      for (const row of rows.filter((r) => r.dataset.state === 'selected')) {
        const height = row.getBoundingClientRect().height;
        const top = getComputedStyle(barCell(row), '::before').clipPath.match(/^inset\((.+)\)$/)?.[1];
        const bottom = getComputedStyle(barCell(row), '::after').clipPath.match(/^inset\((.+)\)$/)?.[1];
        // Computed form of `inset(a b c d)` drops repeated values: read the
        // top edge of the bottom half and the bottom edge of the top half.
        const edges = (inset: string) => {
          const parts = inset.split(/ (?![^(]*\))/);
          const [t = '0px', r = t, b = t] = parts;
          return { top: t, bottom: b, right: r };
        };
        const topHalfEnd = height - insetEdgePx(edges(top ?? '').bottom, height);
        const bottomHalfStart = insetEdgePx(edges(bottom ?? '').top, height);
        await expect(topHalfEnd - bottomHalfStart).toBeGreaterThanOrEqual(1);
      }
    });
  },
};

/**
 * While rows are selected, a click on a row selects it or deselects it and
 * does not open the item, so many rows can be selected fast. Shift+click
 * selects the range from the last clicked row. The name still opens the item:
 * with a click (see NameOpensWhileSelecting), the keyboard (Enter), and
 * Cmd/Ctrl+click or a middle click (new tab). Row controls keep their own action, and the row hides its
 * chevron while rows are selected. With nothing selected, the row opens the
 * item as before (the test runner checks that with a real mouse press).
 */
export const ClickSelectsWhileSelecting: Story = {
  parameters: { pressRowText: { text: '$1,678.80', expectHash: '#/variants/2' } },
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({});
    return (
      <DataTable<Variant>
        rows={variants}
        columns={variantColumns}
        getRowId={(variant) => variant.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
        rowActions={(variant) => (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" className="size-8">
                  <MoreHorizontalIcon />
                  <span className="sr-only">Open menu for {variant.name}</span>
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    stubClipboard();
    const canvas = within(canvasElement);
    // One session, so a held Shift or Control applies to the next click.
    const user = userEvent.setup();
    const checkbox = (n: number) => canvas.getByRole('checkbox', { name: `Select row ${n}` });
    const checked = (n: number) => checkbox(n).getAttribute('aria-checked') === 'true';
    const rowOf = (n: number) => checkbox(n).closest('tr') as HTMLTableRowElement;
    // A plain cell of row n, hit-tested: the stretched link sits over it.
    const cellHit = (n: number) => {
      const cell = rowOf(n).querySelector('[data-column-id=price]') as Element;
      return hitAt(cell);
    };
    clearHash();

    await step('with nothing selected, a click on a row opens it', async () => {
      await userEvent.click(cellHit(1));
      await expect(location.hash).toBe('#/variants/1');
      clearHash();
    });

    await step('while a row is selected, a click on another row selects it', async () => {
      await userEvent.click(checkbox(1));
      await waitFor(() => expect(checked(1)).toBe(true));
      await userEvent.click(cellHit(2));
      await waitFor(() => expect(checked(2)).toBe(true));
      await expect(location.hash).toBe('');
    });

    await step('a second click on the row deselects it', async () => {
      await userEvent.click(cellHit(2));
      await waitFor(() => expect(checked(2)).toBe(false));
      await expect(location.hash).toBe('');
    });

    await step('Shift+click selects the range from the last clicked row', async () => {
      await userEvent.click(cellHit(2));
      await waitFor(() => expect(checked(2)).toBe(true));
      await user.keyboard('{Shift>}');
      await user.click(cellHit(4));
      await user.keyboard('{/Shift}');
      await waitFor(() => expect([checked(2), checked(3), checked(4)]).toEqual([true, true, true]));
      await expect(location.hash).toBe('');
    });

    await step('the row hides its chevron while rows are selected', async () => {
      const chevron = rowOf(1).querySelector('[data-slot=data-table-row-chevron]') as Element;
      await expect(getComputedStyle(chevron).display).toBe('none');
    });

    await step('Cmd or Ctrl+click on the name still opens the link', async () => {
      const link = rowOf(3).querySelector('[data-slot=data-table-row-link]') as HTMLElement;
      let prevented: boolean | undefined;
      // Read the outcome after React has handled the click, then stop the new tab.
      const record = (event: MouseEvent) => {
        prevented = event.defaultPrevented;
        event.preventDefault();
      };
      window.addEventListener('click', record, { once: true });
      await user.keyboard('{Control>}');
      await user.click(link);
      await user.keyboard('{/Control}');
      await expect(prevented).toBe(false);
      await expect(checked(3)).toBe(true);
    });

    await step('Enter on the name still opens the item', async () => {
      const link = rowOf(3).querySelector('[data-slot=data-table-row-link]') as HTMLElement;
      link.focus();
      await userEvent.keyboard('{Enter}');
      await expect(location.hash).toBe('#/variants/3');
      await expect(checked(3)).toBe(true);
      clearHash();
    });

    await step('row controls keep their own action', async () => {
      const trigger = within(rowOf(1)).getByRole('button', { name: /^Open menu for/ });
      await userEvent.click(trigger);
      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
      await userEvent.click(await within(document.body).findByRole('menuitem', { name: 'Duplicate' }));
      await expect(checked(1)).toBe(true);
      await expect(location.hash).toBe('');
    });

    // Clear the selection, so the runner's real mouse press checks that a row
    // opens again once nothing is selected.
    await step('with the selection cleared, a click opens the row again', async () => {
      // Every row is selected by now, so one click on "Select all" clears them.
      const all = canvas.getByRole('checkbox', { name: 'Select all rows' });
      await expect(all).toHaveAttribute('aria-checked', 'true');
      await userEvent.click(all);
      await waitFor(() => expect(all).toHaveAttribute('aria-checked', 'false'));
      const chevron = rowOf(1).querySelector('[data-slot=data-table-row-chevron]') as Element;
      await expect(getComputedStyle(chevron).display).not.toBe('none');
    });
  },
};

/**
 * While rows are selected, the item's name still opens the item: a click on
 * the name opens it, a click anywhere else on the row selects the row.
 * Hovering the row shows a small chevron after the name; hovering or focusing
 * the name colours it and the chevron blue (`brand-text`) and moves the
 * chevron 2px. The chevron takes no space, so the name and the column do not
 * move. With nothing selected the whole row opens the item, as before. The
 * cell that opens the item is the one with `DataTableRowLink` around the name.
 * The test runner presses the name of row 2 and then its price with a real
 * mouse: the first opens the item, the second selects the row.
 */
export const NameOpensWhileSelecting: Story = {
  parameters: {
    pressRowText: { text: 'Laptop 15 inch 8GB', expectHash: '#/variants/2' },
    pressSelectsRow: { text: '$1,678.80', expectChecked: 'Select row 2' },
  },
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({});
    return (
      <DataTable<Variant>
        rows={variants}
        columns={variantColumns}
        getRowId={(variant) => variant.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const user = userEvent.setup();
    const checkbox = (n: number) => canvas.getByRole('checkbox', { name: `Select row ${n}` });
    const checked = (n: number) => checkbox(n).getAttribute('aria-checked') === 'true';
    const rowOf = (n: number) => checkbox(n).closest('tr') as HTMLTableRowElement;
    const nameOf = (n: number) =>
      rowOf(n).querySelector('[data-slot=data-table-row-link]') as HTMLElement;
    const markOf = (n: number) =>
      rowOf(n).querySelector('[data-slot=data-table-row-link-mark] svg') as SVGElement;
    const priceHit = (n: number) =>
      hitAt(rowOf(n).querySelector('[data-column-id=price]') as Element);
    const size = (element: Element) => {
      const box = element.getBoundingClientRect();
      return `${box.width}x${box.height}`;
    };
    clearHash();
    const nameSize = size(nameOf(3));
    const cellSize = size(nameOf(3).closest('td') as Element);

    await step('with nothing selected, the name link covers the row and no chevron shows', async () => {
      await expect(getComputedStyle(nameOf(3), '::after').display).not.toBe('none');
      await expect(getComputedStyle(markOf(3)).opacity).toBe('0');
    });

    await step('while a row is selected, only the name is the link', async () => {
      await user.click(checkbox(1));
      await waitFor(() => expect(checked(1)).toBe(true));
      await expect(getComputedStyle(nameOf(3), '::after').display).toBe('none');
      await expect(nameOf(3)).toHaveAttribute('href', '#/variants/3');
    });

    await step('the chevron takes no space: the name and its cell keep their size', async () => {
      await expect(size(nameOf(3))).toBe(nameSize);
      await expect(size(nameOf(3).closest('td') as Element)).toBe(cellSize);
    });

    await step('a click on the name opens the item and keeps the selection', async () => {
      await user.click(nameOf(3));
      await expect(location.hash).toBe('#/variants/3');
      await expect([checked(1), checked(3)]).toEqual([true, false]);
      clearHash();
    });

    await step('a click anywhere else on the row selects it', async () => {
      await user.click(priceHit(3));
      await waitFor(() => expect(checked(3)).toBe(true));
      await expect(location.hash).toBe('');
    });

    await step('Shift+click on a name extends the selection', async () => {
      await user.keyboard('{Shift>}');
      await user.click(nameOf(4));
      await user.keyboard('{/Shift}');
      await waitFor(() => expect(checked(4)).toBe(true));
      await expect(location.hash).toBe('');
    });

    await step('the name is the next tab stop after the checkbox, and Enter opens it', async () => {
      checkbox(2).focus();
      await user.tab();
      await expect(document.activeElement).toBe(nameOf(2));
      await expect(canvas.getByRole('link', { name: 'Laptop 15 inch 8GB' })).toBe(nameOf(2));
      await user.keyboard('{Enter}');
      await expect(location.hash).toBe('#/variants/2');
      await expect(checked(2)).toBe(false);
      clearHash();
      nameOf(2).blur();
    });
  },
};

// A reorderable row the consumer renders itself, as the Vendure Dashboard
// does: a drag handle cell first, its own inline transform, and the table's
// ripple, cell classes and click-to-select props spread on it.
const dragColumns: ColumnDef<Variant>[] = [
  {
    id: 'drag',
    header: () => <span className="sr-only">Reorder</span>,
    cell: ({ row }) => (
      <div
        role="button"
        tabIndex={0}
        aria-label={`Reorder ${row.original.name}`}
        data-drag-handle=""
        className="text-muted-foreground hover:text-foreground cursor-move transition-colors"
      >
        <GripVerticalIcon className="size-4" />
      </div>
    ),
  },
  ...variantColumns,
];

const renderDraggableRow: NonNullable<DataTableProps<Variant>['renderRow']> = (
  row,
  { ripple, cellProps, selectProps },
) => (
  <TableRow
    {...selectProps}
    data-custom-row=""
    data-state={row.getIsSelected() ? 'selected' : undefined}
    className={cn('group/row', ripple.className)}
    style={{ ...ripple.style, transform: 'translate3d(0, 0, 0)' }}
  >
    {row.getVisibleCells().map((cell) => (
      <TableCell key={cell.id} {...cellProps(cell.column.id)}>
        {flexRender(cell.column.columnDef.cell, cell.getContext())}
      </TableCell>
    ))}
  </TableRow>
);

/**
 * A row rendered through `renderRow` behaves like a built-in row when it
 * spreads `ctx.selectProps`: while rows are selected a click on the row
 * selects it, a click on the name opens the item, Shift+click extends the
 * selection and row controls keep their own action. A press on the drag
 * handle, or a press that moves before release (a drag), never selects. The
 * test runner presses the name of row 2 and then its price with a real mouse:
 * the first opens the item, the second selects the row.
 */
export const ClickSelectsCustomRows: Story = {
  parameters: {
    pressRowText: { text: 'Laptop 15 inch 8GB', expectHash: '#/variants/2' },
    pressSelectsRow: { text: '$1,678.80', expectChecked: 'Select row 2' },
  },
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({});
    return (
      <DataTable<Variant>
        rows={variants}
        columns={dragColumns}
        getRowId={(variant) => variant.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
        renderRow={renderDraggableRow}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const user = userEvent.setup();
    const checkbox = (n: number) => canvas.getByRole('checkbox', { name: `Select row ${n}` });
    const checked = (n: number) => checkbox(n).getAttribute('aria-checked') === 'true';
    const rowOf = (n: number) => checkbox(n).closest('tr') as HTMLTableRowElement;
    const nameOf = (n: number) =>
      rowOf(n).querySelector('[data-slot=data-table-row-link]') as HTMLElement;
    const priceHit = (n: number) =>
      hitAt(rowOf(n).querySelector('[data-column-id=price]') as Element);
    const handleOf = (n: number) => rowOf(n).querySelector('[data-drag-handle]') as HTMLElement;
    // A press at `from` released `by` px further along: what a drag leaves behind.
    const press = (from: Element, to: Element, by = 0) => {
      const box = from.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      from.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, button: 0 }),
      );
      to.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          clientX: x + by,
          clientY: y,
          button: 0,
          detail: 1,
        }),
      );
    };
    clearHash();

    await step('the rows are the custom rows', async () => {
      await expect(canvasElement.querySelectorAll('[data-custom-row]')).toHaveLength(variants.length);
    });

    await step('the row controls of a custom row sit above its link', async () => {
      const row = rowOf(2);
      const chip = row.querySelector('[data-slot=id-chip]') as Element;
      const copy = row.querySelector('[data-slot=id-chip] button') as Element;
      const product = within(row).getByRole('link', { name: 'Laptop' });
      await expect(chip.contains(hitAt(copy))).toBe(true);
      await expect(hitAt(product)).toBe(product);
      await expect(handleOf(2).contains(hitAt(handleOf(2)))).toBe(true);
      await expect(getComputedStyle(row).cursor).toBe('pointer');
    });

    await step('while a row is selected, a click on another row selects it', async () => {
      await user.click(checkbox(1));
      await waitFor(() => expect(checked(1)).toBe(true));
      await expect(getComputedStyle(nameOf(3), '::after').display).toBe('none');
      await user.click(priceHit(3));
      await waitFor(() => expect(checked(3)).toBe(true));
      await expect(location.hash).toBe('');
    });

    await step('a click on the name opens the item and keeps the selection', async () => {
      await user.click(nameOf(4));
      await expect(location.hash).toBe('#/variants/4');
      await expect(checked(4)).toBe(false);
      clearHash();
    });

    await step('Shift+click extends the selection from the last clicked row (3)', async () => {
      await user.keyboard('{Shift>}');
      await user.click(priceHit(4));
      await user.keyboard('{/Shift}');
      await waitFor(() => expect([checked(3), checked(4)]).toEqual([true, true]));
    });

    await step('a press on the drag handle does not select', async () => {
      await user.click(handleOf(2));
      press(handleOf(2), priceHit(2));
      await expect(checked(2)).toBe(false);
    });

    await step('a press that moves before release (a drag) does not select', async () => {
      press(priceHit(2), priceHit(2), 12);
      await expect(checked(2)).toBe(false);
      press(priceHit(2), priceHit(2), 3);
      await waitFor(() => expect(checked(2)).toBe(true));
    });

    await step('clear the selection for the test runner', async () => {
      for (const n of [1, 2, 3, 4]) if (checked(n)) await user.click(checkbox(n));
      await user.click(checkbox(1));
      await waitFor(() => expect(checked(1)).toBe(true));
      (document.activeElement as HTMLElement | null)?.blur();
    });
  },
};

// A square product thumbnail, as a list's featured asset cell shows it. Inline,
// so the story loads no image.
const THUMBNAIL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 50 50'%3E%3Crect width='50' height='50' fill='%23d4d4d8'/%3E%3C/svg%3E";

const productRowColumns: ColumnDef<Variant>[] = [
  {
    id: 'featuredAsset',
    header: () => <span className="sr-only">Featured asset</span>,
    cell: () => <img alt="" src={THUMBNAIL} width={50} height={50} className="rounded-sm" />,
  },
  variantColumns[0] as ColumnDef<Variant>,
  variantColumns[1] as ColumnDef<Variant>,
  variantColumns[2] as ColumnDef<Variant>,
];

/**
 * A product list inside an app shell, built as the Vendure Dashboard builds
 * it: a thumbnail cell, the name as the row link, a copy chip and a row menu,
 * in a `<main tabindex="-1">` (the skip link target). While a row is selected,
 * a click on the thumbnail, beside the name or on a plain cell selects the row
 * and does not open it; the copy chip and the row menu keep their own action.
 * The test runner presses the name of row 2 with a real mouse and expects it
 * to open the item.
 */
export const ClickSelectsInAppShell: Story = {
  parameters: { pressRowText: { text: 'Laptop 15 inch 8GB', expectHash: '#/variants/2' } },
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({ '1': true });
    return (
      <main tabIndex={-1} className="outline-none">
        <DataTable<Variant>
          rows={variants}
          columns={productRowColumns}
          getRowId={(variant) => variant.id}
          rowSelection={{ value: selection, onValueChange: setSelection }}
          rowActions={(variant) => (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="icon" className="size-8">
                    <MoreHorizontalIcon />
                    <span className="sr-only">Open menu for {variant.name}</span>
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                <DropdownMenuItem>Duplicate</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        />
      </main>
    );
  },
  play: async ({ canvasElement, step }) => {
    stubClipboard();
    const canvas = within(canvasElement);
    const checkbox = (n: number) => canvas.getByRole('checkbox', { name: `Select row ${n}` });
    const checked = (n: number) => checkbox(n).getAttribute('aria-checked') === 'true';
    const rowOf = (n: number) => checkbox(n).closest('tr') as HTMLTableRowElement;
    const cellHit = (n: number, column: string) =>
      hitAt(rowOf(n).querySelector(`[data-column-id=${column}]`) as Element);
    clearHash();
    await expect(checked(1)).toBe(true);

    // The centre of the name cell is beside the name, not on it.
    for (const column of ['featuredAsset', 'name', 'enabled']) {
      await step(`a click on the ${column} cell selects the row, a second click deselects it`, async () => {
        await userEvent.click(cellHit(3, column));
        await waitFor(() => expect(checked(3)).toBe(true));
        await expect(location.hash).toBe('');
        await userEvent.click(cellHit(3, column));
        await waitFor(() => expect(checked(3)).toBe(false));
        await expect(location.hash).toBe('');
      });
    }

    await step('the copy chip copies and does not select', async () => {
      await clickCopyChip(within(rowOf(4)).getByRole('button', { name: 'Copy SKU 834444' }));
      await expect(checked(4)).toBe(false);
      await expect(location.hash).toBe('');
    });

    await step('the row menu opens and does not select', async () => {
      const trigger = within(rowOf(4)).getByRole('button', { name: /^Open menu for/ });
      await userEvent.click(trigger);
      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
      await expect(checked(4)).toBe(false);
    });
  },
};

/**
 * The click area of a select checkbox is its whole cell: the full row height,
 * from the table's start edge to where the next cell's content starts, for
 * the row checkboxes and for select-all. The checkbox looks the same, and
 * keyboard focus stays on it. Here the next cell is a thumbnail, as on a
 * product list. The test runner presses each corner of the slot with a real
 * mouse and expects each press to toggle the checkbox, never to open the row.
 */
export const SelectCellClickArea: Story = {
  parameters: { pressSelectCell: { checkbox: 'Select row 2', header: 'Select all rows' } },
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({});
    return (
      <DataTable<Variant>
        rows={variants}
        columns={productRowColumns}
        getRowId={(variant) => variant.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole('checkbox', { name: 'Select row 2' });
    const area = (checkbox.closest('td') as HTMLElement).querySelector(
      '[data-slot=data-table-select-area]',
    ) as HTMLElement;

    await step('the click area is not a tab stop', async () => {
      await expect(area).toHaveAttribute('aria-hidden', 'true');
      await expect(area.tabIndex).toBe(-1);
    });

    await step('a click on the area toggles the row, focus stays where it was', async () => {
      await userEvent.click(area);
      await waitFor(() => expect(checkbox).toHaveAttribute('aria-checked', 'true'));
      await userEvent.click(area);
      await waitFor(() => expect(checkbox).toHaveAttribute('aria-checked', 'false'));
      await expect(location.hash).toBe('');
    });

    await step('Space on the focused checkbox still toggles it', async () => {
      checkbox.focus();
      await userEvent.keyboard(' ');
      await waitFor(() => expect(checkbox).toHaveAttribute('aria-checked', 'true'));
      await userEvent.keyboard(' ');
      await waitFor(() => expect(checkbox).toHaveAttribute('aria-checked', 'false'));
      checkbox.blur();
    });
  },
};

// A deployments table: every row has a status, so the status is the tone icon
// and a neutral label, with the one time that matters for the state under it.
// A live or waiting state counts up every second; a finished state shows when
// it finished, relative to now; a state that continues shows how long it has
// lasted. The exact times are in a tooltip on the time, which is a tab stop,
// so the table needs no Duration or Created column.

type DeploymentTiming =
  | { kind: 'live'; started: number }
  | { kind: 'waiting'; queued: number }
  | { kind: 'finished'; started: number; finished: number }
  | { kind: 'since'; since: number };

interface Deployment {
  id: string;
  name: string;
  status: string;
  tone: Tone;
  icon?: React.ReactNode;
  environment: string;
  timing: DeploymentTiming;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const LOADED = Date.now();

const deployments: Deployment[] = [
  {
    id: 'ready',
    name: 'feat: add a minimal Vendure Cloud app',
    status: 'Ready',
    tone: 'success',
    environment: 'Production',
    timing: { kind: 'finished', started: LOADED - 2 * MINUTE - 42 * SECOND, finished: LOADED - 2 * MINUTE },
  },
  {
    id: 'building',
    name: 'build: move @vendure/core to devDependencies',
    status: 'Building',
    tone: 'progress',
    environment: 'Preview',
    timing: { kind: 'live', started: LOADED - 75 * SECOND },
  },
  {
    id: 'deploying',
    name: 'feat: add a deploy hook to the CLI',
    status: 'Deploying',
    tone: 'progress',
    environment: 'Preview',
    timing: { kind: 'live', started: LOADED - 31 * SECOND },
  },
  {
    id: 'queued',
    name: 'docs: refresh README branding',
    status: 'Queued',
    tone: 'neutral',
    environment: 'Preview',
    timing: { kind: 'waiting', queued: LOADED - 9 * MINUTE - 4 * SECOND },
  },
  {
    id: 'failed',
    name: 'fix: type the server app from @vendure/core',
    status: 'Failed',
    tone: 'critical',
    environment: 'Production',
    timing: { kind: 'finished', started: LOADED - 63 * MINUTE, finished: LOADED - 62 * MINUTE },
  },
  {
    id: 'canceled',
    name: 'revert: undo the Vendure Cloud build changes',
    status: 'Canceled',
    tone: 'neutral',
    icon: <CircleSlashIcon />,
    environment: 'Preview',
    timing: { kind: 'finished', started: LOADED - DAY - 8 * SECOND, finished: LOADED - DAY },
  },
  {
    id: 'degraded',
    name: 'chore: bump the worker plugin to 3.1',
    status: 'Degraded',
    tone: 'warning',
    environment: 'Production',
    timing: { kind: 'since', since: LOADED - 13 * DAY },
  },
];

// The second line: the one time that matters for the state. Each time opens
// its own tooltip with the exact times, beside the status block, and is a tab
// stop: StatusBadge's `detail` sets both.
// The words around a time belong to the app, so they are translated with the
// rest of the page. German puts its word after the duration ("13 Tage lang"):
// "seit" would need the dative ("seit 13 Tagen"), which a unit formatter does
// not give.
interface DeploymentWords {
  waiting: (time: React.ReactNode) => React.ReactNode;
  lasting: (time: React.ReactNode) => React.ReactNode;
}

const englishWords: DeploymentWords = {
  waiting: (time) => <>Waiting {time}</>,
  lasting: (time) => <>for {time}</>,
};

function DeploymentTime({
  timing,
  words = englishWords,
}: {
  timing: DeploymentTiming;
  words?: DeploymentWords;
}) {
  switch (timing.kind) {
    case 'live':
      return <ElapsedTime from={timing.started} tooltip />;
    case 'waiting':
      return words.waiting(<ElapsedTime from={timing.queued} tooltip />);
    case 'finished':
      return <RelativeTime value={timing.finished} from={timing.started} />;
    case 'since':
      return words.lasting(<RelativeTime value={timing.since} display="duration" />);
  }
}

const deploymentColumns: ColumnDef<Deployment>[] = [
  { accessorKey: 'name', header: 'Name' },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <StatusBadge
        appearance="icon"
        tone={row.original.tone}
        icon={row.original.icon}
        detail={<DeploymentTime timing={row.original.timing} />}
      >
        {row.original.status}
      </StatusBadge>
    ),
  },
  { accessorKey: 'environment', header: 'Environment' },
];

// The left edge of the first rendered letter of an element.
function textStart(element: Element): number {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect().left;
}

/**
 * A deployments table: one row per state, two of them live. The status is the
 * tone icon and a neutral label, and the second line holds the one time that
 * matters for the state: a count for Building, Deploying and Queued, how long
 * ago a finished deployment finished, and how long Degraded has lasted. Hover
 * or focus a time for the exact times: when a count started, or when a
 * finished deployment ran and how long it took. The tooltip opens beside the
 * status, so the label stays readable.
 */
export const Deployments: Story = {
  render: () => (
    <DataTable<Deployment>
      rows={deployments}
      columns={deploymentColumns}
      getRowId={(deployment) => deployment.id}
      frame="card"
    />
  ),
  play: async ({ canvasElement, step }) => {
    const badges = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-slot=status-badge][data-detail]'),
    ];

    await step('every row shows a two-line status', async () => {
      await expect(badges).toHaveLength(deployments.length);
    });

    await step('the icon is centred against both lines (0 ±0.5px)', async () => {
      for (const badge of badges) {
        const icon = (
          badge.querySelector('[data-slot=status-badge-marker] svg') as SVGElement
        ).getBoundingClientRect();
        const label = (
          badge.querySelector('[data-slot=status-badge-label]') as HTMLElement
        ).getBoundingClientRect();
        const detail = (
          badge.querySelector('[data-slot=status-badge-detail]') as HTMLElement
        ).getBoundingClientRect();
        const blockMiddle = (label.top + detail.bottom) / 2;
        const iconMiddle = (icon.top + icon.bottom) / 2;
        await expect(Math.abs(iconMiddle - blockMiddle)).toBeLessThanOrEqual(0.5);
      }
    });

    await step('a row with a two-line status is 48px high, the same as a one-line row', async () => {
      // The last row has no divider.
      for (const badge of badges.slice(0, -1)) {
        const row = badge.closest('tr') as HTMLElement;
        await expect(Math.abs(row.getBoundingClientRect().height - 48)).toBeLessThanOrEqual(0.5);
      }
    });

    await step('every time is a tab stop that opens its tooltip', async () => {
      for (const badge of badges) {
        const detail = badge.querySelector('[data-slot=status-badge-detail]') as HTMLElement;
        const time = detail.querySelector('time') as HTMLElement;
        await expect(time.tabIndex).toBe(0);
        await expect(time.hasAttribute('data-base-ui-tooltip-trigger')).toBe(true);
      }
    });

    await step('the tooltip opens beside the status: its label, its time and the rows next to it stay readable', async () => {
      const overlaps = (a: DOMRect, b: DOMRect) =>
        a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      await afterEffects();
      // The first, a middle and the last row.
      for (const index of [0, 3, badges.length - 1]) {
        const badge = badges[index] as HTMLElement;
        const time = badge.querySelector('[data-slot=status-badge-detail] time') as HTMLElement;
        await userEvent.hover(time);
        const popup = await waitFor(
          () => {
            const node = document.querySelector<HTMLElement>('[data-slot=tooltip-content][data-open]');
            if (!node) throw new Error('no tooltip yet');
            return node;
          },
          { timeout: 2000 },
        );
        await waitFor(() => expect(popup.hasAttribute('data-starting-style')).toBe(false));
        const tip = popup.getBoundingClientRect();
        const label = badge.querySelector('[data-slot=status-badge-label]') as HTMLElement;
        await expect(overlaps(tip, label.getBoundingClientRect())).toBe(false);
        await expect(overlaps(tip, time.getBoundingClientRect())).toBe(false);
        for (const neighbour of [badges[index - 1], badges[index + 1]]) {
          if (neighbour) await expect(overlaps(tip, neighbour.getBoundingClientRect())).toBe(false);
        }
        // It starts after the status block, centred on it (0 ±0.5px).
        const block = badge.getBoundingClientRect();
        await expect(tip.left).toBeGreaterThanOrEqual(block.right);
        await expect(
          Math.abs((tip.top + tip.bottom) / 2 - (block.top + block.bottom) / 2),
        ).toBeLessThanOrEqual(0.5);
        await userEvent.unhover(time);
      }
    });

    await step('the label lines up with the header, the time with the label', async () => {
      const header = [...canvasElement.querySelectorAll('thead th')].find(
        (th) => th.textContent === 'Status',
      ) as HTMLElement;
      const headerStart = textStart(header);
      for (const badge of badges) {
        const label = badge.querySelector('[data-slot=status-badge-label]') as HTMLElement;
        const detail = badge.querySelector('[data-slot=status-badge-detail]') as HTMLElement;
        await expect(Math.abs(textStart(label) - headerStart)).toBeLessThanOrEqual(0.5);
        await expect(Math.abs(textStart(detail) - textStart(label))).toBeLessThanOrEqual(0.5);
      }
    });

    await step('a live timer counts up', async () => {
      const timer = canvasElement.querySelector('[data-slot=elapsed-time]') as HTMLElement;
      const before = timer.getAttribute('datetime');
      await waitFor(() => expect(timer.getAttribute('datetime')).not.toBe(before), {
        timeout: 2500,
      });
    });
  },
};

const germanStatus: Record<string, string> = {
  ready: 'Bereit',
  building: 'Wird gebaut',
  deploying: 'Wird ausgerollt',
  queued: 'In der Warteschlange',
  failed: 'Fehlgeschlagen',
  canceled: 'Abgebrochen',
  degraded: 'Eingeschränkt',
};

const germanWords: DeploymentWords = {
  waiting: (time) => <>Wartet {time}</>,
  lasting: (time) => <>{time} lang</>,
};

const germanColumns: ColumnDef<Deployment>[] = [
  { accessorKey: 'name', header: 'Name' },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <StatusBadge
        appearance="icon"
        tone={row.original.tone}
        icon={row.original.icon}
        detail={<DeploymentTime timing={row.original.timing} words={germanWords} />}
      >
        {germanStatus[row.original.id]}
      </StatusBadge>
    ),
  },
  { accessorKey: 'environment', header: 'Umgebung' },
];

/**
 * The deployments table in German. Every time takes its language from the
 * FormatProvider: the count, how long ago, how long a state has lasted and
 * the tooltip. The words around a time ("Wartet", "lang") are the app's.
 */
export const DeploymentsInGerman: Story = {
  render: () => (
    <FormatProvider locale="de-DE">
      <DataTable<Deployment>
        rows={deployments}
        columns={germanColumns}
        getRowId={(deployment) => deployment.id}
        frame="card"
      />
    </FormatProvider>
  ),
  play: async ({ canvasElement, step }) => {
    // innerText leaves out the hidden accessible descriptions.
    const details = canvasElement.querySelectorAll<HTMLElement>('[data-slot=status-badge-detail]');
    const detail = (id: string) =>
      details[deployments.findIndex((deployment) => deployment.id === id)]?.innerText ?? '';

    await step('every time is in German', async () => {
      await expect(detail('degraded')).toMatch(/^13 Tage lang$/);
      await expect(detail('failed')).toMatch(/^vor 1 Stunde$/);
      await waitFor(() => expect(detail('queued')).toMatch(/^Wartet \d+\s?Min/));
    });
  },
};

/** The top of the first body row, sampled each frame for `ms` after `act`. */
async function rowTopsDuring(canvasElement: HTMLElement, act: () => Promise<void> | void, ms = 400) {
  const top = () =>
    (canvasElement.querySelector('[aria-label="Select row 1"]')?.closest('tr') as HTMLElement)
      .getBoundingClientRect().top;
  const tops = [top()];
  await act();
  const start = performance.now();
  while (performance.now() - start < ms) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    tops.push(top());
  }
  return tops;
}

// With a controls row, the bulk bar takes its place at the same height: the
// table does not move when rows get selected or cleared.
export const BulkBarHoldsTheTable: Story = {
  name: 'Bulk bar · replaces the controls row',
  render: RowSelection.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const selectAll = canvas.getByRole('checkbox', { name: 'Select all rows' });
    for (const act of ['select', 'clear']) {
      const tops = await rowTopsDuring(canvasElement, () => userEvent.click(selectAll));
      await expect({ act, moved: Math.max(...tops) - Math.min(...tops) }).toEqual({ act, moved: 0 });
    }
  },
};

/**
 * Where the column header row is, relative to the story, and where each of its
 * cells starts, sampled each frame for `ms` after `act`.
 */
async function headerRowDuring(
  canvasElement: HTMLElement,
  act: () => Promise<void> | void,
  ms = 500,
) {
  const sample = () => {
    const row = canvasElement.querySelector('thead tr') as HTMLElement;
    const origin = canvasElement.getBoundingClientRect();
    return {
      top: Math.round(row.getBoundingClientRect().top - origin.top),
      starts: [...row.children].map((cell) =>
        Math.round(cell.getBoundingClientRect().left - origin.left),
      ),
    };
  };
  const samples = [sample()];
  await act();
  const start = performance.now();
  while (performance.now() - start < ms) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    samples.push(sample());
  }
  return samples;
}

// Selecting the first row and clearing it move neither the column header row
// nor any column, in any frame: the bar never pushes the table.
const playHeaderRowStays: Story['play'] = async ({ canvasElement, step }) => {
  const canvas = within(canvasElement);
  const firstRow = canvas.getByRole('checkbox', { name: 'Select row 1' });
  // A web font that lands mid-sample would move the columns, not the bar.
  await document.fonts.ready;
  // A selection restored on the first render starts with the bar showing.
  const acts =
    firstRow.getAttribute('aria-checked') === 'true'
      ? ['clear the restored selection', 'select the first row']
      : ['select the first row', 'clear it'];
  for (const act of acts) {
    await step(act, async () => {
      const samples = await headerRowDuring(canvasElement, () => userEvent.click(firstRow));
      // Every distinct frame, as "top | cell starts": one when nothing moved.
      const frames = [...new Set(samples.map((sample) => `${sample.top} | ${sample.starts}`))];
      await expect(`${act}: ${frames.join(' → ')}`).toBe(`${act}: ${frames[0]}`);
    });
    if (act === 'select the first row') {
      await waitFor(() => expect(canvas.getByText('1 selected')).toBeVisible());
    }
  }
};

// With a controls row, the bulk bar takes its place at exactly its height.
export const HeaderRowStaysWithToolbar: Story = {
  name: 'Bulk bar · first selection, toolbar: header row stays',
  render: RowSelection.render,
  play: playHeaderRowStays,
};

// Search alone (`toolbarEnd`, no `toolbar`): the bar covers the column header
// row, and search stays where it is.
export const HeaderRowStaysWithToolbarEnd: Story = {
  name: 'Bulk bar · first selection, toolbarEnd only: header row stays',
  render: () => {
    const [selection, setSelection] = useState<RowSelectionState>({});
    return (
      <DataTable<Order>
        rows={orders}
        columns={columns}
        getRowId={(order) => order.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
        toolbarEnd={
          <InputGroup className="w-64">
            <InputGroupAddon align="inline-start">
              <InputGroupText>
                <SearchIcon />
              </InputGroupText>
            </InputGroupAddon>
            <InputGroupInput placeholder="Search orders" aria-label="Search orders" />
          </InputGroup>
        }
        bulkActions={({ selectedCount, clearSelection }) => (
          <>
            <span className="text-sm font-medium">{selectedCount} selected</span>
            <Button variant="outline" size="sm" onClick={clearSelection}>
              Clear
            </Button>
          </>
        )}
      />
    );
  },
  play: async (context) => {
    await playHeaderRowStays(context);
    const search = within(context.canvasElement).getByRole('textbox', { name: 'Search orders' });
    await expect(search.closest('[inert]')).toBeNull();
  },
};

function LowToolbarTable({ initialSelection = {} }: { initialSelection?: RowSelectionState }) {
  const [selection, setSelection] = useState<RowSelectionState>(initialSelection);
  return (
      <DataTable<Order>
        rows={orders}
        columns={columns}
        getRowId={(order) => order.id}
        rowSelection={{ value: selection, onValueChange: setSelection }}
        toolbar={
          <Button variant="outline" size="sm" className="ms-auto" aria-label="More">
            <MoreHorizontalIcon />
          </Button>
        }
        bulkActions={({ selectedCount, clearSelection }) => (
          <>
            <span className="text-sm font-medium">{selectedCount} selected</span>
            <Button variant="outline" className="h-8">
              Actions
            </Button>
            <Button variant="ghost" className="h-8" onClick={clearSelection}>
              Reset selection
            </Button>
          </>
        )}
      />
  );
}

// A controls row lower than the bar (a lone small button, 28px, against a bar
// of 32px buttons): the bar still takes the row's height, not more.
export const HeaderRowStaysWithLowToolbar: Story = {
  name: 'Bulk bar · first selection, low toolbar: header row stays',
  render: () => <LowToolbarTable />,
  play: playHeaderRowStays,
};

// A selection restored on the first render: the bar shows before the controls
// row has ever been seen, and the band still has the controls row's height.
export const HeaderRowStaysWithRestoredSelection: Story = {
  name: 'Bulk bar · restored selection, low toolbar: header row stays',
  render: () => <LowToolbarTable initialSelection={{ '1': true }} />,
  play: playHeaderRowStays,
};

// No header at all: the bar covers the column header row, after the select
// slot, so the select-all checkbox stays under the pointer.
export const HeaderRowStaysWithoutHeader: Story = {
  name: 'Bulk bar · first selection, no header: header row stays',
  render: SelectionMotion.render,
  play: async (context) => {
    await playHeaderRowStays(context);
    const { canvasElement } = context;
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select row 1' }));
    const bar = await canvas.findByText('1 selected');
    const headerRow = canvasElement.querySelector('thead tr') as HTMLElement;
    const inside = (outer: DOMRect, inner: DOMRect) =>
      inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
    await waitFor(() =>
      expect(inside(headerRow.getBoundingClientRect(), bar.getBoundingClientRect())).toBe(true),
    );
    const selectAll = canvas.getByRole('checkbox', { name: 'Select all rows' });
    const box = selectAll.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    await expect(selectAll.contains(hit)).toBe(true);
    // The column labels under the bar are hidden, not only covered.
    await waitFor(() =>
      expect(getComputedStyle(canvas.getByText('Customer')).visibility).toBe('hidden'),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await waitFor(() => expect(canvas.getByText('Customer')).toBeVisible());
  },
};

// A title and no controls row: the bar covers the column header row too.
export const HeaderRowStaysUnderTitle: Story = {
  name: 'Bulk bar · first selection, title only: header row stays',
  render: () => <RippleTable count={10} />,
  play: playHeaderRowStays,
};
