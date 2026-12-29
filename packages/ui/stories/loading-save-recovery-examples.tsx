import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { LoaderCircleIcon } from 'lucide-react';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '../src/components/atoms/alert.tsx';
import { Button } from '../src/components/atoms/button.tsx';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardRow,
  CardRows,
  CardTitle,
} from '../src/components/atoms/card.tsx';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from '../src/components/atoms/field.tsx';
import { Input } from '../src/components/atoms/input.tsx';
import { NativeSelect, NativeSelectOption } from '../src/components/atoms/native-select.tsx';
import { RefreshIcon, Spinner } from '../src/components/atoms/spinner.tsx';
import { Switch } from '../src/components/atoms/switch.tsx';
import { Textarea } from '../src/components/atoms/textarea.tsx';
import { DateTime } from '../src/components/molecules/date-time.tsx';
import { Money } from '../src/components/molecules/money.tsx';
import { EmptyState } from '../src/components/molecules/state-views/empty-state.tsx';
import { ErrorState } from '../src/components/molecules/state-views/error-state.tsx';
import { LoadingState } from '../src/components/molecules/state-views/loading-state.tsx';
import { SkeletonListRow } from '../src/components/molecules/state-views/skeleton-parts.tsx';

// The examples of the "Patterns/Loading, Save and Recovery" stories. The
// interaction tests render the same components with a server that holds each
// request, so they do not depend on timing.
//
// `defect` breaks one rule on purpose. Only the stories in
// `interaction-regressions.stories.tsx` pass it, to prove that each check fails
// when its rule is broken. Leave these branches out when you copy an example.

// ── simulated server ─────────────────────────────────────────────────────────

export type ServerLatency = '400' | '2000' | '6000' | 'hold';
export type ServerResponse = 'success' | 'failure' | 'empty';

export interface ServerProps {
  /** Time before each response. `hold` waits for "Send response". */
  latency?: ServerLatency;
  response?: ServerResponse;
}

function useSimulatedServer({ latency = '2000', response = 'success' }: ServerProps) {
  const [settings, setSettings] = useState({ latency, response });
  const [received, setReceived] = useState(0);
  const [held, setHeld] = useState<Array<() => void>>([]);
  // The response is read when the server answers, so it can change during a wait.
  const responseRef = useRef(response);

  const request = () =>
    new Promise<'success' | 'empty'>((resolve, reject) => {
      const answer = () => {
        if (responseRef.current === 'failure') reject(new Error('The server rejected the request.'));
        else resolve(responseRef.current);
      };
      setReceived((count) => count + 1);
      if (settings.latency === 'hold') setHeld((current) => [...current, answer]);
      else setTimeout(answer, Number(settings.latency));
    });

  return {
    request,
    received,
    settings,
    waiting: held.length,
    setLatency: (next: ServerLatency) => setSettings((current) => ({ ...current, latency: next })),
    setResponse: (next: ServerResponse) => {
      responseRef.current = next;
      setSettings((current) => ({ ...current, response: next }));
    },
    sendResponse: () => {
      for (const answer of held) answer();
      setHeld([]);
    },
  };
}

function ServerControls({
  server,
  canBeEmpty = false,
}: {
  server: ReturnType<typeof useSimulatedServer>;
  canBeEmpty?: boolean;
}) {
  const id = useId();
  return (
    <fieldset className="bg-muted mb-4 flex flex-wrap items-end gap-3 rounded-xl p-3">
      <legend className="sr-only">Simulated server</legend>
      <Field className="w-auto">
        <FieldLabel htmlFor={`${id}-latency`}>Server latency</FieldLabel>
        <NativeSelect
          id={`${id}-latency`}
          size="sm"
          value={server.settings.latency}
          onChange={(event) => server.setLatency(event.target.value as ServerLatency)}
        >
          <NativeSelectOption value="400">0.4 seconds</NativeSelectOption>
          <NativeSelectOption value="2000">2 seconds</NativeSelectOption>
          <NativeSelectOption value="6000">6 seconds</NativeSelectOption>
          <NativeSelectOption value="hold">Hold the response</NativeSelectOption>
        </NativeSelect>
      </Field>
      <Field className="w-auto">
        <FieldLabel htmlFor={`${id}-response`}>Server response</FieldLabel>
        <NativeSelect
          id={`${id}-response`}
          size="sm"
          value={server.settings.response}
          onChange={(event) => server.setResponse(event.target.value as ServerResponse)}
        >
          <NativeSelectOption value="success">Success</NativeSelectOption>
          <NativeSelectOption value="failure">Failure</NativeSelectOption>
          {canBeEmpty ? <NativeSelectOption value="empty">Empty result</NativeSelectOption> : null}
        </NativeSelect>
      </Field>
      <Button
        variant="outline"
        size="sm"
        disabled={server.waiting === 0}
        onClick={server.sendResponse}
      >
        Send response
      </Button>
      <p className="text-foreground-secondary ms-auto text-xs leading-7">
        Requests received: {server.received}
      </p>
    </fieldset>
  );
}

