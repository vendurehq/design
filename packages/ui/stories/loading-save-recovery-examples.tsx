import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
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

export function OrdersExample(props: ServerProps) {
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
    try {
      const result = await server.request();
      // The alert goes away. Move focus only if it is inside the alert.
      if (alertRef.current?.contains(document.activeElement)) titleRef.current?.focus();
      setOrders(result === 'empty' ? [] : ORDERS);
      setConfirmedAt(new Date());
      setFailed(false);
    } catch {
      setFailed(true);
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
export function OrderPaymentsExample(props: ServerProps) {
  const server = useSimulatedServer(props);
  const noteId = useId();
  const [payments, setPayments] = useState<typeof PAYMENTS>();
  const [failed, setFailed] = useState(false);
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
        <Card>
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

export function ReversibleEditExample(props: ServerProps) {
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

export function ConfirmedActionExample(props: ServerProps) {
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
    if (inFlight.current) return;
    if (note.trim() === '') {
      setState('invalid');
      noteRef.current?.focus();
      return;
    }
    inFlight.current = true;
    setState('pending');
    try {
      await server.request();
      setNote('');
      setState('confirmed');
    } catch {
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
            {state === 'confirmed' ? (
              <Alert tone="success">
                <AlertTitle>Deployment started</AlertTitle>
                <AlertDescription>The server confirmed the request.</AlertDescription>
              </Alert>
            ) : null}
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={pending} focusableWhenDisabled aria-busy={pending}>
                {/* Decorative: the status announces the wait. */}
                {pending ? <Spinner aria-hidden="true" /> : null}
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
