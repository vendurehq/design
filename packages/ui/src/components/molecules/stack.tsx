import { cva } from 'class-variance-authority';

// Relative: `layout-variants` is closed in the package exports.
import { type LayoutProps, layoutAlign, layoutGap } from '../../lib/layout-variants.ts';

// A column of components with one gap from a fixed scale. It takes no
// `className` or `style`: a layout that needs more than a gap and an alignment
// is not a Stack. A component with its own spacing (FieldGroup, Card,
// PageHeader) keeps it.
const stackVariants = cva('flex flex-col', {
  variants: { gap: layoutGap, align: layoutAlign },
  defaultVariants: { gap: 'field', align: 'stretch' },
});

type StackProps = LayoutProps;

function Stack({ gap, align, ...props }: StackProps) {
  return <div data-slot="stack" {...props} className={stackVariants({ gap, align })} />;
}

export { Stack };
export type { StackProps };