/** A card title that can take focus when the control that had it goes away. */
function RegionTitle({ ref, children }: { ref: React.Ref<HTMLDivElement>; children: ReactNode }) {
  return (
    <CardTitle ref={ref} role="heading" aria-level={2} tabIndex={-1}>
      {children}
    </CardTitle>
  );
}

// ── first load and cached refresh ────────────────────────────────────────────

const ORDERS = [
  { code: 'V-1042', customer: 'Hayden Zieme', total: 12900 },
  { code: 'V-1041', customer: 'Robin Okafor', total: 4550 },
  { code: 'V-1040', customer: 'Sasha Lindqvist', total: 23800 },
];

type OrdersDefect =
  | 'refresh-clears-rows'
  | 'failed-refresh-is-silent'
  | 'result-steals-focus'
  | 'retry-loses-focus'
  | 'failure-looks-empty';

export function OrdersExample({ defect, ...props }: ServerProps & { defect?: OrdersDefect }) {
  const server = useSimulatedServer(props);
  const [orders, setOrders] = useState<typeof ORDERS>();
  const [confirmedAt, setConfirmedAt] = useState<Date>();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const titleRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    if (defect === 'refresh-clears-rows') setOrders(undefined);
    try {
      const result = await server.request();
      // The alert goes away. Move focus only if it is inside the alert.
      const focusIsLost = alertRef.current?.contains(document.activeElement);
      if ((focusIsLost && defect !== 'retry-loses-focus') || defect === 'result-steals-focus') {
        titleRef.current?.focus();
      }
      setOrders(result === 'empty' ? [] : ORDERS);
      setConfirmedAt(new Date());
      setFailed(false);
    } catch {
      if (defect === 'failure-looks-empty') setOrders([]);
      else if (defect !== 'failed-refresh-is-silent') setFailed(true);
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  };

  // The first load, only on mount. A real app gets this from its query library.
  useEffect(() => {
    load();
  }, []);

  let content: ReactNode;
  if (orders === undefined) {
    content = loading ? (
      <LoadingState loadingLabel="Loading orders…" className="-mb-(--card-gap) gap-0">
        {ORDERS.map((order) => (
          <SkeletonListRow key={order.code} leading="none" meta={false} />
        ))}
      </LoadingState>
    ) : (
      <ErrorState
        size="sm"
        title="Orders could not load"
        description="This is a problem on our side. Try again."
        onRetry={() => {
          titleRef.current?.focus();
          load();
        }}
      />
    );
  } else if (orders.length === 0) {
    content = (
      <EmptyState
        size="sm"
        title="No orders yet"
        description="When customers place orders, they appear here."
      />
    );
  } else {
    content = (
      <CardRows role="list" aria-label="Orders">
        {orders.map((order) => (
          <CardRow key={order.code} role="listitem">
            <span className="font-medium">{order.code}</span>
            <span className="text-muted-foreground flex-1">{order.customer}</span>
            <Money value={order.total} currency="EUR" />
          </CardRow>
        ))}
      </CardRows>
    );
  }

  return (
    <div className="max-w-2xl">
      <ServerControls server={server} canBeEmpty />
      <Card aria-busy={loading}>
        <CardHeader>
          <RegionTitle ref={titleRef}>Recent orders</RegionTitle>
          {/* Stays mounted, so a screen reader announces each change. */}
          <CardDescription role="status" className="min-h-lh">
            {orders && loading ? 'Refreshing orders…' : null}
            {confirmedAt && !loading ? (
              <>
                {failed ? 'Last updated at ' : 'Updated at '}
                <DateTime value={confirmedAt} formatOptions={{ timeStyle: 'medium' }} />
              </>
            ) : null}
          </CardDescription>
          {orders ? (
            <CardAction>
              <Button
                variant="outline"
                size="sm"
                disabled={loading}
                focusableWhenDisabled
                onClick={load}
              >
                <RefreshIcon spinning={loading} />
                Refresh
              </Button>
            </CardAction>
          ) : null}
        </CardHeader>
        {orders && failed ? (
          <CardContent>
            <Alert ref={alertRef} tone="warning">
              <AlertTitle>These orders can be out of date</AlertTitle>
              <AlertDescription>The last refresh failed.</AlertDescription>
              <AlertAction>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={loading}
                  focusableWhenDisabled
                  onClick={load}
                >
                  Try again
                </Button>
              </AlertAction>
            </Alert>
          </CardContent>
        ) : null}
        {content}
      </Card>
    </div>
  );
}

