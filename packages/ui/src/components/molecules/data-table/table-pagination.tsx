'use client';

import { Button } from '@vendure-io/ui/components/atoms/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@vendure-io/ui/components/atoms/select';
import { SkeletonLine } from '@vendure-io/ui/components/molecules/state-views/skeleton-parts';
import { cn } from '@vendure-io/ui/lib/utils';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import type * as React from 'react';
// Relative: `data-table-helpers` is closed in the package exports.
import { fillMessage, useMessages } from '../../../lib/format-messages.ts';
import { PENDING_CLASS } from './data-table-helpers.tsx';

// The list-page pagination footer: range text on one side, optional page-size
// selector and prev/next controls on the other. TanStack-free and
// fetch-agnostic — driven by value props, not a table instance.
//
// Capability-props contract: a feature renders only if its prop is wired. The
// page-size selector appears only with `onPageSizeChange`; prev/next appear only
// with `onPageChange` or `getPageHref`. There are no feature flags and no
// disabled placeholder UI for capabilities the consumer didn't opt into.
//
// One line at every width: the range and the page-size label never wrap, and
// in a footer narrower than 28rem the label is visually hidden (it stays the
// select's accessible name), so the footer height does not depend on the
// range text.
//
// Loading: an unknown `totalItems` (the first page is still loading) shows a
// skeleton where the range goes and disables prev/next. `isLoading` with a
// known total (a later page, sort or filter is loading) keeps the range and
// marks it and prev/next as pending: see `PENDING_CLASS`.

/** max(1, …) so an empty result still reports a single page, never zero pages. */
function getPageCount(totalItems: number, pageSize: number): number {
  return Math.max(1, Math.ceil(totalItems / pageSize));
}

/** Clamp a possibly out-of-range page into `[1, pageCount]`. */
function clampPage(page: number, pageCount: number): number {
  return Math.min(Math.max(page, 1), pageCount);
}

/**
 * The 1-based item range shown on the current page. Empty results collapse to
 * `{ 0, 0 }` so the caller can render "0 of 0" rather than a nonsensical "1–0".
 * The last partial page clamps its end to `totalItems` (e.g. "126–132 of 132").
 */
function getRange(
  page: number,
  pageSize: number,
  totalItems: number,
): { start: number; end: number } {
  if (totalItems <= 0) return { start: 0, end: 0 };
  const clamped = clampPage(page, getPageCount(totalItems, pageSize));
  const start = (clamped - 1) * pageSize + 1;
  const end = Math.min(clamped * pageSize, totalItems);
  return { start, end };
}

// Group digits in the default range text ("1–10 of 123,456"), in the language
// of its English words, so a server render and the browser agree.
const rangeNumber = new Intl.NumberFormat('en');

/**
 * Default range string from `messages.tablePagination`: `rangeEmpty` ("0 of 0")
 * when empty, else `range` ("start–end of total", en dash).
 */
function defaultFormatRange(
  { start, end, total }: { start: number; end: number; total: number },
  messages: { range: string; rangeEmpty: string },
): string {
  if (total <= 0) return messages.rangeEmpty;
  const n = (value: number) => rangeNumber.format(value);
  return fillMessage(messages.range, { start: n(start), end: n(end), total: n(total) });
}

