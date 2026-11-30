'use client';

import { Button } from '@vendure-io/ui/components/atoms/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@vendure-io/ui/components/atoms/empty';
import { ErrorIllustration } from '@vendure-io/ui/components/molecules/illustrations/error';
import { cn } from '@vendure-io/ui/lib/utils';
import { TriangleAlertIcon } from 'lucide-react';
import { warnDeprecated } from '../../../lib/deprecated.ts';
import { useMessages } from '../../../lib/format-messages.ts';

// `title` is redefined as `ReactNode`, so drop the native string `title` attr.
export interface ErrorStateProps extends Omit<React.ComponentProps<typeof Empty>, 'title'> {
  /**
   * Leading icon, drawn bare like EmptyState's: 28px and a light stroke, in
   * the `text-destructive-text` tone. Defaults to an alert triangle. In a
   * `sm` state only an explicit icon renders. Ignored once
   * `illustration` renders (see below).
   */
  icon?: React.ReactNode;
  /**
   * Illustration rendered above the title, in place of `icon`. Defaults to
   * `ErrorIllustration`. Pass a different illustration (e.g. `NotFoundIllustration`
   * for a 404), or `illustration={null}` to fall back to `icon`.
   */
  illustration?: React.ReactNode | null;
  /**
   * The headline.
   * @default `messages.errorState.title`, "Something went wrong"
   */
  title?: React.ReactNode;
  /** Optional supporting copy. */
  description?: React.ReactNode;
  /** When provided, renders a "Try again" button that calls this handler. */
  onRetry?: () => void;
  /**
   * Label for the retry button.
   * @default `messages.errorState.retry`, "Try again"
   */
  retryLabel?: React.ReactNode;
  /** Extra actions (e.g. a not-found "Go back" link) rendered beside retry. */
  children?: React.ReactNode;
  /**
   * Draw a dashed box around the state. Defaults to `false`: the state sits
   * bare in its region, like EmptyState. Set `true` for a slot that needs a
   * visible outline.
   */
  bordered?: boolean;
  /**
   * `sm` drops the illustration and tightens the spacing, for a small
   * panel or side column where the full state is too tall. An explicit `icon`
   * sits above a 14px title. Keep it to a title, a
   * description and at most one action. Defaults to `default`.
   * `compact` is deprecated: use `sm`. It is removed in 4.0.
   */
  size?: 'default' | 'sm' | 'compact';
}

/**
 * The one canonical error presentation: a centered state that carries semantics
 * no atom has — `role="alert"`, a destructive-tinted icon (or illustration),
 * and an optional retry CTA. Same anatomy as `EmptyState` so failed and empty
 * states line up.
 */
function ErrorState({
  icon,
  illustration,
  title,
  description,
  onRetry,
  retryLabel,
  children,
  bordered = false,
  size: sizeProp = 'default',
  className,
  ...props
}: ErrorStateProps) {
  const t = useMessages('errorState');
  if (sizeProp === 'compact') warnDeprecated('ErrorState', 'size="compact"', 'size="sm"');
  const size = sizeProp === 'compact' ? 'sm' : sizeProp;
  const small = size === 'sm';
  // Precedence: an explicit `illustration` (including `null`, to opt out)
  // always wins; otherwise an explicit `icon` (including `null`) keeps
  // rendering exactly as before. Only when neither is touched does the
  // default illustration replace the default triangle icon.
  const resolvedIllustration = small ? null : illustration !== undefined ? (
    illustration
  ) : icon === undefined ? (
    <ErrorIllustration />
  ) : null;
  // A small state draws only an explicit icon: the default triangle stays
  // off, so a small error in a small panel keeps to its text and retry.
  const resolvedIcon = small ? icon : icon === undefined ? <TriangleAlertIcon /> : icon;

  return (
    <Empty
      role="alert"
      data-slot="error-state"
      data-size={size}
      className={cn(
        // Unbordered clears the atom's dashed style, so a border the consumer
        // adds through `className` is solid.
        bordered ? 'border' : 'rounded-none border-solid',
        small && 'gap-3 p-6 py-10',
        className,
      )}
      {...props}
    >
      <EmptyHeader className={cn(small && 'gap-1')}>
        {resolvedIllustration ? (
          <EmptyMedia>{resolvedIllustration}</EmptyMedia>
        ) : resolvedIcon ? (
          // 20px from the icon to the title in the default size.
          <EmptyMedia
            variant="bare"
            className={cn('text-destructive-text opacity-100', !small && 'mb-3')}
          >
            {resolvedIcon}
          </EmptyMedia>
        ) : null}
        <EmptyTitle className={cn(small && 'text-style-card-title')}>
          {title !== undefined ? title : t.title}
        </EmptyTitle>
        {description ? (
          <EmptyDescription className={cn(small && 'text-sm')}>{description}</EmptyDescription>
        ) : null}
      </EmptyHeader>
      {onRetry || children ? (
        <EmptyContent className={cn(small && 'gap-2')}>
          {onRetry ? (
            <Button variant="outline" size="sm" onClick={onRetry}>
              {retryLabel !== undefined ? retryLabel : t.retry}
            </Button>
          ) : null}
          {children}
        </EmptyContent>
      ) : null}
    </Empty>
  );
}

export { ErrorState };