// ── partial failure ──────────────────────────────────────────────────────────

const PAYMENTS = [
  { id: 'pay-2', method: 'Credit card', amount: 10000 },
  { id: 'pay-1', method: 'Gift card', amount: 2900 },
];

/** The order is already there. Only its payments come from the simulated server. */
export function OrderPaymentsExample({
  defect,
  ...props
}: ServerProps & { defect?: 'retry-reloads-page' }) {
  const server = useSimulatedServer(props);
  const noteId = useId();
  const [payments, setPayments] = useState<typeof PAYMENTS>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const titleRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    setFailed(false);
    try {
      const result = await server.request();
      setPayments(result === 'empty' ? [] : PAYMENTS);
    } catch {
      setFailed(true);
    }
  };

  useEffect(() => {
    load();
  }, []);

  let content: ReactNode;
  if (failed) {
    content = (
      <ErrorState
        size="sm"
        title="Payments could not load"
        description="The rest of the order is up to date."
        onRetry={() => {
          titleRef.current?.focus();
          // A new key mounts the order again, which drops the note.
          if (defect === 'retry-reloads-page') setAttempt((current) => current + 1);
          load();
        }}
      />
    );
  } else if (payments === undefined) {
    content = (
      <LoadingState loadingLabel="Loading payments…" className="-mb-(--card-gap) gap-0">
        {PAYMENTS.map((payment) => (
          <SkeletonListRow key={payment.id} leading="none" meta={false} action={false} />
        ))}
      </LoadingState>
    );
  } else if (payments.length === 0) {
    content = (
      <EmptyState size="sm" title="No payments yet" description="This order has no payments." />
    );
  } else {
    content = (
      <CardRows role="list" aria-label="Payments">
        {payments.map((payment) => (
          <CardRow key={payment.id} role="listitem">
            <span className="flex-1">{payment.method}</span>
            <Money value={payment.amount} currency="EUR" />
          </CardRow>
        ))}
      </CardRows>
    );
  }

  return (
    <div className="max-w-2xl">
      <ServerControls server={server} canBeEmpty />
      <div className="flex flex-col gap-4">
        <Card key={attempt}>
          <CardHeader>
            <CardTitle role="heading" aria-level={2}>
              Order V-1042
            </CardTitle>
            <CardDescription>
              Hayden Zieme, <Money value={12900} currency="EUR" />
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Field>
              <FieldLabel htmlFor={noteId}>Internal note</FieldLabel>
              <Textarea id={noteId} placeholder="Only your team sees this note" />
            </Field>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <RegionTitle ref={titleRef}>Payments</RegionTitle>
          </CardHeader>
          {content}
          {/* Stays mounted, so a screen reader announces the result. */}
          <span role="status" className="sr-only">
            {payments && !failed ? 'Payments loaded' : null}
          </span>
        </Card>
      </div>
    </div>
  );
}

// ── reversible edit ──────────────────────────────────────────────────────────

const visibilityText = (visible: boolean) => (visible ? 'visible' : 'hidden');

