import { Alert, AlertDescription, AlertTitle } from '@vendure-io/ui/components/atoms/alert';
import { Button } from '@vendure-io/ui/components/atoms/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@vendure-io/ui/components/atoms/card';
import { Field, FieldError, FieldLabel } from '@vendure-io/ui/components/atoms/field';
import { Input } from '@vendure-io/ui/components/atoms/input';
import { Spinner } from '@vendure-io/ui/components/atoms/spinner';
import { ConfirmDialog } from '@vendure-io/ui/components/molecules/confirm-dialog';
import { DateTime } from '@vendure-io/ui/components/molecules/date-time';
import {
  DescriptionList,
  DescriptionListItem,
} from '@vendure-io/ui/components/molecules/description-list';
import { AccessDeniedIllustration } from '@vendure-io/ui/components/molecules/illustrations/access-denied';
import { NotFoundIllustration } from '@vendure-io/ui/components/molecules/illustrations/not-found';
import { Money } from '@vendure-io/ui/components/molecules/money';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderBack,
  PageHeaderBackRow,
  PageHeaderContent,
  PageHeaderTitle,
} from '@vendure-io/ui/components/molecules/page-header';
import { ErrorState } from '@vendure-io/ui/components/molecules/state-views/error-state';
import { LoadingState } from '@vendure-io/ui/components/molecules/state-views/loading-state';
import {
  SkeletonCard,
  SkeletonFact,
  SkeletonField,
} from '@vendure-io/ui/components/molecules/state-views/skeleton-parts';
import { StatusBadge } from '@vendure-io/ui/components/molecules/status-badge';
import { type FormEvent, useEffect, useRef } from 'react';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  verified: boolean;
  createdAt: string;
  orderCount: number;
  /** Minor units (cents). */
  totalSpent: number;
}

export type CustomerInput = Pick<Customer, 'name' | 'email' | 'phone'>;

export type CustomerQuery =
  | { status: 'loading' | 'failed' | 'not-found' | 'denied' }
  | { status: 'ready'; customer: Customer };

export interface CustomerDetailPageProps {
  query: CustomerQuery;
  onRetry: () => void;
  /** Your form library validates and tracks the submission. */
  errors?: Partial<Record<keyof CustomerInput, string>>;
  submission: 'idle' | 'pending' | 'failed' | 'saved';
  /** Ignore a call while a save is in flight. */
  onSave: (input: CustomerInput) => void;
  /** Resolves after the server confirms. A rejection keeps the dialog open. */
  onDelete: () => Promise<void>;
}

const LAYOUT = 'grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]';

export function CustomerDetailPage({ query, onRetry, ...form }: CustomerDetailPageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const customer = query.status === 'ready' ? query.customer : undefined;
  const pending = form.submission === 'pending';

  return (
    <main className="space-y-6">
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderBackRow>
            <PageHeaderBack href="/customers">Customers</PageHeaderBack>
          </PageHeaderBackRow>
          <div className="flex flex-wrap items-center gap-3">
            <PageHeaderTitle ref={titleRef} tabIndex={-1}>
              {customer?.name ?? 'Customer'}
            </PageHeaderTitle>
            {customer ? (
              <StatusBadge tone={customer.verified ? 'success' : 'warning'}>
                {customer.verified ? 'Verified' : 'Not verified'}
              </StatusBadge>
            ) : null}
          </div>
        </PageHeaderContent>
        {customer ? (
          <PageHeaderActions>
            {/* Stays mounted, so a screen reader announces the result. */}
            <span role="status" className="text-muted-foreground text-sm">
              {form.submission === 'saved' ? 'Changes saved' : null}
            </span>
            <Button
              type="submit"
              form="customer-form"
              disabled={pending}
              focusableWhenDisabled
              aria-busy={pending}
            >
              {pending ? <Spinner aria-hidden="true" /> : null}
              {pending ? 'Saving…' : 'Save changes'}
            </Button>
          </PageHeaderActions>
        ) : null}
      </PageHeader>

      {query.status === 'loading' ? (
        <LoadingState loadingLabel="Loading customer…" className={LAYOUT}>
          <SkeletonCard>
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
          </SkeletonCard>
          <SkeletonCard>
            <SkeletonFact />
            <SkeletonFact />
            <SkeletonFact />
          </SkeletonCard>
        </LoadingState>
      ) : null}
      {query.status === 'failed' ? (
        <ErrorState
          title="This customer could not load"
          description="This is a problem on our side. Try again."
          onRetry={() => {
            // The retry button goes away, so focus moves to the title first.
            titleRef.current?.focus();
            onRetry();
          }}
        />
      ) : null}
      {query.status === 'not-found' ? (
        <ErrorState
          illustration={<NotFoundIllustration />}
          title="Customer not found"
          description="The customer was deleted, or the link is wrong."
        >
          <Button variant="outline" size="sm" render={<a href="/customers" />}>
            Back to customers
          </Button>
        </ErrorState>
      ) : null}
      {query.status === 'denied' ? (
        <ErrorState
          illustration={<AccessDeniedIllustration />}
          title="You cannot view this customer"
          description="Ask an administrator for access to customers."
        >
          <Button variant="outline" size="sm" render={<a href="/customers" />}>
            Back to customers
          </Button>
        </ErrorState>
      ) : null}
      {/* The key gives another customer a new form, without the old draft. */}
      {customer ? <CustomerForm key={customer.id} customer={customer} {...form} /> : null}
    </main>
  );
}

