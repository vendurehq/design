import type { Meta, StoryObj } from '@storybook/react';
import { flexRender } from '@tanstack/react-table';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';
import { TableCell, TableRow } from '../src/components/atoms/table.tsx';
import type { DataTableProps } from '../src/components/molecules/data-table/data-table.tsx';
import { afterEffects } from './after-effects.ts';
import {
  type CatalogProduct,
  CatalogTable,
  catalogColumns,
  catalogProducts,
} from './data-table-performance-fixture.tsx';
import { PIXEL_TOLERANCE } from './pixel.ts';

// The layout work of a populated DataTable: what its first render costs, and
// that its columns stay lined up when the rows, the columns or the width
// change. The checks count renders and style writes. They do not check a time:
// a time depends on the machine.

const meta = {
  title: 'Molecules/DataTable/Performance',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const rows = catalogProducts(25);
const OVERFLOW_VARIABLES = ['--table-overflow-start', '--table-overflow-end'];

/** The boxes of the cells and of their first elements. */
function geometry(root: Element): string[] {
  return [...root.querySelectorAll('th, td, th > :first-child, td > :first-child')].map((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return [x, y, width, height].map((value) => value.toFixed(1)).join(' ');
  });
}

interface FirstRender {
  cellRenders: number;
  /** The overflow values written to the table's container, in order. */
  overflowWrites: string[];
  /** The geometry in the commit of the first render, before the first paint. */
  committed: string[];
}

/** Mounts the table on a press, as a return to the list does, and records the first render. */
function RemountTable({
  width,
  record,
  ...props
}: {
  width: number;
  record: FirstRender;
} & Pick<DataTableProps<CatalogProduct>, 'pinFirstColumn'>) {
  const [shown, setShown] = useState(false);
  const columns = useMemo(
    () =>
      catalogColumns(() => {
        record.cellRenders += 1;
      }),
    [record],
  );
  return (
    <div className="flex flex-col items-start gap-4">
      <Button onClick={() => setShown((current) => !current)}>Toggle list</Button>
      <div style={{ width }}>
        {shown && (
          <CommitGeometry record={record}>
            <CatalogTable rows={rows} columns={columns} {...props} />
          </CommitGeometry>
        )}
      </div>
    </div>
  );
}

function CommitGeometry({ record, children }: { record: FirstRender; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // Runs after the layout effects of the table, in the same commit.
  useLayoutEffect(() => {
    if (ref.current) record.committed = geometry(ref.current);
  }, [record]);
  return <div ref={ref}>{children}</div>;
}

async function mountAndSettle(canvasElement: HTMLElement, record: FirstRender) {
  const toggle = within(canvasElement).getByRole('button', { name: 'Toggle list' });
  // A first visit loads the fonts, which change the width of the text.
  await userEvent.click(toggle);
  await document.fonts.ready;
  await afterEffects();
  await userEvent.click(toggle);
  await waitFor(() => expect(canvasElement.querySelector('table')).not.toBeInTheDocument());
  record.cellRenders = 0;
  record.overflowWrites = [];
  const setProperty = CSSStyleDeclaration.prototype.setProperty;
  CSSStyleDeclaration.prototype.setProperty = function (name, value, priority) {
    if (OVERFLOW_VARIABLES.includes(name)) record.overflowWrites.push(`${name}: ${value}`);
    return setProperty.call(this, name, value, priority);
  };
  try {
    await userEvent.click(toggle);
    await waitFor(() => expect(canvasElement.querySelector('table')).toBeInTheDocument());
    // The resize observers have reported.
    await afterEffects();
  } finally {
    CSSStyleDeclaration.prototype.setProperty = setProperty;
  }
  return canvasElement.querySelector('[data-slot=table-container]') as HTMLElement;
}

const newRecord = (): FirstRender => ({ cellRenders: 0, overflowWrites: [], committed: [] });

async function expectOneRender(canvasElement: HTMLElement, record: FirstRender) {
  // The Status column needs a measured indent. Measuring it renders no cell again.
  await expect(record.cellRenders).toBe(rows.length);
  // The first paint has the final geometry: nothing moves after the commit.
  const root = canvasElement.querySelector('[data-slot=data-table]')?.parentElement as HTMLElement;
  await expect(record.committed).toEqual(geometry(root));
}

const fitsRecord = newRecord();
export const FirstRenderFits: Story = {
  name: 'First render · fits',
  render: () => <RemountTable width={1800} record={fitsRecord} />,
  play: async ({ canvasElement }) => {
    const container = await mountAndSettle(canvasElement, fitsRecord);
    await expect(container.scrollWidth).toBe(container.clientWidth);
    await expectOneRender(canvasElement, fitsRecord);
    // The variables are inherited: a write restyles every cell of the table.
    await expect(fitsRecord.overflowWrites).toEqual([]);
    await expectAligned(canvasElement);
  },
};

const overflowRecord = newRecord();
export const FirstRenderOverflows: Story = {
  name: 'First render · overflows',
  render: () => <RemountTable width={760} record={overflowRecord} />,
  play: async ({ canvasElement }) => {
    const container = await mountAndSettle(canvasElement, overflowRecord);
    const overflow = container.scrollWidth - container.clientWidth;
    await expect(overflow).toBeGreaterThan(1);
    await expectOneRender(canvasElement, overflowRecord);
    // One write, with the overflow of the indented columns.
    await expect(overflowRecord.overflowWrites).toEqual([`--table-overflow-end: ${overflow}px`]);
    await expect(container).toHaveAttribute('tabindex', '0');
    await expect(container).toHaveAttribute('data-overflow-end');
    await expect(container).not.toHaveAttribute('data-overflow-start');
    await expectAligned(canvasElement);
  },
};

const pinnedRecord = newRecord();
export const FirstRenderPinned: Story = {
  name: 'First render · pinned column',
  render: () => <RemountTable width={760} record={pinnedRecord} pinFirstColumn />,
  play: async ({ canvasElement }) => {
    const container = await mountAndSettle(canvasElement, pinnedRecord);
    await expect(pinnedRecord.cellRenders).toBe(rows.length);
    await expect(pinnedRecord.overflowWrites).toHaveLength(1);
    const pinned = container.querySelector('tbody [data-pinned]') as HTMLElement;
    const before = pinned.getBoundingClientRect().left;
    container.scrollLeft = 120;
    await waitFor(() => expect(container).toHaveAttribute('data-overflow-start'));
    await expect(container.style.getPropertyValue('--table-overflow-start')).toBe('120px');
    await expect(Math.abs(pinned.getBoundingClientRect().left - before)).toBeLessThanOrEqual(
      PIXEL_TOLERANCE,
    );
    container.scrollLeft = 0;
    await waitFor(() => expect(container).not.toHaveAttribute('data-overflow-start'));
    await expect(container.style.getPropertyValue('--table-overflow-start')).toBe('0px');
  },
};

/** The start edge of the first visible letter, along the reading direction. */
function textStart(element: Element): number {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.textContent?.trim() && !node.parentElement?.closest('.sr-only, [aria-hidden=true]')
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT,
  });
  const range = document.createRange();
  range.selectNodeContents(walker.nextNode() as Node);
  const rect = range.getBoundingClientRect();
  return getComputedStyle(element).direction === 'rtl' ? -rect.right : rect.left;
}

