import { EllipsisIcon, LockIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '../src/components/atoms/badge.tsx';
import { Button } from '../src/components/atoms/button.tsx';
import { Card, CardTable } from '../src/components/atoms/card.tsx';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../src/components/atoms/table.tsx';
import { SecretValue } from '../src/components/molecules/secret-value.tsx';

// Shared by the SecretValue stories and their interaction checks: a table of
// environment variables, as a host app shows them.

export interface Variable {
  key: string;
  /** `null`: a secret that nobody can read back. */
  value: string | null;
  usedBy: string;
  updated: string;
  badge?: string;
}

export const DATABASE_URL =
  'postgres://shop_app:correct-horse-battery@db-primary.eu-central.mirabel.internal:5432/shop?sslmode=verify-full&pool=20';

export const VARIABLES: Variable[] = [
  {
    key: 'API_URL',
    value: 'https://api.mirabel-ceramics.example/shop-api',
    usedBy: 'Build & Runtime',
    updated: '12 minutes ago',
  },
  { key: 'DATABASE_URL', value: DATABASE_URL, usedBy: 'Runtime only', updated: '3 hours ago' },
  {
    key: 'JWT_PUBLIC_KEY',
    value:
      '-----BEGIN PUBLIC KEY-----\nMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEexample0mirabel0ceramics0key\nexample0only0not0a0real0key0example0only0not0a0real0key==\n-----END PUBLIC KEY-----',
    usedBy: 'Runtime only',
    updated: '2 days ago',
  },
  { key: 'LOG_LEVEL', value: 'info', usedBy: 'Runtime only', updated: '2 days ago' },
  { key: 'PAYMENT_WEBHOOK_SECRET', value: null, usedBy: 'Runtime only', updated: '5 days ago' },
  {
    key: 'STOREFRONT_TOKEN',
    value: 'example-7c1e4b90d2f84a6f9be35d21c8a07f64',
    usedBy: 'Build & Runtime',
    updated: '3 weeks ago',
  },
  {
    key: 'VENDURE_LICENSE_KEY',
    value: 'example-license-mirabel-ceramics-2026',
    usedBy: 'Runtime only',
    updated: '2 months ago',
    badge: 'Vendure Platform',
  },
  { key: 'WORKER_CONCURRENCY', value: '8', usedBy: 'Runtime only', updated: '2 months ago' },
];

export const LOADS = {
  typical: { label: 'Typical load (400 ms)', ms: 400 },
  fast: { label: 'Fast (50 ms)', ms: 50 },
  slow: { label: 'Slow (1.5 s)', ms: 1500 },
  never: { label: 'Never settles', ms: Number.POSITIVE_INFINITY },
  fails: { label: 'Fails', ms: 600 },
} as const;
export type Load = keyof typeof LOADS;

/** The server returns a value only on request. */
export const load = (value: string, kind: Load) => () =>
  new Promise<string>((resolve, reject) => {
    if (kind === 'never') return;
    setTimeout(
      () => (kind === 'fails' ? reject(new Error('Forbidden')) : resolve(value)),
      LOADS[kind].ms,
    );
  });

export const showName = (key: string) => `Show the value of ${key}`;
export const hideName = (key: string) => `Hide the value of ${key}`;
export const copyName = (key: string) => `Copy the value of ${key}`;

function Value({ variable: { key, value }, loads }: { variable: Variable; loads: Load }) {
  if (value === null) {
    return (
      <span className="text-muted-foreground inline-flex items-center gap-1.5">
        Secret
        <LockIcon aria-hidden className="size-3.5" />
      </span>
    );
  }
  return (
    <SecretValue
      data-testid={key}
      loadValue={load(value, loads)}
      showLabel={showName(key)}
      hideLabel={hideName(key)}
      copyLabel={copyName(key)}
      valueLabel={`Value of ${key}`}
    />
  );
}

function Actions({ name }: { name: string }) {
  return (
    <TableCell className="w-12 text-end">
      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${name}`}>
        <EllipsisIcon />
      </Button>
    </TableCell>
  );
}

function Key({ name, badge }: { name: string; badge?: string }) {
  return (
    <span className="flex h-6 w-max min-w-40 items-center gap-2">
      <span className="text-style-code font-medium">{name}</span>
      {badge ? <Badge className="shrink-0">{badge}</Badge> : null}
    </span>
  );
}

/**
 * The variables in a card. `wide` has a column per field; `narrow` puts the
 * value on its own line under the key, as a host app does below 960px.
 */
export function VariablesTable({
  variables = VARIABLES,
  layout = 'wide',
  loads = 'typical',
  className,
  testId,
}: {
  variables?: Variable[];
  layout?: 'wide' | 'narrow';
  loads?: Load;
  className?: string;
  testId?: string;
}) {
  if (layout === 'narrow') {
    return (
      <Card className={className} data-testid={testId}>
        <CardTable>
          <Table>
            <TableBody>
              {variables.map((variable) => (
                <TableRow key={variable.key} className="[&>td]:align-top">
                  <TableCell className="w-full">
                    <div className="flex flex-col items-start gap-1.5 py-1">
                      <Key name={variable.key} badge={variable.badge} />
                      <span className="flex h-6 items-center">
                        <Value variable={variable} loads={loads} />
                      </span>
                      <span className="text-foreground-secondary text-xs">
                        {variable.usedBy} · Updated {variable.updated}
                      </span>
                    </div>
                  </TableCell>
                  <Actions name={variable.key} />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardTable>
      </Card>
    );
  }
  return (
    <Card className={className} data-testid={testId}>
      <CardTable>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pe-6">Key</TableHead>
              <TableHead className="w-full">Value</TableHead>
              <TableHead>
                <span className="inline-block w-36">Used by</span>
              </TableHead>
              <TableHead>
                <span className="inline-block w-32">Updated</span>
              </TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {variables.map((variable) => (
              <TableRow key={variable.key}>
                <TableCell className="pe-6">
                  <Key name={variable.key} badge={variable.badge} />
                </TableCell>
                <TableCell>
                  <Value variable={variable} loads={loads} />
                </TableCell>
                <TableCell className="text-foreground-secondary">{variable.usedBy}</TableCell>
                <TableCell className="text-foreground-secondary">{variable.updated}</TableCell>
                <Actions name={variable.key} />
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardTable>
    </Card>
  );
}

export type Theme = 'light' | 'dark';

/** Renders the children once in light and once in dark, one above the other. */
export function LightAndDark({ children }: { children: (theme: Theme) => ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      {(['light', 'dark'] as const).map((theme) => (
        <div key={theme} className={theme === 'dark' ? 'dark' : undefined} data-theme-frame={theme}>
          <div className="bg-background text-foreground flex flex-col gap-4 rounded-lg border p-6">
            <p className="text-sm font-medium">{theme === 'dark' ? 'Dark' : 'Light'}</p>
            {children(theme)}
          </div>
        </div>
      ))}
    </div>
  );
}
