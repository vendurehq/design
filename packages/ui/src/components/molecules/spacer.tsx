// Relative: `layout-variants` is closed in the package exports.
import type { Unstyled } from '../../lib/layout-variants.ts';

// Takes the free space of a Stack or an Inline, so what follows moves to the
// end. It passes no attribute on: nothing can bring it into the accessibility
// tree.
interface SpacerProps extends Unstyled {
  children?: never;
}

function Spacer(_props: SpacerProps) {
  return <div data-slot="spacer" aria-hidden="true" className="flex-1" />;
}

export { Spacer };
export type { SpacerProps };