/** Every Status label starts where its header label starts, and no chip leaves its cell. */
async function expectAligned(root: HTMLElement) {
  const header = root.querySelector('th[data-column-id=enabled]') as HTMLElement;
  const cells = [...root.querySelectorAll<HTMLElement>('tbody td[data-column-id=enabled]')];
  await expect(cells.length).toBeGreaterThan(0);
  for (const cell of cells) {
    await expect(Math.abs(textStart(cell) - textStart(header))).toBeLessThanOrEqual(PIXEL_TOLERANCE);
    const chip = cell.firstElementChild?.getBoundingClientRect();
    const box = cell.getBoundingClientRect();
    if (!chip) continue;
    await expect(chip.left).toBeGreaterThanOrEqual(box.left - PIXEL_TOLERANCE);
    await expect(chip.right).toBeLessThanOrEqual(box.right + PIXEL_TOLERANCE);
  }
}

const plainColumns = catalogColumns().map((column) =>
  'accessorKey' in column && column.accessorKey === 'enabled'
    ? { ...column, cell: () => 'Enabled' }
    : column,
);
const chipColumns = catalogColumns();

function UpdatesTable({ dir, custom }: { dir?: 'rtl'; custom?: boolean }) {
  const [chips, setChips] = useState(true);
  const [count, setCount] = useState(5);
  const [width, setWidth] = useState(760);
  return (
    <div dir={dir} className="flex flex-col items-start gap-4">
      <div className="flex gap-2">
        <Button
          onClick={() => {
            setChips((current) => !current);
            setCount((current) => current + 1);
          }}
        >
          Swap content
        </Button>
        <Button onClick={() => setCount((current) => current + 5)}>Add rows</Button>
        <Button onClick={() => setWidth((current) => (current === 760 ? 1800 : 760))}>
          Resize
        </Button>
      </div>
      <div style={{ width }}>
        <CountedTable count={count} chips={chips} custom={custom} />
      </div>
    </div>
  );
}

