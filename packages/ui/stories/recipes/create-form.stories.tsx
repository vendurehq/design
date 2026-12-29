import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { CreateProductPage, type CreateProductPageProps } from './create-form.tsx';
import { taxCategories } from './fixtures.ts';

/**
 * The create/form recipe of the `vendure-ui` skill. The skill reference is
 * generated from the same file, `create-form.tsx`. The page loads no
 * collection, so it has no loading or empty state.
 */
const meta = {
  title: 'Guidance/Screen Recipes/Create Form',
  component: CreateProductPage,
  args: { taxCategories, submission: 'idle', onCreate: () => {} },
} satisfies Meta<typeof CreateProductPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Submit the empty form to see the errors. The story stands in for a form library. */
export const Default: Story = {
  render: function Render(args) {
    const [errors, setErrors] = useState<CreateProductPageProps['errors']>();
    return (
      <CreateProductPage
        {...args}
        errors={errors}
        onCreate={({ name, price }) =>
          setErrors({
            name: name.trim() === '' ? 'Enter a name.' : undefined,
            price: /^\d+([.,]\d{1,2})?$/.test(price) ? undefined : 'Enter a price, such as 24.90.',
          })
        }
      />
    );
  },
};

export const Invalid: Story = {
  args: { errors: { name: 'Enter a name.', price: 'Enter a price, such as 24.90.' } },
};

export const Creating: Story = { args: { submission: 'pending' } };

export const CreateFailed: Story = { name: 'Error', args: { submission: 'failed' } };
