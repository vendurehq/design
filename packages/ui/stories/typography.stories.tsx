import type { Meta, StoryObj } from '@storybook/react';
import { ChevronDownIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { fontFamily } from '../../design-tokens/src/tokens/typography.ts';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbMenu,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../src/components/atoms/breadcrumb.tsx';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../src/components/atoms/table.tsx';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '../src/components/molecules/segmented-control.tsx';

const meta = {
  title: 'Foundations/Typography',
  tags: ['!autodocs'],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

// The stack a browser uses until Inter arrives: the token without Inter.
const beforeInter = fontFamily.sans
  .split(', ')
  .filter((name) => name !== '"Inter Variable"' && name !== '"Inter"')
  .join(', ');

const labels: { text: string; spec: string; className: string; notInInter?: boolean }[] = [
  { text: 'Global settings', spec: '14px regular', className: 'text-sm' },
  { text: 'Products', spec: '14px regular', className: 'text-sm' },
  { text: 'Product variants', spec: '14px medium', className: 'text-sm font-medium' },
  { text: 'Administrators', spec: '14px semibold', className: 'text-style-card-title' },
  { text: 'Order total', spec: '14px bold', className: 'text-sm font-bold' },
  { text: 'Shipping methods', spec: '16px semibold', className: 'text-style-section-title' },
  { text: 'Global settings', spec: '22px semibold', className: 'text-style-page-title' },
  { text: 'Příliš žluťoučký kůň', spec: 'Czech, 14px regular', className: 'text-sm' },
  { text: 'Phương thức thanh toán', spec: 'Vietnamese, 14px medium', className: 'text-sm font-medium' },
  { text: 'Настройки магазина', spec: 'Russian, 14px regular', className: 'text-sm' },
  {
    text: 'Standardversandkategorie für neue Produktvarianten',
    spec: 'German, 14px medium',
    className: 'text-sm font-medium',
  },
  // Inter has no Arabic. The system font draws it in both stages, and may change.
  {
    text: 'الإعدادات العامة',
    spec: 'Arabic (not in Inter), 14px regular',
    className: 'text-sm',
    notInInter: true,
  },
];

const sections = [
  { value: 'global-settings', label: 'Global settings' },
  { value: 'products', label: 'Products' },
  { value: 'shipping-methods', label: 'Shipping methods' },
];

const sampleText = labels.map((label) => label.text).join('');
const px = (value: number) => `${value.toFixed(1)}px`;

/** Loads every Inter file the labels need, so the loaded text is really Inter. */
function useInterLoaded() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let current = true;
    document.fonts.load('400 14px "Inter Variable"', sampleText).then(() => {
      if (current) setLoaded(true);
    });
    return () => {
      current = false;
    };
  }, []);
  return loaded;
}

function ComparisonRow({ text, spec, className, notInInter, loaded }: (typeof labels)[number] & { loaded: boolean }) {
  const before = useRef<HTMLSpanElement>(null);
  const after = useRef<HTMLSpanElement>(null);
  const [widths, setWidths] = useState<{ before: number; after: number }>();
  useEffect(() => {
    if (!loaded || !before.current || !after.current) return;
    setWidths({
      before: before.current.getBoundingClientRect().width,
      after: after.current.getBoundingClientRect().width,
    });
  }, [loaded]);
  return (
    <TableRow data-testid="comparison" data-not-in-inter={notInInter}>
      <TableCell className="text-muted-foreground">{spec}</TableCell>
      <TableCell data-testid="change" className="text-right tabular-nums">
        {widths ? px(Math.abs(widths.after - widths.before)) : null}
      </TableCell>
      <TableCell>
        <span ref={before} data-stage="before" className={className} style={{ fontFamily: beforeInter }}>
          {text}
        </span>
      </TableCell>
      <TableCell>
        <span ref={after} data-stage="after" className={className} style={{ fontFamily: fontFamily.sans }}>
          {text}
        </span>
      </TableCell>
    </TableRow>
  );
}

