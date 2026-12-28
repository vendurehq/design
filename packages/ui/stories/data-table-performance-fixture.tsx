import { MoreHorizontalIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../src/components/atoms/badge.tsx';
import { Button } from '../src/components/atoms/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../src/components/atoms/dropdown-menu.tsx';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../src/components/atoms/input-group.tsx';
import {
  type ColumnDef,
  DataTable,
  type DataTableColumnMeta,
  type DataTableProps,
  DataTableRowLink,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from '../src/components/molecules/data-table/data-table.tsx';
import { IdChip } from '../src/components/molecules/id-chip.tsx';
import { Money } from '../src/components/molecules/money.tsx';
import { StatusBadge } from '../src/components/molecules/status-badge.tsx';

// A populated product list with the features and the mixed cell content of a
// real back-office list: thumbnails, row links, status chips, badges, copy
// chips, amounts, dates, row menus, selection, sorting and column settings.
// The performance story checks its render counts and geometry. The rows are
// built from the index, so each run has the same content.

export interface CatalogProduct {
  id: string;
  name: string;
  slug: string;
  enabled: boolean;
  sku: string;
  stock: number;
  price: number; // minor units (cents)
  channels: string[];
  updatedAt: string;
}

const NAMES = [
  'Laptop Stand',
  'USB-C Hub with Ethernet and Card Reader',
  'Desk Lamp',
  'Mechanical Keyboard, Tenkeyless',
  'Noise Cancelling Headphones',
  'Monitor Arm',
  'Webcam',
];
const CHANNELS = ['Default', 'Outlet', 'Wholesale'];

export function catalogProducts(count: number): CatalogProduct[] {
  return Array.from({ length: count }, (_, index) => {
    const name = NAMES[index % NAMES.length] as string;
    return {
      id: `prod_${(index + 1).toString().padStart(6, '0')}`,
      name: `${name} ${index + 1}`,
      slug: `${name.toLowerCase().replace(/[^a-z]+/g, '-')}-${index + 1}`,
      enabled: index % 4 !== 3,
      sku: `SKU-${1000 + index * 7}`,
      stock: (index * 37) % 420,
      price: 1900 + ((index * 1373) % 48_000),
      channels: CHANNELS.slice(0, 1 + (index % CHANNELS.length)),
      updatedAt: `2026-${String(1 + (index % 12)).padStart(2, '0')}-${String(1 + (index % 28)).padStart(2, '0')}`,
    };
  });
}

/** Called once per render of a cell in the Status column. */
type OnCellRender = (row: CatalogProduct) => void;

export function catalogColumns(onCellRender?: OnCellRender): ColumnDef<CatalogProduct>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Product',
      enableHiding: false,
      cell: ({ row }) => (
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-8 shrink-0 rounded-md bg-muted" />
          <DataTableRowLink href={`#${row.original.id}`}>{row.original.name}</DataTableRowLink>
        </span>
      ),
    },
    {
      // No `contentInset`: the table measures this column's indent.
      accessorKey: 'enabled',
      header: 'Status',
      cell: ({ row }) => {
        onCellRender?.(row.original);
        return row.original.enabled ? (
          <StatusBadge tone="success">Enabled</StatusBadge>
        ) : (
          <StatusBadge tone="neutral">Disabled</StatusBadge>
        );
      },
    },
    { accessorKey: 'slug', header: 'Slug' },
    {
      accessorKey: 'sku',
      header: 'SKU',
      cell: ({ row }) => <Badge variant="outline">{row.original.sku}</Badge>,
    },
    { accessorKey: 'id', header: 'ID', cell: ({ row }) => <IdChip value={row.original.id} /> },
    {
      accessorKey: 'channels',
      header: 'Channels',
      enableSorting: false,
      cell: ({ row }) => (
        <span className="flex gap-1">
          {row.original.channels.map((channel) => (
            <Badge key={channel} variant="outline">
              {channel}
            </Badge>
          ))}
        </span>
      ),
    },
    {
      accessorKey: 'stock',
      header: 'Stock',
      meta: { align: 'end' } satisfies DataTableColumnMeta,
      cell: ({ row }) => <span className="tabular-nums">{row.original.stock}</span>,
    },
    {
      accessorKey: 'price',
      header: 'Price',
      meta: { align: 'end' } satisfies DataTableColumnMeta,
      cell: ({ row }) => <Money value={row.original.price} currency="USD" locale="en-US" />,
    },
    { accessorKey: 'updatedAt', header: 'Updated' },
  ];
}

const defaultColumns = catalogColumns();

export function CatalogTable({
  rows,
  columns = defaultColumns,
  ...props
}: Pick<DataTableProps<CatalogProduct>, 'rows' | 'pinFirstColumn' | 'renderRow'> & {
  columns?: ColumnDef<CatalogProduct>[];
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'name', desc: false }]);
  const [visibility, setVisibility] = useState<VisibilityState>({});
  const [selection, setSelection] = useState<RowSelectionState>({});
  return (
    <DataTable<CatalogProduct>
      rows={rows}
      columns={columns}
      getRowId={(product) => product.id}
      rowLinks
      sorting={{ value: sorting, onValueChange: setSorting }}
      columnVisibility={{ value: visibility, onValueChange: setVisibility }}
      rowSelection={{ value: selection, onValueChange: setSelection }}
      toolbar={
        <InputGroup className="w-64">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput aria-label="Search products" placeholder="Search products" />
        </InputGroup>
      }
      bulkActions={({ selectedCount }) => <Button size="sm">Disable {selectedCount}</Button>}
      rowActions={(product) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${product.name}`}>
                <MoreHorizontalIcon />
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuItem>Edit</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      pagination={{ page: 1, pageSize: rows?.length || 25, totalItems: 420, onPageChange: () => {} }}
      {...props}
    />
  );
}
