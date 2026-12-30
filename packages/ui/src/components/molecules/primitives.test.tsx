import { describe, expect, test } from 'bun:test';
import type { ComponentProps, ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { Grid } from './grid.tsx';
import { Inline } from './inline.tsx';
import { Inset } from './inset.tsx';
import { Spacer } from './spacer.tsx';
import { Stack, type StackProps } from './stack.tsx';
import { Surface } from './surface.tsx';
import { Text } from './text.tsx';

const html = (node: ReactElement) => renderToStaticMarkup(node);

const steps = [
  ['none', '0'],
  ['tight', '1'],
  ['control', '2'],
  ['item', '3'],
  ['field', '4'],
  ['group', '6'],
  ['section', '8'],
] as const;

const alignments: StackProps['align'][] = ['start', 'center', 'end', 'stretch'];

const gridColumns = (share: number) =>
  `grid-cols-[repeat(auto-fill,minmax(min(100%,max(16rem,100%/${share}_+_1px)),1fr))]`;

test.each(steps)('%s is step %s for every gap and padding', (name, step) => {
  const gap = new RegExp(`\\bgap-${step}\\b`);
  expect(html(<Stack gap={name} />)).toMatch(gap);
  expect(html(<Inline gap={name} />)).toMatch(gap);
  expect(html(<Grid gap={name} />)).toMatch(gap);
  expect(html(<Inset padding={name} />)).toContain(`class="p-${step}"`);
});

describe.each([
  ['Stack', Stack, 'stack', 'flex flex-col gap-4 items-stretch'],
  ['Inline', Inline, 'inline', 'flex flex-row gap-2 items-center'],
  ['Grid', Grid, 'grid', `grid break-words *:min-w-0 ${gridColumns(3)} gap-4`],
  ['Inset', Inset, 'inset', 'p-4'],
  ['Surface', Surface, 'surface', 'rounded-2xl bg-surface'],
] as const)('%s', (_name, Primitive, slot, defaults) => {
  test('renders one div with its defaults', () => {
    expect(html(<Primitive />)).toBe(`<div data-slot="${slot}" class="${defaults}"></div>`);
  });

  test('keeps the order of the children and adds no wrapper', () => {
    const markup = html(
      <Primitive>
        <span>one</span>
        {false}
        <span>two</span>
        <span>three</span>
      </Primitive>,
    );

    expect(markup).toContain('"><span>one</span><span>two</span><span>three</span></div>');
  });

  test('passes other div attributes on', () => {
    const markup = html(<Primitive id="actions" role="group" aria-label="Actions" />);

    expect(markup).toContain('id="actions"');
    expect(markup).toContain('role="group"');
    expect(markup).toContain('aria-label="Actions"');
  });
});

describe.each([
  ['Stack', Stack],
  ['Inline', Inline],
] as const)('%s alignment', (_name, Layout) => {
  test.each(alignments)('%s', (align) => {
    expect(html(<Layout align={align} />)).toContain(`items-${align}`);
  });
});

test('only a wrapping Inline wraps', () => {
  expect(html(<Inline />)).not.toContain('flex-wrap');
  expect(html(<Inline wrap={false} />)).not.toContain('flex-wrap');
  expect(html(<Inline wrap />)).toContain('flex-wrap');
});

test.each([
  [2, 3],
  [3, 4],
  [4, 5],
] as const)('a Grid of %s columns never fits %s', (columns, share) => {
  expect(html(<Grid columns={columns} />)).toContain(gridColumns(share));
});

test('a Spacer fills the free space, hidden from assistive technology', () => {
  expect(html(<Spacer />)).toBe('<div data-slot="spacer" aria-hidden="true" class="flex-1"></div>');
});

describe('Text', () => {
  test.each([
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'p',
    'span',
    'div',
  ] as const)('renders as %s', (as) => {
    expect(html(<Text as={as}>Orders</Text>)).toBe(
      `<${as} data-slot="text" class="break-words text-style-body">Orders</${as}>`,
    );
  });

  test.each([
    ['heading', 'text-style-section-title'],
    ['body', 'text-style-body'],
    ['caption', 'text-style-caption'],
  ] as const)('%s takes %s and leaves the element alone', (variant, role) => {
    const markup = html(<Text as="p" variant={variant} />);

    expect(markup).toStartWith('<p ');
    expect(markup).toContain(role);
    expect(markup).not.toContain('text-muted-foreground');
  });

  test('subdued text takes the muted color', () => {
    expect(html(<Text as="span" subdued />)).toContain('text-muted-foreground');
  });
});

test.each([
  ['inset', 'bg-inset'],
  ['surface', 'bg-surface'],
  ['raised', 'bg-surface-raised shadow-control'],
] as const)('a %s Surface takes %s', (level, utilities) => {
  expect(html(<Surface level={level} />)).toContain(`class="rounded-2xl ${utilities}"`);
});

test('a bordered Surface takes the hairline border', () => {
  expect(html(<Surface bordered />)).toContain('border border-border');
});

// `check-types` checks these: each `@ts-expect-error` fails if the line compiles.
describe('invalid props', () => {
  const divProps: ComponentProps<'div'> = { className: 'gap-7' };
  const withClassName = { className: 'gap-7' };
  const withStyle = { style: { gap: 28 } };

  test('no primitive takes className or style, also not from a spread', () => {
    const invalid = () => [
      // @ts-expect-error no className
      <Stack key="1" className="gap-7" />,
      // @ts-expect-error no style
      <Stack key="2" style={{ gap: 28 }} />,
      // @ts-expect-error a spread cannot add className
      <Stack key="3" {...withClassName} />,
      // @ts-expect-error a spread cannot add style
      <Stack key="4" {...withStyle} />,
      // @ts-expect-error no className
      <Inline key="5" className="gap-7" />,
      // @ts-expect-error no style
      <Inline key="6" style={{ gap: 28 }} />,
      // @ts-expect-error a spread cannot add className
      <Inline key="7" {...withClassName} />,
      // @ts-expect-error a spread cannot add style
      <Inline key="8" {...withStyle} />,
      // @ts-expect-error no className
      <Grid key="9" className="grid-cols-7" />,
      // @ts-expect-error no style
      <Grid key="10" style={{ gap: 28 }} />,
      // @ts-expect-error a spread cannot add className
      <Grid key="11" {...withClassName} />,
      // @ts-expect-error a spread cannot add style
      <Grid key="12" {...withStyle} />,
      // @ts-expect-error no className
      <Spacer key="13" className="grow-0" />,
      // @ts-expect-error no style
      <Spacer key="14" style={{ flexGrow: 0 }} />,
      // @ts-expect-error a spread cannot add className
      <Spacer key="15" {...withClassName} />,
      // @ts-expect-error a spread cannot add style
      <Spacer key="16" {...withStyle} />,
      // @ts-expect-error no className
      <Inset key="17" className="p-7" />,
      // @ts-expect-error no style
      <Inset key="18" style={{ padding: 28 }} />,
      // @ts-expect-error a spread cannot add className
      <Inset key="19" {...withClassName} />,
      // @ts-expect-error a spread cannot add style
      <Inset key="20" {...withStyle} />,
      // @ts-expect-error no className
      <Text key="21" as="p" className="text-lg" />,
      // @ts-expect-error no style
      <Text key="22" as="p" style={{ fontSize: 28 }} />,
      // @ts-expect-error a spread cannot add className
      <Text key="23" as="p" {...withClassName} />,
      // @ts-expect-error a spread cannot add style
      <Text key="24" as="p" {...withStyle} />,
      // @ts-expect-error no className
      <Surface key="25" className="p-4" />,
      // @ts-expect-error no style
      <Surface key="26" style={{ padding: 28 }} />,
      // @ts-expect-error a spread cannot add className
      <Surface key="27" {...withClassName} />,
      // @ts-expect-error a spread cannot add style
      <Surface key="28" {...withStyle} />,
      // @ts-expect-error div props carry className and style
      <Inline key="29" {...divProps} />,
    ];

    expect(invalid).toBeFunction();
  });

  test('no value outside the scales, and no prop of another primitive', () => {
    const withGap = { gap: '7px' };
    const invalid = () => [
      // @ts-expect-error gap takes a name from the scale
      <Stack key="1" gap="7" />,
      // @ts-expect-error gap takes no number
      <Inline key="2" gap={4} />,
      // @ts-expect-error alignment has no baseline
      <Inline key="3" align="baseline" />,
      // @ts-expect-error only Inline wraps
      <Stack key="4" wrap />,
      // @ts-expect-error a spread cannot override the gap
      <Stack key="5" gap="field" {...withGap} />,
      // @ts-expect-error a Grid has 2 to 4 columns
      <Grid key="6" columns={5} />,
      // @ts-expect-error a Spacer takes no children
      <Spacer key="7">text</Spacer>,
      // @ts-expect-error a Spacer stays hidden
      <Spacer key="8" role="separator" />,
      // @ts-expect-error padding takes a name from the scale
      <Inset key="9" padding={7} />,
      // @ts-expect-error the element is required
      <Text key="10">Orders</Text>,
      // @ts-expect-error no other element
      <Text key="11" as="label" />,
      // @ts-expect-error no other type role
      <Text key="12" as="h1" variant="display" />,
      // @ts-expect-error no other level
      <Surface key="13" level="overlay" />,
      // @ts-expect-error padding comes from an Inset
      <Surface key="14" padding="field" />,
    ];

    expect(invalid).toBeFunction();
  });
});
