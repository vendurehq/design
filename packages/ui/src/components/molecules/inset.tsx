import { cva } from 'class-variance-authority';

// Relative: `layout-variants` is closed in the package exports.
import { type LayoutSpace, layoutPadding, type PrimitiveProps } from '../../lib/layout-variants.ts';

// The padding around components, from the same scale as the gaps.
const insetVariants = cva('', {
  variants: { padding: layoutPadding },
  defaultVariants: { padding: 'field' },
});

type InsetProps = PrimitiveProps & {
  /** The space on all four sides. */
  padding?: LayoutSpace;
};

function Inset({ padding, ...props }: InsetProps) {
  return <div data-slot="inset" {...props} className={insetVariants({ padding })} />;
}

export { Inset };
export type { InsetProps };
