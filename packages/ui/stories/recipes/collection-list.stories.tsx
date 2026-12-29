import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { ProductListPage } from './collection-list.tsx';
import { products } from './fixtures.ts';

/**
 * The collection/list recipe of the `vendure-ui` skill. The skill reference is
 * generated from the same file, `collection-list.tsx`.
 */
const meta = {
  title: 'Guidance/Screen Recipes/Collection List',
  component: ProductListPage,
  args: {
    products: products.slice(0, 10),
    totalItems: products.length,
    loading: false,
    failed: false,
    onRetry: () => {},
    search: '',
    onSearchChange: () => {},
    page: 1,
    onPageChange: () => {},
  },
} satisfies Meta<typeof ProductListPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Search and page work. The story stands in for the URL and the server. */
export const Default: Story = {
  render: function Render(args) {
    const [query, setQuery] = useState({ search: '', page: 1 });
    const matches = products.filter((product) =>
      product.name.toLowerCase().includes(query.search.toLowerCase()),
    );
    return (
      <ProductListPage
        {...args}
        {...query}
        products={matches.slice((query.page - 1) * 10, query.page * 10)}
        totalItems={matches.length}
        onSearchChange={(search) => setQuery({ search, page: 1 })}
        onPageChange={(page) => setQuery((current) => ({ ...current, page }))}
      />
    );
  },
};

export const Loading: Story = {
  args: { products: undefined, totalItems: undefined, loading: true },
};

export const LoadFailed: Story = {
  name: 'Error',
  args: { products: undefined, totalItems: undefined, failed: true },
};

/** A failed refresh keeps the rows and says that they can be out of date. */
export const RefreshFailed: Story = { args: { failed: true } };

export const Empty: Story = { args: { products: [], totalItems: 0 } };

export const FilteredEmpty: Story = {
  args: { products: [], totalItems: 0, search: 'umbrella' },
};
