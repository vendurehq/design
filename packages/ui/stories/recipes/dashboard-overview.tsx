import { Button } from '@vendure-io/ui/components/atoms/button';
import {
  Card,
  CardHeader,
  CardRow,
  CardRows,
  CardTitle,
} from '@vendure-io/ui/components/atoms/card';
import {
  ActionNeeded,
  type ActionNeededItem,
} from '@vendure-io/ui/components/molecules/action-needed';
import { Money } from '@vendure-io/ui/components/molecules/money';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@vendure-io/ui/components/molecules/page-header';
import { StatCard } from '@vendure-io/ui/components/molecules/stat-card';
import { EmptyState } from '@vendure-io/ui/components/molecules/state-views/empty-state';
import { ErrorState } from '@vendure-io/ui/components/molecules/state-views/error-state';
import { LoadingState } from '@vendure-io/ui/components/molecules/state-views/loading-state';
import { SkeletonListRow } from '@vendure-io/ui/components/molecules/state-views/skeleton-parts';
import { CircleCheckIcon, ShoppingCartIcon } from 'lucide-react';
import { type ReactNode, useRef } from 'react';

export interface Metrics {
  /** Minor units (cents). */
  revenue: number;
  revenueChange: number;
  orders: number;
  ordersChange: number;
  /** Percent. */
  refundRate: number;
  /** Percentage points. */
  refundRateChange: number;
}

export interface RecentOrder {
  code: string;
  customer: string;
  /** Minor units (cents). */
  total: number;
}

/** Each region has its own request, so one failure does not hide the others. */
export type Region<T> =
  | { status: 'loading' }
  | { status: 'failed'; onRetry: () => void }
  | { status: 'ready'; data: T };

export interface OverviewPageProps {
  metrics: Region<Metrics>;
  orders: Region<RecentOrder[]>;
  findings: Region<ActionNeededItem[]>;
}

const COMPARISON = 'vs. previous 30 days';

export function OverviewPage({ metrics, orders, findings }: OverviewPageProps) {
  return (
    <main className="space-y-6">
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderTitle>Overview</PageHeaderTitle>
          <PageHeaderDescription>Your shop in the last 30 days.</PageHeaderDescription>
        </PageHeaderContent>
        <PageHeaderActions>
          <Button render={<a href="/products/new" />}>Create product</Button>
        </PageHeaderActions>
      </PageHeader>
      <KeyMetrics metrics={metrics} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <RegionCard
          title="Recent orders"
          region={orders}
          failure="Orders could not load"
          loadingLabel="Loading orders…"
        >
          {(data) =>
            data.length === 0 ? (
              <EmptyState
                size="sm"
                icon={<ShoppingCartIcon />}
                title="No orders yet"
                description="When customers place orders, they appear here."
              />
            ) : (
              <CardRows role="list" aria-label="Recent orders">
                {data.map((order) => (
                  <CardRow key={order.code} role="listitem">
                    <span className="font-medium">{order.code}</span>
                    <span className="text-muted-foreground min-w-0 flex-1 truncate">
                      {order.customer}
                    </span>
                    <Money value={order.total} currency="EUR" />
                  </CardRow>
                ))}
              </CardRows>
            )
          }
        </RegionCard>
        <RegionCard
          title="Needs attention"
          region={findings}
          failure="Alerts could not load"
          loadingLabel="Loading alerts…"
          // ActionNeeded brings its own card header.
          hasOwnHeader={(data) => data.length > 0}
        >
          {(data) =>
            data.length === 0 ? (
              <EmptyState
                size="sm"
                icon={<CircleCheckIcon />}
                title="Nothing needs attention"
                description="Problems with your shop appear here."
              />
            ) : (
              <ActionNeeded title="Needs attention" items={data} />
            )
          }
        </RegionCard>
      </div>
    </main>
  );
}

function KeyMetrics({ metrics }: Pick<OverviewPageProps, 'metrics'>) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Without data the cards keep their labels and draw a skeleton for each value.
  const data = metrics.status === 'ready' ? metrics.data : undefined;

  return (
    <section aria-labelledby="key-metrics" className="space-y-4">
      <h2 id="key-metrics" ref={headingRef} tabIndex={-1} className="text-style-section-title">
        Key metrics
      </h2>
      {metrics.status === 'failed' ? (
        <Card>
          <ErrorState
            size="sm"
            title="Metrics could not load"
            description="The rest of this page is up to date."
            onRetry={() => {
              // The retry button goes away, so focus moves to the heading first.
              headingRef.current?.focus();
              metrics.onRetry();
            }}
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard
            label="Revenue"
            value={data ? <Money value={data.revenue} currency="EUR" /> : undefined}
            delta={{ value: data?.revenueChange }}
            description={COMPARISON}
          />
          <StatCard
            label="Orders"
            value={data?.orders}
            delta={{ value: data?.ordersChange }}
            description={COMPARISON}
          />
          <StatCard
            label="Refund rate"
            value={data ? `${data.refundRate}%` : undefined}
            delta={{ value: data?.refundRateChange, unit: ' pp', goodWhen: 'down' }}
            description={COMPARISON}
          />
        </div>
      )}
    </section>
  );
}

function RegionCard<T>({
  title,
  region,
  failure,
  loadingLabel,
  hasOwnHeader,
  children,
}: {
  title: string;
  region: Region<T>;
  failure: string;
  loadingLabel: string;
  hasOwnHeader?: (data: T) => boolean;
  children: (data: T) => ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  return (
    <Card ref={cardRef} role="region" aria-label={title} tabIndex={-1}>
      {region.status === 'ready' && hasOwnHeader?.(region.data) ? null : (
        <CardHeader>
          <CardTitle role="heading" aria-level={2}>
            {title}
          </CardTitle>
        </CardHeader>
      )}
      {region.status === 'loading' ? (
        <LoadingState loadingLabel={loadingLabel} className="-mb-(--card-gap) gap-0">
          <SkeletonListRow leading="none" meta={false} action={false} />
          <SkeletonListRow leading="none" meta={false} action={false} />
          <SkeletonListRow leading="none" meta={false} action={false} />
        </LoadingState>
      ) : null}
      {region.status === 'failed' ? (
        <ErrorState
          size="sm"
          title={failure}
          description="The rest of this page is up to date."
          onRetry={() => {
            // The retry button goes away, so focus moves to the card, which stays in each state.
            cardRef.current?.focus();
            region.onRetry();
          }}
        />
      ) : null}
      {region.status === 'ready' ? children(region.data) : null}
    </Card>
  );
}