function CustomerForm({
  customer,
  errors = {},
  submission,
  onSave,
  onDelete,
}: Omit<CustomerDetailPageProps, 'query' | 'onRetry'> & { customer: Customer }) {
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
    onSave({
      name: String(data.get('name')),
      email: String(data.get('email')),
      phone: String(data.get('phone')),
    });
  };

  return (
    <div className={LAYOUT}>
      <div className="space-y-6">
        {submission === 'failed' ? (
          <Alert tone="critical">
            <AlertTitle>Your changes were not saved</AlertTitle>
            <AlertDescription>Your entries are still here. Save again.</AlertDescription>
          </Alert>
        ) : null}
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2}>
              Contact details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              ref={formRef}
              id="customer-form"
              noValidate
              onSubmit={submit}
              className="flex flex-col gap-4"
            >
              <Field data-invalid={Boolean(errors.name)}>
                <FieldLabel htmlFor="name">Name</FieldLabel>
                <Input id="name" name="name" defaultValue={customer.name} readOnly={pending} />
                {errors.name ? <FieldError>{errors.name}</FieldError> : null}
              </Field>
              <Field data-invalid={Boolean(errors.email)}>
                <FieldLabel htmlFor="email">Email address</FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  defaultValue={customer.email}
                  readOnly={pending}
                />
                {errors.email ? <FieldError>{errors.email}</FieldError> : null}
              </Field>
              <Field data-invalid={Boolean(errors.phone)}>
                <FieldLabel htmlFor="phone">Phone number</FieldLabel>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  defaultValue={customer.phone}
                  readOnly={pending}
                />
                {errors.phone ? <FieldError>{errors.phone}</FieldError> : null}
              </Field>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2}>
              Delete customer
            </CardTitle>
            <CardDescription>
              This removes the account and its addresses. Orders stay in your records.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ConfirmDialog
              variant="destructive"
              title={`Delete ${customer.name}?`}
              description="You cannot undo this."
              confirmLabel="Delete customer"
              onConfirm={onDelete}
            >
              <Button variant="outline">Delete customer</Button>
            </ConfirmDialog>
          </CardContent>
        </Card>
      </div>
      <aside aria-label="Customer summary">
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2}>
              Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DescriptionList>
              <DescriptionListItem label="Customer since">
                <DateTime value={customer.createdAt} formatOptions={{ dateStyle: 'medium' }} />
              </DescriptionListItem>
              <DescriptionListItem label="Orders">{customer.orderCount}</DescriptionListItem>
              <DescriptionListItem label="Total spent">
                <Money value={customer.totalSpent} currency="EUR" />
              </DescriptionListItem>
            </DescriptionList>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