interface TablePaginationProps extends React.ComponentProps<'div'> {
  /**
   * 1-based current page. The footer clamps this into range for what it
   * *displays* only — it does not own page state. If `page` can end up past the
   * last page (e.g. after the page size grows), reset it in your own handler;
   * see `onPageSizeChange`.
   */
  page: number;
  /** Items per page — also scales the range math. */
  pageSize: number;
  /**
   * Total items across all pages, used for the range text and last-page
   * detection. `null` or `undefined` means not known yet (the first page is
   * loading): the range shows a skeleton of the same height and prev/next are
   * disabled. Do not pass `0` while loading: `0` renders "0 of 0".
   */
  totalItems: number | null | undefined;
  /**
   * The page, page size, sort or filter just changed and its rows are loading.
   * The range text dims after a short delay (a fast read shows nothing), and
   * prev/next ignore presses until it ends, so a second click does not skip a
   * page. They keep focus and stay in the tab order (`aria-disabled`).
   */
  isLoading?: boolean;
  /**
   * Wires button-mode prev/next: renders `<button>`s that call this with the
   * target page. Ignored for navigation rendering when `getPageHref` is set.
   */
  onPageChange?: (page: number) => void;
  /**
   * Its presence is the only thing that renders the page-size selector. Called
   * with the chosen size. You own page state: growing the size can leave `page`
   * pointing past the new last page, so reset it here (typically `setPage(1)`).
   * The footer clamps only its own display, never your state.
   */
  onPageSizeChange?: (size: number) => void;
  /** Options offered by the page-size selector. */
  pageSizeOptions?: number[];
  /**
   * Anchor mode: prev/next render as real `<a href>` elements for full-page
   * navigation (RSC-friendly). When set, it wins over `onPageChange`. A disabled
   * edge renders a non-link with `aria-disabled` rather than an `<a>`.
   */
  getPageHref?: (page: number) => string;
  /**
   * Override the range text. Receives the clamped 1-based range and total, and
   * defaults to `messages.tablePagination.range`, "{start}–{end} of {total}"
   * (`rangeEmpty`, "0 of 0", when empty). A function, not a word-swap prop, so
   * it survives non-English word order.
   */
  formatRange?: (range: { start: number; end: number; total: number }) => string;
  /**
   * Accessible name for the prev/next navigation landmark.
   * @default `messages.tablePagination.nav`, "Pagination"
   */
  navLabel?: string;
  /**
   * Accessible name for the previous-page control.
   * @default `messages.tablePagination.previous`, "Go to previous page"
   */
  previousLabel?: string;
  /**
   * Accessible name for the next-page control.
   * @default `messages.tablePagination.next`, "Go to next page"
   */
  nextLabel?: string;
  /**
   * Visible + accessible name for the page-size selector.
   * @default `messages.tablePagination.pageSize`, "Items per page"
   */
  pageSizeLabel?: string;
}