function CountedTable({
  count,
  chips,
  custom,
}: {
  count: number;
  chips: boolean;
  custom?: boolean;
}) {
  const data = useMemo(() => catalogProducts(count), [count]);
  return (
    <CatalogTable
      rows={data}
      columns={chips ? chipColumns : plainColumns}
      renderRow={
        custom
          ? (row, { cellProps }) => (
              <TableRow className="group/row">
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} {...cellProps(cell.column.id)}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            )
          : undefined
      }
    />
  );
}

async function playUpdates({ canvasElement }: { canvasElement: HTMLElement }) {
  const canvas = within(canvasElement);
  const press = (name: string) => userEvent.click(canvas.getByRole('button', { name }));
  const indents = () =>
    new Set(
      [...canvasElement.querySelectorAll<HTMLElement>('[data-column-id=enabled]')].map((cell) =>
        cell.style.getPropertyValue('--column-indent'),
      ),
    );
  const rowCount = () => canvasElement.querySelectorAll('tbody tr').length;
  await expectAligned(canvasElement);
  const [indent] = indents();
  await expect(Number.parseFloat(indent ?? '')).toBeGreaterThan(0);

  // New rows take the indent of their column.
  await press('Add rows');
  await waitFor(() => expect(rowCount()).toBe(10));
  await expect([...indents()]).toEqual([indent]);
  await expectAligned(canvasElement);

  // Content that pulls back less takes the indent away again, and back.
  await press('Swap content');
  await waitFor(() => expect(rowCount()).toBe(11));
  await expect([...indents()]).toEqual(['']);
  await expectAligned(canvasElement);
  await press('Swap content');
  await waitFor(() => expect(rowCount()).toBe(12));
  await expect([...indents()]).toEqual([indent]);
  await expectAligned(canvasElement);

  // A selection renders the rows again and moves nothing.
  const table = canvasElement.querySelector('table') as HTMLElement;
  const before = geometry(table);
  const checkbox = canvas.getByRole('checkbox', { name: 'Select row 2' });
  checkbox.focus();
  await userEvent.keyboard(' ');
  await waitFor(() => expect(checkbox).toBeChecked());
  await expect(checkbox).toHaveFocus();
  await expect(geometry(table)).toEqual(before);
  await expect([...indents()]).toEqual([indent]);
  await userEvent.keyboard(' ');

  // A wide table fits: the overflow goes back to none, and comes back.
  const container = canvasElement.querySelector('[data-slot=table-container]') as HTMLElement;
  const overflowEnd = () =>
    getComputedStyle(container).getPropertyValue('--table-overflow-end').trim();
  await expect(overflowEnd()).toBe(`${container.scrollWidth - container.clientWidth}px`);
  await press('Resize');
  await waitFor(() => expect(container).not.toHaveAttribute('tabindex'));
  await expect(overflowEnd()).toBe('0px');
  await expectAligned(canvasElement);
  await press('Resize');
  await waitFor(() => expect(container).toHaveAttribute('tabindex', '0'));
  await expect(overflowEnd()).toBe(`${container.scrollWidth - container.clientWidth}px`);

  // A hidden column comes back with its indent.
  const toggleStatus = async () => {
    await press('Columns');
    const item = await within(document.body).findByRole('menuitemcheckbox', { name: 'Status' });
    await userEvent.click(item);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.querySelector('[role=menu]')).not.toBeInTheDocument());
  };
  await toggleStatus();
  await expect(canvasElement.querySelector('[data-column-id=enabled]')).not.toBeInTheDocument();
  await toggleStatus();
  await expect([...indents()]).toEqual([indent]);
  await expectAligned(canvasElement);
}

export const Updates: Story = { render: () => <UpdatesTable />, play: playUpdates };

export const UpdatesRightToLeft: Story = {
  render: () => <UpdatesTable dir="rtl" />,
  play: playUpdates,
};

// Rows from `renderRow` take the indent from `ctx.cellProps`.
export const UpdatesCustomRows: Story = {
  render: () => <UpdatesTable custom />,
  play: playUpdates,
};
