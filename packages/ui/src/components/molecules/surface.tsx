import { cva } from 'class-variance-authority';

// Relative: `layout-variants` is closed in the package exports.
import type { PrimitiveProps } from '../../lib/layout-variants.ts';

// A background level with the surface radius, for content that no panel
// component fits. It has no padding: put an Inset inside. Structured content
// (a title, actions, rows) is a Card.
const surfaceVariants = cva('rounded-2xl', {
  variants: {
    level: {
      inset: 'bg-inset',
      surface: 'bg-surface',
      raised: 'bg-surface-raised shadow-control',
    },
    bordered: { true: 'border border-border', false: '' },
  },
  defaultVariants: { level: 'surface', bordered: false },
});

type SurfaceProps = PrimitiveProps & {
  /** `inset` reads below its host, `raised` above it with the control shadow. */
  level?: 'inset' | 'surface' | 'raised';
  /** Adds the hairline border. */
  bordered?: boolean;
};

function Surface({ level, bordered, ...props }: SurfaceProps) {
  return <div data-slot="surface" {...props} className={surfaceVariants({ level, bordered })} />;
}

export { Surface };
export type { SurfaceProps };