function TablePagination({
  page,
  pageSize,
  totalItems,
  isLoading = false,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  getPageHref,
  formatRange,
  navLabel,
  previousLabel,
  nextLabel,
  pageSizeLabel,
  className,
  ...props
}: TablePaginationProps) {
  const t = useMessages('tablePagination', {
    nav: navLabel,
    previous: previousLabel,
    next: nextLabel,
    pageSize: pageSizeLabel,
  });
  const totalKnown = totalItems != null;
  const pageCount = getPageCount(totalItems ?? 0, pageSize);
  const current = clampPage(page, pageCount);
  const { start, end } = getRange(page, pageSize, totalItems ?? 0);

  const anchorMode = Boolean(getPageHref);
  const showNav = anchorMode || Boolean(onPageChange);
  // With the total unknown there is no page to go to yet.
  const isFirst = !totalKnown || current <= 1;
  const isLast = !totalKnown || current >= pageCount;
  const pending = isLoading && totalKnown;

  return (
    <div
      data-slot="table-pagination"
      className={cn(
        '@container/table-pagination flex items-center justify-between gap-4',
        className,
      )}
      {...props}
    >
      <div
        data-slot="table-pagination-range"
        data-pending={pending ? '' : undefined}
        className={cn(
          'text-muted-foreground text-sm whitespace-nowrap tabular-nums',
          PENDING_CLASS,
        )}
      >
        {totalKnown ? (
          (formatRange ?? ((range) => defaultFormatRange(range, t)))({
            start,
            end,
            total: totalItems,
          })
        ) : (
          // One line box tall, so the footer keeps the height it has with the
          // range text. The text is not known, so there is nothing to announce.
          <SkeletonLine className="w-24" />
        )}
      </div>

      {(onPageSizeChange || showNav) && (
        <div className="flex items-center gap-4">
          {onPageSizeChange && (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm whitespace-nowrap @max-md/table-pagination:sr-only">
                {t.pageSize}
              </span>
              <Select value={pageSize} onValueChange={(value) => onPageSizeChange(Number(value))}>
                <SelectTrigger aria-label={t.pageSize} className="w-fit">
                  {/* Size the trigger to its widest option in the current font. */}
                  <span className="grid">
                    <SelectValue className="col-start-1 row-start-1" />
                    {pageSizeOptions.map((size) => (
                      <span
                        key={size}
                        aria-hidden="true"
                        className="invisible col-start-1 row-start-1"
                      >
                        {size}
                      </span>
                    ))}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {pageSizeOptions.map((size) => (
                      <SelectItem key={size} value={size}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          )}

          {showNav && (
            // Only the prev/next group is a navigation landmark — not the range
            // text or size selector. Mirrors the shadcn pagination atom's
            // role="navigation" + aria-label.
            <nav
              aria-label={t.nav}
              data-pending={pending ? '' : undefined}
              className={cn('flex items-center gap-1', PENDING_CLASS)}
            >
              <NavButton
                slot="table-pagination-previous"
                anchor={anchorMode}
                disabled={isFirst}
                pending={pending}
                label={t.previous}
                href={anchorMode && !isFirst ? getPageHref?.(current - 1) : undefined}
                onClick={onPageChange ? () => onPageChange(current - 1) : undefined}
              >
                <ChevronLeftIcon />
              </NavButton>
              <NavButton
                slot="table-pagination-next"
                anchor={anchorMode}
                disabled={isLast}
                pending={pending}
                label={t.next}
                href={anchorMode && !isLast ? getPageHref?.(current + 1) : undefined}
                onClick={onPageChange ? () => onPageChange(current + 1) : undefined}
              >
                <ChevronRightIcon />
              </NavButton>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}

function NavButton({
  slot,
  anchor,
  href,
  onClick,
  disabled,
  pending,
  label,
  children,
}: {
  slot: string;
  anchor: boolean;
  href?: string;
  onClick?: () => void;
  disabled: boolean;
  /**
   * The next page is loading: presses do nothing, but the control keeps
   * focus, its tab stop and its look (the nav dims as a whole, after a delay).
   */
  pending: boolean;
  label: string;
  children: React.ReactNode;
}) {
  const shared = {
    variant: 'outline' as const,
    size: 'icon' as const,
    'data-slot': slot,
  };
  // `aria-disabled:opacity-100`: the nav dims as a whole after a delay (see
  // PENDING_CLASS), so the button does not dim at once on every fast read.
  const pendingProps = pending
    ? {
        'aria-disabled': true,
        className:
          'aria-disabled:opacity-100 aria-disabled:shadow-control aria-disabled:cursor-progress',
      }
    : {};

  if (anchor) {
    // A disabled edge is a non-link (span) so it isn't focusable or followable.
    // The icon lives inside the render element (rather than as a Button child) so
    // the anchor's content is statically visible to the a11y linter. No aria-label
    // on the span — naming a role-less, non-interactive element is prohibited.
    if (disabled) {
      return (
        <Button
          {...shared}
          aria-disabled
          nativeButton={false}
          className="pointer-events-none opacity-50"
          render={<span>{children}</span>}
        />
      );
    }
    return (
      <Button
        {...shared}
        {...pendingProps}
        aria-label={label}
        nativeButton={false}
        onClick={pending ? (event) => event.preventDefault() : undefined}
        render={
          <a href={href} aria-label={label}>
            {children}
          </a>
        }
      />
    );
  }

  return (
    <Button
      {...shared}
      {...pendingProps}
      aria-label={label}
      disabled={disabled}
      onClick={pending ? undefined : onClick}
    >
      {children}
    </Button>
  );
}

export { TablePagination, type TablePaginationProps };
