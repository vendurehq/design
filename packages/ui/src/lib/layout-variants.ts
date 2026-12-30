import type { ComponentProps } from 'react';

// The scale, variants and props that the layout primitives share. The class
// names are literal strings, so Tailwind finds them. Both maps have the same
// names: a name is one Tailwind step, as a gap and as a padding.
const layoutGap = {
  none: 'gap-0',
  tight: 'gap-1',
  control: 'gap-2',
  item: 'gap-3',
  field: 'gap-4',
  group: 'gap-6',
  section: 'gap-8',
} as const;

const layoutPadding = {
  none: 'p-0',
  tight: 'p-1',
  control: 'p-2',
  item: 'p-3',
  field: 'p-4',
  group: 'p-6',
  section: 'p-8',
} as const satisfies Record<keyof typeof layoutGap, string>;

const layoutAlign = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
} as const;

type LayoutSpace = keyof typeof layoutGap;
type LayoutAlign = keyof typeof layoutAlign;

// `never`, not only `Omit`: TypeScript does not check a spread object for
// extra properties, so the type itself must reject these two.
interface Unstyled {
  className?: never;
  style?: never;
}

/** The attributes of a div without `className` and `style`. */
type PrimitiveProps = Omit<ComponentProps<'div'>, keyof Unstyled> & Unstyled;

/** The props that Stack and Inline share. */
type LayoutProps = PrimitiveProps & {
  /** The space between the children. */
  gap?: LayoutSpace;
  /** The alignment of the children on the cross axis. */
  align?: LayoutAlign;
};

export { layoutAlign, layoutGap, layoutPadding };
export type { LayoutAlign, LayoutProps, LayoutSpace, PrimitiveProps, Unstyled };
