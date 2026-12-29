import { Alert, AlertDescription, AlertTitle } from '@vendure-io/ui/components/atoms/alert';
import { Button } from '@vendure-io/ui/components/atoms/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@vendure-io/ui/components/atoms/card';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from '@vendure-io/ui/components/atoms/field';
import { Input } from '@vendure-io/ui/components/atoms/input';
import { Spinner } from '@vendure-io/ui/components/atoms/spinner';
import { Switch } from '@vendure-io/ui/components/atoms/switch';
import { ConfirmDialog } from '@vendure-io/ui/components/molecules/confirm-dialog';
import {
  DescriptionList,
  DescriptionListItem,
} from '@vendure-io/ui/components/molecules/description-list';
import {
  PageHeader,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@vendure-io/ui/components/molecules/page-header';
import { ErrorState } from '@vendure-io/ui/components/molecules/state-views/error-state';
import { LoadingState } from '@vendure-io/ui/components/molecules/state-views/loading-state';
import {
  SkeletonCard,
  SkeletonField,
} from '@vendure-io/ui/components/molecules/state-views/skeleton-parts';
import { type FormEvent, useEffect, useRef, useState } from 'react';

export interface ShopSettingsInput {
  name: string;
  supportEmail: string;
  lowStockAlerts: boolean;
}

export interface ShopSettings extends ShopSettingsInput {
  /** Set for the whole organization, so this page only shows them. */
  currency: string;
  timeZone: string;
}

export type SettingsQuery =
  | { status: 'loading' | 'failed' }
  | { status: 'ready'; settings: ShopSettings };

export interface SettingsPageProps {
  query: SettingsQuery;
  onRetry: () => void;
  /** Your form library validates and tracks the submission. */
  errors?: Partial<Record<keyof ShopSettingsInput, string>>;
  submission: 'idle' | 'pending' | 'failed' | 'saved';
  /** One save for the whole page. Ignore a call while a save is in flight. */
  onSave: (input: ShopSettingsInput) => void;
  /** The page restores the saved values. Clear the errors and the submission. */
  onDiscard: () => void;
  /** Resolves after the server confirms. A rejection keeps the dialog open. */
  onCloseShop: () => Promise<void>;
}

export function SettingsPage({ query, onRetry, ...form }: SettingsPageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  // A new key mounts the form again with the saved values.
  const [draft, setDraft] = useState(0);

  return (
    <main className="max-w-4xl space-y-6">
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderTitle ref={titleRef} tabIndex={-1}>
            Shop settings
          </PageHeaderTitle>
          <PageHeaderDescription>
            How your shop presents itself and when it contacts you.
          </PageHeaderDescription>
        </PageHeaderContent>
      </PageHeader>
      {query.status === 'loading' ? (
        <LoadingState loadingLabel="Loading settings…" className="gap-6">
          <SkeletonCard description>
            <SkeletonField />
            <SkeletonField />
          </SkeletonCard>
          <SkeletonCard description lines={1} />
        </LoadingState>
      ) : null}
      {query.status === 'failed' ? (
        <ErrorState
          title="Settings could not load"
          description="This is a problem on our side. Your settings did not change."
          onRetry={() => {
            // The retry button goes away, so focus moves to the title first.
            titleRef.current?.focus();
            onRetry();
          }}
        />
      ) : null}
      {query.status === 'ready' ? (
        <SettingsForm
          key={draft}
          settings={query.settings}
          {...form}
          onDiscard={() => {
            // The button is mounted again too, so focus moves to the title first.
            titleRef.current?.focus();
            setDraft((current) => current + 1);
            form.onDiscard();
          }}
        />
      ) : null}
    </main>
  );
}

function SettingsForm({
  settings,
  errors = {},
  submission,
  onSave,
  onDiscard,
  onCloseShop,
}: Omit<SettingsPageProps, 'query' | 'onRetry'> & { settings: ShopSettings }) {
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
      supportEmail: String(data.get('supportEmail')),
      lowStockAlerts: data.has('lowStockAlerts'),
    });
  };

  return (
    <>
      <form ref={formRef} noValidate onSubmit={submit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2}>
              Shop details
            </CardTitle>
            <CardDescription>Customers see these details in emails and invoices.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Field data-invalid={Boolean(errors.name)}>
              <FieldLabel htmlFor="name">Shop name</FieldLabel>
              <Input id="name" name="name" defaultValue={settings.name} readOnly={pending} />
              {errors.name ? <FieldError>{errors.name}</FieldError> : null}
            </Field>
            <Field data-invalid={Boolean(errors.supportEmail)}>
              <FieldLabel htmlFor="support-email">Support email address</FieldLabel>
              <Input
                id="support-email"
                name="supportEmail"
                type="email"
                defaultValue={settings.supportEmail}
                readOnly={pending}
              />
              {errors.supportEmail ? <FieldError>{errors.supportEmail}</FieldError> : null}
            </Field>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2}>
              Notifications
            </CardTitle>
            <CardDescription>We send these to the support email address.</CardDescription>
          </CardHeader>
          <CardContent>
            <Field orientation="horizontal">
              <FieldContent>
                <FieldTitle id="low-stock-alerts">Low stock alerts</FieldTitle>
                <FieldDescription>One email a day when a product runs low.</FieldDescription>
              </FieldContent>
              <Switch
                name="lowStockAlerts"
                aria-labelledby="low-stock-alerts"
                defaultChecked={settings.lowStockAlerts}
                readOnly={pending}
              />
            </Field>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2}>
              Regional settings
            </CardTitle>
            <CardDescription>Your organization sets these for all shops.</CardDescription>
          </CardHeader>
          <CardContent>
            <DescriptionList orientation="responsive">
              <DescriptionListItem label="Currency">{settings.currency}</DescriptionListItem>
              <DescriptionListItem label="Time zone">{settings.timeZone}</DescriptionListItem>
            </DescriptionList>
          </CardContent>
        </Card>
        {submission === 'failed' ? (
          <Alert tone="critical">
            <AlertTitle>Your changes were not saved</AlertTitle>
            <AlertDescription>Your entries are still here. Save again.</AlertDescription>
          </Alert>
        ) : null}
        <div className="flex items-center justify-end gap-2">
          {/* Stays mounted, so a screen reader announces the result. */}
          <span role="status" className="text-muted-foreground text-sm">
            {submission === 'saved' ? 'Changes saved' : null}
          </span>
          <Button variant="outline" disabled={pending} onClick={onDiscard}>
            Discard changes
          </Button>
          <Button type="submit" disabled={pending} focusableWhenDisabled aria-busy={pending}>
            {pending ? <Spinner aria-hidden="true" /> : null}
            {pending ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </form>
      <Card>
        <CardHeader>
          <CardTitle role="heading" aria-level={2}>
            Close shop
          </CardTitle>
          <CardDescription>
            Customers can no longer visit your shop or place orders.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ConfirmDialog
            variant="destructive"
            title={`Close ${settings.name}?`}
            description="Your shop goes offline at once. You cannot undo this."
            confirmLabel="Close shop"
            onConfirm={onCloseShop}
          >
            <Button variant="outline">Close shop</Button>
          </ConfirmDialog>
        </CardContent>
      </Card>
    </>
  );
}