/** The section menu is the last crumb (16px) on a list page, and before the page name (14px) on a detail page. */
function SectionBreadcrumb({ section: initial, page }: { section: string; page?: string }) {
  const [section, setSection] = useState(initial);
  return (
    <Breadcrumb aria-label={page ? 'Detail page' : 'List page'}>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">Dashboard</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem aria-current={page ? undefined : 'page'}>
          <BreadcrumbMenu
            label="Section"
            options={sections}
            value={section}
            onValueChange={setSection}
            className={page ? undefined : 'text-base'}
          />
        </BreadcrumbItem>
        {page ? (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{page}</BreadcrumbPage>
            </BreadcrumbItem>
          </>
        ) : null}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function FontLoadingPage() {
  const loaded = useInterLoaded();
  const [stage, setStage] = useState('before');
  return (
    <div className="bg-background text-foreground max-w-6xl space-y-8 p-6">
      <header>
        <h1 className="text-style-page-title">Font loading</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl text-sm">
          Until Inter arrives, text shows in an installed font. When a matching font is installed,
          css/fonts scales it to the widths of Inter. Otherwise the browser uses its system font.
          Medium text skips Arial. Switch the stage and watch the arrows.
        </p>
      </header>
      <section className="space-y-4">
        <SegmentedControl aria-label="Stage" value={stage} onValueChange={setStage}>
          <SegmentedControlItem value="before">Before Inter loads</SegmentedControlItem>
          <SegmentedControlItem value="after">Inter loaded</SegmentedControlItem>
        </SegmentedControl>
        <div
          data-testid="demo"
          className="space-y-3 rounded-lg border p-4"
          style={{ fontFamily: stage === 'before' ? beforeInter : fontFamily.sans }}
        >
          <SectionBreadcrumb section="global-settings" />
          <SectionBreadcrumb section="products" page="Linen shirt" />
          <p className="flex items-center gap-2">
            {/* The title role sets the token stack, so the sample font is inherited here. */}
            <span className="text-style-page-title" style={{ fontFamily: 'inherit' }}>
              Global settings
            </span>
            <ChevronDownIcon data-testid="arrow" aria-hidden="true" className="size-4" />
          </p>
        </div>
      </section>
      <section>
        <h2 className="text-style-section-title mb-3">Width of each label</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Text</TableHead>
              <TableHead className="text-right">Change</TableHead>
              <TableHead>Before Inter loads</TableHead>
              <TableHead>Inter loaded</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {labels.map((label) => (
              <ComparisonRow key={label.spec + label.text} {...label} loaded={loaded} />
            ))}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}

/**
 * Compares each label before and after Inter arrives. The first column uses the
 * token stack without Inter, as a browser does on a slow load.
 */
export const FontLoading: Story = {
  render: () => <FontLoadingPage />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rows = canvas.getAllByTestId('comparison');
    await waitFor(() => expect(canvas.getAllByTestId('change')[0]).toHaveTextContent('px'));

    const faces = [...document.fonts].filter((face) => face.family.includes('Inter Fallback'));
    await expect(faces).toHaveLength(4);

    // A face that finds no installed font leaves its text in the system font. With only Arial
    // installed, that is the medium (500) face.
    const hasFallback = faces.some((face) => face.status === 'loaded');
    const inInter = rows.filter((row) => !row.dataset.notInInter);
    await expect(inInter).toHaveLength(labels.length - 1);
    // Chrome on Linux draws the fallback at a whole pixel size and rounds each advance. At 14 to
    // 22px that can hide a wrong `size-adjust`: 106.5% on the semibold face stays within 4%. At
    // 8 times the size the rounding is below 0.5%, so each label is compared there too.
    const widthAt8x = (span: HTMLElement) => {
      const copy = span.cloneNode(true) as HTMLElement;
      copy.style.fontSize = `${Number.parseFloat(getComputedStyle(span).fontSize) * 8}px`;
      span.after(copy);
      const { width } = copy.getBoundingClientRect();
      copy.remove();
      return width;
    };
    for (const row of hasFallback ? inInter : []) {
      const beforeSpan = row.querySelector<HTMLElement>('[data-stage=before]')!;
      const afterSpan = row.querySelector<HTMLElement>('[data-stage=after]')!;
      const before = beforeSpan.getBoundingClientRect();
      const after = afterSpan.getBoundingClientRect();
      await expect(Math.abs(after.width - before.width)).toBeLessThanOrEqual(after.width * 0.04);
      await expect(before.height).toBe(after.height);
      const after8x = widthAt8x(afterSpan);
      await expect(Math.abs(after8x - widthAt8x(beforeSpan))).toBeLessThanOrEqual(after8x * 0.04);
    }

    // The switch changes the font of the sample, and the arrows stay in place. An arrow may move
    // as much as a label may change: 4% of its distance from the start of the line, plus 1px
    // for rounding. Because of the whole pixel sizes, no `size-adjust` fits every size: at 22px
    // semibold the fallback is 3.5% narrower or 3% wider than Inter, and the arrow after
    // "Global settings" moves 5px.
    const demo = canvas.getByTestId('demo');
    const arrows = [
      ...canvas.getAllByRole('button', { name: /Section/ }).map((menu) => menu.lastElementChild!),
      canvas.getByTestId('arrow'),
    ];
    const before = arrows.map((arrow) => arrow.getBoundingClientRect().x);
    await userEvent.click(canvas.getByRole('radio', { name: 'Inter loaded' }));
    await waitFor(() => expect(getComputedStyle(demo).fontFamily).toContain('Inter Variable'));
    for (const [index, arrow] of hasFallback ? arrows.entries() : []) {
      const { x } = arrow.getBoundingClientRect();
      const distance = x - arrow.closest('ol, p')!.getBoundingClientRect().x;
      await expect(Math.abs(x - before[index]!)).toBeLessThanOrEqual(distance * 0.04 + 1);
    }
    await userEvent.click(canvas.getByRole('radio', { name: 'Before Inter loads' }));
    await waitFor(() => expect(getComputedStyle(demo).fontFamily).not.toContain('Inter Variable'));
  },
};
