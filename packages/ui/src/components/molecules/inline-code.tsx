import { cn } from '@vendure-io/ui/lib/utils';
import type * as React from 'react';

/**
 * Code in running text: a prop, a flag, a package name, a file path. The
 * `code-inline` fill tints the host surface, so the code stays a step apart
 * from the page, a card, or an inset well. The text is `text-foreground`, so it
 * keeps full contrast inside a `text-muted-foreground` paragraph.
 *
 * Multi-line code uses `CodeBlock`. A value the user copies elsewhere uses
 * `CopyableText` or `IdChip`. A keystroke uses `Kbd`.
 *
 * Code reads left to right in a right-to-left page too, so a flag such as
 * `--watch` keeps its dashes in front. Pass `dir` to override.
 */
function InlineCode({ className, ...props }: React.ComponentProps<'code'>) {
  return (
    <code
      data-slot="inline-code"
      dir="ltr"
      className={cn(
        'bg-code-inline border-code-inline-border text-foreground wrap-anywhere rounded border px-1 py-px font-mono',
        className,
      )}
      {...props}
    />
  );
}

export { InlineCode };
