import { cva } from 'class-variance-authority';

// Relative: `layout-variants` is closed in the package exports.
import { type LayoutSpace, layoutGap, type PrimitiveProps } from '../../lib/layout-variants.ts';

// Equal columns that follow the width of the grid, not of the window, with no
// container query and so no wrapper element. A column is 16rem or more. It is
// also wider than 1/(columns + 1) of the grid, so one column more than
// `columns` never fits. A grid narrower than two columns shows one, as wide as
// the grid. A child can shrink below its content, and long words break.
const gridVariants = cva('grid break-words *:min-w-0', {
  variants: {
    columns: {
      2: 'grid-cols-[repeat(auto-fill,minmax(min(100%,max(16rem,100%/3_+_1px)),1fr))]',
      3: 'grid-cols-[repeat(auto-fill,minmax(min(100%,max(16rem,100%/4_+_1px)),1fr))]',
      4: 'grid-cols-[repeat(auto-fill,minmax(min(100%,max(16rem,100%/5_+_1px)),1fr))]',
    },
    gap: layoutGap,
  },
  defaultVariants: { columns: 2, gap: 'field' },
});

type GridProps = PrimitiveProps & {
  /** The most columns in one row. A narrow grid shows fewer, down to one. */
  columns?: 2 | 3 | 4;
  /** The space between the columns and between the rows. */
  gap?: LayoutSpace;
};

function Grid({ columns, gap, ...props }: GridProps) {
  return <div data-slot="grid" {...props} className={gridVariants({ columns, gap })} />;
}

export { Grid };
export type { GridProps };
