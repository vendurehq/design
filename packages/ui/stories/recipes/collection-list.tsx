import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from '@vendure-io/ui/components/atoms/alert';
import { Button } from '@vendure-io/ui/components/atoms/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@vendure-io/ui/components/atoms/input-group';
import {
  type ColumnDef,
  DataTable,
  type DataTableColumnMeta,
  DataTableRowLink,
} from '@vendure-io/ui/components/molecules/data-table/data-table';
import { NoProductsIllustration } from '@vendure-io/ui/components/molecules/illustrations/no-products';
import { NoResultsIllustration } from '@vendure-io/ui/components/molecules/illustrations/no-results';
import { Money } from '@vendure-io/ui/components/molecules/money';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@vendure-io/ui/components/molecules/page-header';
import { EmptyState } from '@vendure-io/ui/components/molecules/state-views/empty-state';
import { ErrorState } from '@vendure-io/ui/components/molecules/state-views/error-state';
import { StatusBadge } from '@vendure-io/ui/components/molecules/status-badge';
import { defineStateEntries } from '@vendure-io/ui/lib/state-dictionary';
import { SearchIcon } from 'lucide-react';
import { useRef } from 'react';

export interface Product {
  id: string;
  name: string;
  status: 'Published' | 'Draft' | 'Archived';
  stock: number;
  /** Minor units (cents). */
  price: number;
}

const productStates = defineStateEntries<Product['status']>({
  Published: { tone: 'success', defaultLabel: 'Published' },
  Draft: { tone: 'neutral', defaultLabel: 'Draft' },
  Archived: { tone: 'neutral', defaultLabel: 'Archived' },
});

const columns: ColumnDef<Product>[] = [
  {
    accessorKey: 'name',
    header: 'Product',
    cell: ({ row }) => (
      <DataTableRowLink href={`/products/${row.original.id}`}>{row.original.name}</DataTableRowLink>
    ),
    meta: { minWidth: '12rem' } satisfies DataTableColumnMeta,
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row: { original } }) => (
      <StatusBadge appearance="icon" tone={productStates.toneFor(original.status)}>
        {productStates.labelFor(original.status)}
      </StatusBadge>
    ),
    meta: { width: '9rem' } satisfies DataTableColumnMeta,
  },
  {
    accessorKey: 'stock',
    header: 'In stock',
    cell: ({ row }) => <span className="tabular-nums">{row.original.stock}</span>,
    meta: { align: 'end', width: '7rem' } satisfies DataTableColumnMeta,
  },
  {
    accessorKey: 'price',
    header: 'Price',
    cell: ({ row }) => <Money value={row.original.price} currency="EUR" />,
    meta: { align: 'end', width: '8rem' } satisfies DataTableColumnMeta,
  },
];

export interface ProductListPageProps {
  /** The current page of the query. `undefined` until it loads, `[]` when it has no matches. */
  products: Product[] | undefined;
  /** The matches on all pages. `undefined` until the query loads. */
  totalItems: number | undefined;
  loading: boolean;
  /** The last request failed. Products that are still here stay visible. */
  failed: boolean;
  onRetry: () => void;
  /** Your app keeps the search and the page in the URL. A new search goes back to page 1. */
  search: string;
  onSearchChange: (search: string) => void;
  page: number;
  onPageChange: (page: number) => void;
}

const PAGE_SIZE = 10;

export function ProductListPage({
  products,
  totalItems,
  loading,
  failed,
  onRetry,
  search,
  onSearchChange,
  page,
  onPageChange,
}: ProductListPageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const failedWithoutRows = failed && products === undefined;

  // The control that had focus goes away, so focus moves to a stable element first.
  const retry = () => {
    titleRef.current?.focus();
    onRetry();
  };
  const clearSearch = () => {
    searchRef.current?.focus();
    onSearchChange('');
  };

  let emptyState = (
    <EmptyState
      illustration={<NoProductsIllustration />}
      title="No products yet"
      description="Products that you create appear here."
    >
      <Button variant="outline" render={<a href="/products/new" />}>
        Create your first product
      </Button>
    </EmptyState>
  );
  if (failedWithoutRows) {
    emptyState = (
      <ErrorState
        title="Products could not load"
        description="This is a problem on our side. Try again."
        onRetry={retry}
      />
    );
  } else if (search !== '') {
    emptyState = (
      <EmptyState
        illustration={<NoResultsIllustration />}
        title="No products match your search"
        description={`Nothing matches "${search}". Try a different name.`}
      >
        <Button variant="outline" onClick={clearSearch}>
          Clear search
        </Button>
      </EmptyState>
    );
  }

  return (
    <main className="space-y-6">
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderTitle ref={titleRef} tabIndex={-1}>
            Products
          </PageHeaderTitle>
          <PageHeaderDescription>Everything in your catalog.</PageHeaderDescription>
        </PageHeaderContent>
        <PageHeaderActions>
          <Button render={<a href="/products/new" />}>Create product</Button>
        </PageHeaderActions>
      </PageHeader>

      {failed && products ? (
        <Alert tone="warning">
          <AlertTitle>These products can be out of date</AlertTitle>
          <AlertDescription>The last refresh failed.</AlertDescription>
          <AlertAction>
            <Button variant="outline" size="sm" onClick={retry}>
              Try again
            </Button>
          </AlertAction>
        </Alert>
      ) : null}

      <DataTable
        // The error takes the place of the rows, so the search stays usable.
        rows={failedWithoutRows ? [] : products}
        columns={columns}
        getRowId={(product) => product.id}
        isLoading={loading}
        rowLinks
        toolbarEnd={
          <InputGroup className="w-full @sm/table:w-64">
            <InputGroupAddon align="inline-start">
              <InputGroupText>
                <SearchIcon />
              </InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              ref={searchRef}
              aria-label="Search products"
              placeholder="Search products"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </InputGroup>
        }
        pagination={
          failedWithoutRows ? undefined : { page, pageSize: PAGE_SIZE, totalItems, onPageChange }
        }
        emptyState={emptyState}
      />
    </main>
  );
}