export function ReversibleEditExample({
  defect,
  ...props
}: ServerProps & { defect?: 'keeps-rejected-value' }) {
  const server = useSimulatedServer(props);
  const titleId = useId();
  const [confirmed, setConfirmed] = useState(true);
  // The value that the user asked for, until the server answers.
  const [requested, setRequested] = useState<boolean | null>(null);
  const [result, setResult] = useState<'saved' | 'failed'>();
  const inFlight = useRef(false);
  const switchRef = useRef<HTMLElement>(null);
  const saving = requested !== null;

  const save = async (next: boolean) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRequested(next);
    setResult(undefined);
    try {
      await server.request();
      setConfirmed(next);
      setResult('saved');
    } catch {
      if (defect === 'keeps-rejected-value') setConfirmed(next);
      setResult('failed');
    } finally {
      // Without a requested value, the switch shows the confirmed one again.
      inFlight.current = false;
      setRequested(null);
    }
  };

  return (
    <div className="max-w-2xl">
      <ServerControls server={server} />
      <Card>
        <CardContent className="flex flex-col gap-4">
          <Field orientation="horizontal">
            <FieldContent>
              <FieldTitle id={titleId}>Show in the shop</FieldTitle>
              <FieldDescription>Customers can find and buy this product.</FieldDescription>
            </FieldContent>
            {/* Stays mounted, so a screen reader announces each change. */}
            <span role="status" className="text-muted-foreground text-xs">
              {saving ? 'Saving…' : result === 'saved' ? 'Saved' : null}
            </span>
            <Switch
              ref={switchRef}
              aria-labelledby={titleId}
              checked={requested ?? confirmed}
              // One write at a time. Read-only keeps the focus and the full color.
              readOnly={saving}
              onCheckedChange={save}
            />
          </Field>
          {result === 'failed' ? (
            <Alert tone="critical">
              <AlertTitle>Your change was not saved</AlertTitle>
              <AlertDescription>
                The product is still {visibilityText(confirmed)} in the shop.
              </AlertDescription>
              <AlertAction>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // The alert goes away, so the focus goes back to the switch.
                    switchRef.current?.focus();
                    save(!confirmed);
                  }}
                >
                  Try again
                </Button>
              </AlertAction>
            </Alert>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

// ── server-confirmed action ──────────────────────────────────────────────────

type ActionDefect =
  | 'invalid-field-not-focused'
  | 'submits-twice'
  | 'early-success'
  | 'failure-drops-draft'
  | 'spinner-ignores-reduced-motion';

export function ConfirmedActionExample({
  defect,
  ...props
}: ServerProps & { defect?: ActionDefect }) {
  const server = useSimulatedServer(props);
  const noteId = useId();
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'invalid' | 'pending' | 'confirmed' | 'failed'>(
    'idle',
  );
  // State alone cannot stop a fast double-click: the second click can come
  // before the render that disables the button.
  const inFlight = useRef(false);
  const noteRef = useRef<HTMLInputElement>(null);
  const pending = state === 'pending';

  const deploy = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current && defect !== 'submits-twice') return;
    if (note.trim() === '') {
      setState('invalid');
      if (defect !== 'invalid-field-not-focused') noteRef.current?.focus();
      return;
    }
    inFlight.current = true;
    setState('pending');
    try {
      await server.request();
      setNote('');
      setState('confirmed');
    } catch {
      if (defect === 'failure-drops-draft') setNote('');
      setState('failed');
    } finally {
      inFlight.current = false;
    }
  };

  return (
    <div className="max-w-2xl">
      <ServerControls server={server} />
      <Card>
        <CardHeader>
          <CardTitle role="heading" aria-level={2}>
            Deploy to production
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form noValidate onSubmit={deploy} className="flex flex-col gap-4">
            <Field data-invalid={state === 'invalid'}>
              <FieldLabel htmlFor={noteId}>Release note</FieldLabel>
              <Input
                ref={noteRef}
                id={noteId}
                value={note}
                // The field keeps the text that was sent until the server answers.
                readOnly={pending}
                onChange={(event) => {
                  setNote(event.target.value);
                  if (state === 'invalid') setState('idle');
                }}
              />
              {state === 'invalid' ? <FieldError>Enter a release note.</FieldError> : null}
            </Field>
            {state === 'failed' ? (
              <Alert tone="critical">
                <AlertTitle>The deployment did not start</AlertTitle>
                <AlertDescription>
                  The server rejected the request. Your release note is still here.
                </AlertDescription>
              </Alert>
            ) : null}
            {state === 'confirmed' || (pending && defect === 'early-success') ? (
              <Alert tone="success">
                <AlertTitle>Deployment started</AlertTitle>
                <AlertDescription>The server confirmed the request.</AlertDescription>
              </Alert>
            ) : null}
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={pending} focusableWhenDisabled aria-busy={pending}>
                {/* Decorative: the status announces the wait. */}
                {pending && defect !== 'spinner-ignores-reduced-motion' ? (
                  <Spinner aria-hidden="true" />
                ) : null}
                {pending && defect === 'spinner-ignores-reduced-motion' ? (
                  <LoaderCircleIcon aria-hidden="true" className="animate-spin" />
                ) : null}
                {pending ? 'Requesting…' : 'Deploy'}
              </Button>
              {/* Stays mounted, so a screen reader announces each change. */}
              <span role="status" className="text-muted-foreground text-sm">
                {pending ? 'Request sent. Waiting for the server to confirm.' : null}
              </span>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── list, detail and Back ────────────────────────────────────────────────────

const ORDER_LIST = Array.from({ length: 8 }, (_, group) =>
  ORDERS.map((order, index) => ({ ...order, code: `V-${1042 - group * 3 - index}` })),
).flat();

const onHashChange = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

/**
 * The URL hash stands in for the router of an app. The orders stay in memory
 * while the detail is open, so Back shows them at once and then refreshes them.
 */
export function OrderNavigationExample({
  defect,
  ...props
}: ServerProps & { defect?: 'return-reloads-list' | 'return-loses-place' }) {
  const server = useSimulatedServer(props);
  const code = useSyncExternalStore(onHashChange, () => location.hash.slice(1));
  const [orders, setOrders] = useState<typeof ORDER_LIST>();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const titleRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // Where the user left the list.
  const left = useRef<{ code: string; scrollTop: number }>(null);
  const open = code !== '';
  const order = orders?.find((candidate) => candidate.code === code);

  const load = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const result = await server.request();
      setOrders(result === 'empty' ? [] : ORDER_LIST);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  };

  // The first load, and a refresh each time that the user returns to the list.
  useEffect(() => {
    if (open && orders) return;
    if (defect === 'return-reloads-list') setOrders(undefined);
    load();
  }, [open]);

  // Before the browser paints, so the list never shows at the wrong place.
  useLayoutEffect(() => {
    if (open) {
      titleRef.current?.focus();
      return;
    }
    const list = listRef.current;
    if (!left.current || !list || defect === 'return-loses-place') return;
    list.scrollTop = left.current.scrollTop;
    const row = list.querySelector<HTMLElement>(`a[href="#${left.current.code}"]`);
    (row ?? titleRef.current)?.focus({ preventScroll: true });
  }, [open]);

  let content: ReactNode;
  if (orders === undefined) {
    content = loading ? (
      <LoadingState loadingLabel="Loading orders…" className="-mb-(--card-gap) gap-0">
        {ORDERS.map((placeholder) => (
          <SkeletonListRow key={placeholder.code} leading="none" meta={false} />
        ))}
      </LoadingState>
    ) : (
      <ErrorState
        size="sm"
        title="Orders could not load"
        description="This is a problem on our side. Try again."
        onRetry={() => {
          titleRef.current?.focus();
          load();
        }}
      />
    );
  } else if (open) {
    content = (
      <CardContent>
        {order ? (
          <p>
            {order.customer}, <Money value={order.total} currency="EUR" />
          </p>
        ) : (
          <p>This order does not exist.</p>
        )}
      </CardContent>
    );
  } else if (orders.length === 0) {
    content = (
      <EmptyState
        size="sm"
        title="No orders yet"
        description="When customers place orders, they appear here."
      />
    );
  } else {
    content = (
      <div ref={listRef} className="max-h-64 overflow-y-auto">
        <CardRows role="list" aria-label="Orders">
          {orders.map((row) => (
            <CardRow key={row.code} role="listitem">
              <a
                href={`#${row.code}`}
                className="font-medium underline"
                onClick={() => {
                  left.current = { code: row.code, scrollTop: listRef.current?.scrollTop ?? 0 };
                }}
              >
                {row.code}
              </a>
              <span className="text-muted-foreground flex-1">{row.customer}</span>
              <Money value={row.total} currency="EUR" />
            </CardRow>
          ))}
        </CardRows>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <ServerControls server={server} canBeEmpty />
      <Card aria-busy={loading}>
        <CardHeader>
          <RegionTitle ref={titleRef}>{open ? `Order ${code}` : 'All orders'}</RegionTitle>
          {/* Stays mounted, so a screen reader announces each change. */}
          <CardDescription role="status" className="min-h-lh">
            {orders && loading ? 'Refreshing orders…' : null}
            {orders && failed && !loading ? 'The refresh failed. These orders can be out of date.' : null}
          </CardDescription>
          {open ? (
            <CardAction>
              <Button variant="outline" size="sm" onClick={() => history.back()}>
                Back
              </Button>
            </CardAction>
          ) : null}
        </CardHeader>
        {content}
      </Card>
    </div>
  );
}
