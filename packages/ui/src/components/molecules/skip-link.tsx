'use client';

import { cn } from '@vendure-io/ui/lib/utils';
import type * as React from 'react';
import { useMessages } from '../../lib/format-messages.ts';

interface SkipLinkProps extends React.ComponentProps<'a'> {
  /** The main-content element to focus. Include the leading `#`. */
  href?: `#${string}`;
  /** @default `messages.skipLink.label`, "Skip to main content" */
  children?: React.ReactNode;
}

/**
 * Keyboard-only escape hatch for repeated application chrome. Place it as the
 * first focusable element in the document and point it at `AppShellMain` (whose
 * default id is `main-content`). Native anchor behavior works before React
 * hydrates. A client component, for its text from `FormatProvider`: a server
 * component can still render it.
 */
function SkipLink({ className, href = '#main-content', children, ...props }: SkipLinkProps) {
  const t = useMessages('skipLink');
  return (
    <a
      data-slot="skip-link"
      href={href}
      className={cn(
        'bg-primary text-primary-foreground fixed top-3 start-3 z-[100] -translate-y-20 rounded-md px-3 py-2 text-sm font-medium opacity-0 outline-none transition-[transform,opacity] duration-fast ease-out focus-visible:translate-y-0 focus-visible:opacity-100 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-opacity',
        className,
      )}
      {...props}
    >
      {children !== undefined ? children : t.label}
    </a>
  );
}

export { SkipLink, type SkipLinkProps };
