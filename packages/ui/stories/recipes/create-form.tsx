import { Alert, AlertDescription, AlertTitle } from '@vendure-io/ui/components/atoms/alert';
import { Button } from '@vendure-io/ui/components/atoms/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@vendure-io/ui/components/atoms/field';
import { Input } from '@vendure-io/ui/components/atoms/input';
import { NativeSelect, NativeSelectOption } from '@vendure-io/ui/components/atoms/native-select';
import { Spinner } from '@vendure-io/ui/components/atoms/spinner';
import { Textarea } from '@vendure-io/ui/components/atoms/textarea';
import {
  PageHeader,
  PageHeaderBack,
  PageHeaderBackRow,
  PageHeaderContent,
  PageHeaderTitle,
} from '@vendure-io/ui/components/molecules/page-header';
import { type FormEvent, useEffect, useRef } from 'react';

export interface ProductInput {
  name: string;
  price: string;
  taxCategory: string;
  description: string;
}

export interface CreateProductPageProps {
  taxCategories: { id: string; name: string }[];
  /** Your form library validates and tracks the submission. */
  errors?: Partial<Record<keyof ProductInput, string>>;
  submission: 'idle' | 'pending' | 'failed';
  /** Ignore a call while a submission is in flight. Open the new product when it succeeds. */
  onCreate: (input: ProductInput) => void;
}

export function CreateProductPage({
  taxCategories,
  errors = {},
  submission,
  onCreate,
}: CreateProductPageProps) {
  const formRef = useRef<HTMLFormElement>(null);
  /** The element that had focus at the last submit. */
  const submittedFrom = useRef<Element | null>(null);
  const pending = submission === 'pending';

  // A rejected submit moves focus to the first invalid field. Focus stays when the user moved it
  // during the request, or when the errors change without a submit.
  useEffect(() => {
    if (pending) return;
    const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!invalid) return;
    if (document.activeElement === submittedFrom.current) invalid.focus();
    submittedFrom.current = null;
  }, [errors, pending]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submittedFrom.current = document.activeElement;
    const data = new FormData(event.currentTarget);
    onCreate({
      name: String(data.get('name')),
      price: String(data.get('price')),
      taxCategory: String(data.get('taxCategory')),
      description: String(data.get('description')),
    });
  };

  return (
    <main className="max-w-3xl space-y-6">
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderBackRow>
            <PageHeaderBack href="/products">Products</PageHeaderBack>
          </PageHeaderBackRow>
          <PageHeaderTitle>Create product</PageHeaderTitle>
        </PageHeaderContent>
      </PageHeader>
      <form ref={formRef} noValidate onSubmit={submit} className="space-y-6">
        <Field data-invalid={Boolean(errors.name)}>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input id="name" name="name" readOnly={pending} />
          <FieldDescription>Customers see this name in the shop.</FieldDescription>
          {errors.name ? <FieldError>{errors.name}</FieldError> : null}
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field data-invalid={Boolean(errors.price)}>
            <FieldLabel htmlFor="price">Price in EUR</FieldLabel>
            <Input id="price" name="price" inputMode="decimal" readOnly={pending} />
            {errors.price ? <FieldError>{errors.price}</FieldError> : null}
          </Field>
          <Field data-invalid={Boolean(errors.taxCategory)}>
            <FieldLabel htmlFor="tax-category">Tax category</FieldLabel>
            <NativeSelect id="tax-category" name="taxCategory">
              {taxCategories.map((category) => (
                <NativeSelectOption key={category.id} value={category.id}>
                  {category.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {errors.taxCategory ? <FieldError>{errors.taxCategory}</FieldError> : null}
          </Field>
        </div>
        <Field data-invalid={Boolean(errors.description)}>
          <FieldLabel htmlFor="description">Description (optional)</FieldLabel>
          <Textarea id="description" name="description" readOnly={pending} />
          {errors.description ? <FieldError>{errors.description}</FieldError> : null}
        </Field>
        {submission === 'failed' ? (
          <Alert tone="critical">
            <AlertTitle>The product was not created</AlertTitle>
            <AlertDescription>Your entries are still here. Try again.</AlertDescription>
          </Alert>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="outline" render={<a href="/products" />}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending} focusableWhenDisabled aria-busy={pending}>
            {pending ? <Spinner aria-hidden="true" /> : null}
            {pending ? 'Creating…' : 'Create product'}
          </Button>
        </div>
      </form>
    </main>
  );
}
