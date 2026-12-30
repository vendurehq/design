import { cva } from 'class-variance-authority';
import type { ElementType, HTMLAttributes, Ref } from 'react';

// Relative: `layout-variants` is closed in the package exports.
import type { Unstyled } from '../../lib/layout-variants.ts';

// The type roles for text that no component owns. `as` is required: the look
// (`variant`) and the HTML element are two choices, and only the caller knows
// the heading level. A page title is a PageHeaderTitle, a card title is a
// CardTitle.
const textVariants = cva('break-words', {
  variants: {
    variant: {
      heading: 'text-style-section-title',
      body: 'text-style-body',
      caption: 'text-style-caption',
    },
    subdued: { true: 'text-muted-foreground', false: '' },
  },
  defaultVariants: { variant: 'body', subdued: false },
});

type TextElement = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span' | 'div';

type TextProps = Omit<HTMLAttributes<HTMLElement>, keyof Unstyled> &
  Unstyled & {
    /** The HTML element. */
    as: TextElement;
    /** The type role. */
    variant?: 'heading' | 'body' | 'caption';
    /** Secondary information, in the muted text color. */
    subdued?: boolean;
    ref?: Ref<HTMLElement>;
  };

function Text({ as, variant, subdued, ...props }: TextProps) {
  // The nine tags take every prop above, but their `ref` types differ.
  const Element = as as ElementType;
  return <Element data-slot="text" {...props} className={textVariants({ variant, subdued })} />;
}

export { Text };
export type { TextElement, TextProps };
