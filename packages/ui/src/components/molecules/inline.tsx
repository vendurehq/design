import { cva } from 'class-variance-authority';

// Relative: `layout-variants` is closed in the package exports.
import { type LayoutProps, layoutAlign, layoutGap } from '../../lib/layout-variants.ts';

// A row of components with one gap from a fixed scale: the row form of Stack,
// with the same limits. `wrap` moves the children that do not fit to the next
// line, with the same gap between the lines.
const inlineVariants = cva('flex flex-row', {
  variants: { gap: layoutGap, align: layoutAlign, wrap: { true: 'flex-wrap', false: '' } },
  defaultVariants: { gap: 'control', align: 'center', wrap: false },
});

interface InlineProps extends LayoutProps {
  /** Lets the children go to more than one line. */
  wrap?: boolean;
}

function Inline({ gap, align, wrap, ...props }: InlineProps) {
  return <div data-slot="inline" {...props} className={inlineVariants({ gap, align, wrap })} />;
}

export { Inline };
export type { InlineProps };
