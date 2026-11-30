'use client';

import {
  Combobox,
  ComboboxChip,
  ComboboxChipCount,
  ComboboxChips,
  ComboboxChipsActions,
  ComboboxChipsInput,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from '@vendure-io/ui/components/atoms/combobox';
import { Tooltip, TooltipContent, TooltipTrigger } from '@vendure-io/ui/components/atoms/tooltip';
import { SkeletonLine } from '@vendure-io/ui/components/molecules/state-views/skeleton-parts';
import { cn } from '@vendure-io/ui/lib/utils';
import * as React from 'react';
import {
  CHIP_GAP,
  type ChipFit,
  chipBox,
  chipCountBox,
  chipShape,
  fitChips,
  INPUT_RESERVE,
} from '../../lib/chip-fit.ts';
import { isDevelopment } from '../../lib/env.ts';
import { fillMessage, useMessages } from '../../lib/format-messages.ts';
import { multiSelectKeyAction } from '../../lib/multi-select-keys.ts';

type ItemValue = string | number;

/**
 * Describes how to read a piece of data off an item. Pass a property key — only
 * keys whose value is assignable to `R` are allowed — or a function for full control.
 */
type AccessorKey<T, R> = { [K in keyof T]-?: T[K] extends R ? K : never }[keyof T];
type Accessor<T, R> = AccessorKey<T, R> | ((item: T) => R);

function resolveAccessor<T, R>(item: T, accessor: Accessor<T, R>): R {
  return typeof accessor === 'function' ? accessor(item) : (item[accessor] as R);
}

export interface MultiSelectProps<T> {
  /**
   * The options. `undefined` means the first load has not finished: a picked
   * value shows as a skeleton (its label is not known yet), and the open list
   * shows a loading row, one option tall. `[]` means there are no options.
   *
   * With `onSearchChange`, these are the results of the current search, in
   * the order to show them; otherwise MultiSelect filters them by the typed
   * text.
   */
  items: readonly T[] | undefined;
  /**
   * Announced while `items` is `undefined`.
   * @default `messages.multiSelect.loading`, "Loading…"
   */
  loadingLabel?: string;
  /**
   * How to render each option's label, in the list and in its chip. Pass a
   * property key for the common case (`itemToLabel="name"`), or a function for
   * full control.
   * @default String(item)
   */
  itemToLabel?: Accessor<T, React.ReactNode>;
  /**
   * The option's label as text: the local search matches it, and the remove
   * button, the "+N" tooltip and the Backspace message read it.
   * @default the label when it is a string or number, else the value
   */
  itemToString?: Accessor<T, string>;
  /**
   * How to derive the stable value stored in state for each option. Pass a
   * property key (`itemToValue="id"`) or a function. Required when items are
   * objects; for string/number items it defaults to the item itself.
   */
  itemToValue?: Accessor<T, ItemValue>;
  /**
   * The group an option belongs to. Options show under their group's label,
   * groups in the order they first appear in `items`, and the "+N" tooltip
   * names a hidden value as "group · label".
   */
  itemToGroup?: Accessor<T, string>;
  /** Picked values. Use for controlled usage. */
  value?: readonly ItemValue[];
  /** Initially picked values for uncontrolled usage. */
  defaultValue?: readonly ItemValue[];
  /** Called with the next array of picked values whenever the selection changes. */
  onValueChange?: (value: ItemValue[]) => void;
  /**
   * The items of picked values that may not be in `items`, such as the saved
   * values of a server-searched field. MultiSelect also remembers every item it
   * has been given, so a value picked from an earlier search keeps its chip.
   */
  selectedItems?: readonly T[];
  /**
   * Turns on server search: called with the typed text on every change,
   * including the clear after a pick. Pass the results as `items`, and set
   * `isLoading` while they load. Without it, MultiSelect filters `items`.
   */
  onSearchChange?: (search: string) => void;
  /**
   * A search is loading. The previous results stay in the list, the chevrons
   * turn into a spinner, and Enter picks nothing until the new results arrive.
   */
  isLoading?: boolean;
  /**
   * The search input's placeholder while nothing is picked.
   * @default `messages.multiSelect.placeholder`, "Select…"
   */
  placeholder?: string;
  /**
   * The list's text when the search matches no option.
   * @default `messages.multiSelect.empty`, "No results."
   */
  emptyLabel?: string;
  /** Disable the entire control. */
  disabled?: boolean;
  /** Render the error state (sets `aria-invalid` on the input). */
  invalid?: boolean;
  /** Class applied to the field. It is full width by default; pass e.g. `w-[260px]` to fix the width. */
  className?: string;
  /** Class applied to the dropdown content. */
  contentClassName?: string;
  /** Form field name for the hidden inputs base-ui renders for each value. */
  name?: string;
  /** Whether a selection is required for form submission. */
  required?: boolean;
  /** id forwarded to the search input, for a `<Label htmlFor>`. */
  id?: string;
  /** Accessible name of the search input, when no visible label points at it. */
  'aria-label'?: string;
}

type ItemGroup<T> = { value: string; items: T[] };

/**
 * Measures every picked chip in a hidden row, in the box of a ComboboxChip, and
 * returns how many fit on the field's one line before a "+N" chip. Counted
 * before paint on a pick or a remove, and again only when the row's width
 * changes, never on focus or while typing.
 */
function useChipFit(keys: readonly ItemValue[]) {
  const rowRef = React.useRef<HTMLDivElement | null>(null);
  const measureRef = React.useRef<HTMLDivElement | null>(null);
  const [fit, setFit] = React.useState<ChipFit>({ count: keys.length });

  const compute = React.useCallback(() => {
    const row = rowRef.current;
    const measure = measureRef.current;
    if (!row || !measure) return;
    const widths = Array.from(measure.querySelectorAll<HTMLElement>('[data-measure=chip]')).map(
      (chip) => chip.offsetWidth,
    );
    const countWidth = measure.querySelector<HTMLElement>('[data-measure=count]')?.offsetWidth ?? 0;
    const next = fitChips(widths, row.clientWidth - INPUT_RESERVE, countWidth, CHIP_GAP);
    setFit((prev) => (prev.count === next.count && prev.firstMax === next.firstMax ? prev : next));
  }, []);

  // The key list changes on a pick or a remove; its joined form keeps the
  // effect from running on a re-render with the same values.
  const keyList = keys.join('\u0000');
  // biome-ignore lint/correctness/useExhaustiveDependencies: recount when the picked values change.
  React.useLayoutEffect(() => {
    compute();
  }, [compute, keyList]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: keyList re-observes the chips of the current picks.
  React.useEffect(() => {
    const row = rowRef.current;
    const measure = measureRef.current;
    if (!row || !measure || typeof ResizeObserver === 'undefined') return;
    // Counts again when the row's width changes (the input in it is flex-1,
    // so only a resize of the field does that) or the chips' widths change
    // without a pick (a web font that loads after the first count).
    let rowWidth = row.clientWidth;
    const chipsWidth = () =>
      Array.from(measure.children).reduce(
        (sum, chip) => sum + (chip as HTMLElement).offsetWidth,
        0,
      );
    let chips = chipsWidth();
    const observer = new ResizeObserver(() => {
      if (row.clientWidth === rowWidth && chipsWidth() === chips) return;
      rowWidth = row.clientWidth;
      chips = chipsWidth();
      compute();
    });
    observer.observe(row);
    for (const chip of Array.from(measure.children)) observer.observe(chip);
    // A change between the count before paint and now.
    compute();
    return () => observer.disconnect();
  }, [compute, keyList]);

  return { rowRef, measureRef, fit };
}

/**
 * A searchable multi-select: the picked values are chips on one line, the
 * ones that do not fit go behind a "+N" chip with a tooltip, and the list
 * stays open while the user picks.
 */
function MultiSelect<T>({
  items,
  loadingLabel,
  itemToLabel = String as unknown as Accessor<T, React.ReactNode>,
  itemToString,
  itemToValue,
  itemToGroup,
  value: valueProp,
  defaultValue,
  onValueChange,
  selectedItems,
  onSearchChange,
  isLoading = false,
  placeholder: placeholderProp,
  emptyLabel,
  disabled,
  invalid,
  className,
  contentClassName,
  name,
  required,
  id,
  'aria-label': ariaLabel,
}: MultiSelectProps<T>) {
  const t = useMessages('multiSelect', {
    loading: loadingLabel,
    placeholder: placeholderProp,
    empty: emptyLabel,
  });

  const getValue = React.useCallback(
    (item: T): ItemValue =>
      itemToValue == null ? (item as unknown as ItemValue) : resolveAccessor(item, itemToValue),
    [itemToValue],
  );
  const getLabel = React.useCallback(
    (item: T): React.ReactNode => resolveAccessor(item, itemToLabel),
    [itemToLabel],
  );
  const getString = React.useCallback(
    (item: T): string => {
      if (itemToString != null) return resolveAccessor(item, itemToString);
      const label = resolveAccessor(item, itemToLabel);
      return typeof label === 'string' || typeof label === 'number'
        ? String(label)
        : String(getValue(item));
    },
    [itemToString, itemToLabel, getValue],
  );
  const getGroup = React.useCallback(
    (item: T): string | undefined =>
      itemToGroup == null ? undefined : resolveAccessor(item, itemToGroup),
    [itemToGroup],
  );

  // Every item seen so far, by value, so a picked value keeps its chip when a
  // later search no longer returns it.
  const known = React.useRef(new Map<ItemValue, T>());
  React.useMemo(() => {
    for (const item of selectedItems ?? []) known.current.set(getValue(item), item);
    const seen = new Set<ItemValue>();
    for (const item of items ?? []) {
      const itemValue = getValue(item);
      if (isDevelopment) {
        if (typeof itemValue !== 'string' && typeof itemValue !== 'number') {
          console.warn(
            'MultiSelect: `itemToValue` must resolve to a string or number. When `items` are ' +
              'objects, pass `itemToValue` (e.g. itemToValue="id") so the selection survives the ' +
              'items array being recreated.',
          );
        } else if (seen.has(itemValue)) {
          console.warn(
            `MultiSelect: duplicate item value ${JSON.stringify(itemValue)} — each item must ` +
              'resolve to a unique `itemToValue`; later items override earlier ones.',
          );
        }
      }
      seen.add(itemValue);
      known.current.set(itemValue, item);
    }
  }, [items, selectedItems, getValue]);

  const [uncontrolled, setUncontrolled] = React.useState<readonly ItemValue[]>(defaultValue ?? []);
  const ids = valueProp ?? uncontrolled;
  const setIds = (next: ItemValue[]) => {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };
  const picked = ids
    .map((itemValue) => known.current.get(itemValue))
    .filter((item): item is T => item !== undefined);
  // The first load has not finished and a picked value has no label yet.
  const labelsPending = items === undefined && picked.length < ids.length;

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  // The index of the value the next Backspace removes.
  const [armed, setArmed] = React.useState<number | null>(null);
  const [tipOpen, setTipOpen] = React.useState(false);
  // Base UI highlights a row on open (the first picked value) and after a
  // pick. With an empty search that highlight stays hidden, and Enter picks
  // nothing, until the user moves it with an arrow key or the pointer.
  const [hasHighlight, setHasHighlight] = React.useState(false);
  const [navigated, setNavigated] = React.useState(false);
  const quiet = query === '' && !navigated;
  // The search changed and its results have not arrived. Set on a change of
  // the typed text, cleared when new `items` arrive or `isLoading` turns off.
  const [stale, setStale] = React.useState(false);
  const previousItems = React.useRef(items);
  const wasLoading = React.useRef(isLoading);
  if (previousItems.current !== items || (wasLoading.current && !isLoading)) {
    previousItems.current = items;
    if (stale) setStale(false);
  }
  wasLoading.current = isLoading;
  const pending = stale || isLoading;
  // While the rows belong to the previous search, Enter picks nothing, so no
  // row shows as highlighted either.
  const highlightHidden = quiet || pending;

  // The input needs its own id: without one, Base UI gives the input and the
  // open button the same id.
  const fallbackId = React.useId();
  const anchor = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  // Counted from the chips on screen: a value whose label is still loading
  // has no chip yet, so its arrival counts again.
  const pickedKeys = React.useMemo(() => picked.map(getValue), [picked, getValue]);
  const { rowRef, measureRef, fit } = useChipFit(pickedKeys);

  // While the list is open, Base UI hides everything but the input and the
  // list from assistive technology, the field's <label> included. A hidden
  // label no longer names the input, so the input points at it by id too.
  const [labelledBy, setLabelledBy] = React.useState<string | undefined>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new id points another label at the input.
  React.useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || ariaLabel) return;
    const labelIds = Array.from(input.labels ?? []).map((label, index) => {
      if (!label.id) label.id = `${input.id}-label${index > 0 ? `-${index}` : ''}`;
      return label.id;
    });
    setLabelledBy(labelIds.length > 0 ? labelIds.join(' ') : undefined);
  }, [ariaLabel, id]);
  const shown = picked.slice(0, fit.count);
  const hidden = picked.slice(fit.count);
  const armedItem = armed === null ? undefined : picked[armed];
  const countArmed = armed !== null && armed >= shown.length;

  const results = React.useMemo(() => {
    if (items === undefined) return [];
    if (onSearchChange) return [...items];
    const search = query.trim().toLowerCase();
    if (!search) return [...items];
    return items.filter(
      (item) =>
        getString(item).toLowerCase().includes(search) ||
        (getGroup(item) ?? '').toLowerCase().includes(search),
    );
  }, [items, onSearchChange, query, getString, getGroup]);

  // Each option shows one time, in its group, in a fixed order: a pick
  // changes its check, never its place.
  const groups = React.useMemo((): ItemGroup<T>[] | undefined => {
    if (itemToGroup == null) return undefined;
    const byGroup = new Map<string, T[]>();
    for (const item of results) {
      const group = getGroup(item) ?? '';
      const list = byGroup.get(group);
      if (list) list.push(item);
      else byGroup.set(group, [item]);
    }
    return [...byGroup].map(([group, groupItems]) => ({ value: group, items: groupItems }));
  }, [itemToGroup, results, getGroup]);

  const hiddenLabel = (item: T) => {
    const group = getGroup(item);
    return group ? `${group} · ${getString(item)}` : getString(item);
  };

  const renderItem = (item: T) => (
    <ComboboxItem key={getValue(item)} value={item}>
      {getLabel(item)}
    </ComboboxItem>
  );

  return (
    <Combobox<T, true>
      multiple
      items={(groups ?? results) as T[]}
      filter={null}
      value={picked}
      onValueChange={(next) => {
        setIds(next.map(getValue));
        setArmed(null);
      }}
      inputValue={query}
      onInputValueChange={(next, details) => {
        setArmed(null);
        if (onSearchChange) {
          setStale(true);
          onSearchChange(next);
        }
        // Base UI clears the search after a pick ("input-clear"), so the
        // next value can be typed at once. The search is empty again.
        setQuery(next);
        if (details.reason === 'input-clear' || next === '') setNavigated(false);
      }}
      open={open}
      onOpenChange={(next, details) => {
        // A pick keeps the list open, so several values go in one pass.
        if (!next && details.reason === 'item-press') return;
        if (next) setNavigated(false);
        setOpen(next);
      }}
      onItemHighlighted={(item, details) => {
        setHasHighlight(item !== undefined);
        if (item !== undefined && details.reason !== 'none') setNavigated(true);
      }}
      // Typing highlights the first result, so Enter alone picks it.
      autoHighlight
      isItemEqualToValue={(a, b) => getValue(a) === getValue(b)}
      itemToStringLabel={getString}
      itemToStringValue={(item) => String(getValue(item))}
      isLoading={items === undefined}
      loadingLabel={t.loading}
      disabled={disabled}
      name={name}
      required={required}
    >
      <ComboboxChips
        ref={anchor}
        data-slot="multi-select"
        className={cn('relative w-full flex-nowrap items-start', className)}
      >
        <div
          ref={measureRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute start-0 top-0 flex h-0 overflow-hidden"
        >
          {picked.map((item) => (
            <span key={getValue(item)} data-measure="chip" className={cn(chipShape, chipBox)}>
              <span>{getLabel(item)}</span>
              <span className="size-4" />
            </span>
          ))}
          <span data-measure="count" className={cn(chipShape, chipCountBox)}>
            +{Math.max(picked.length, 10)}
          </span>
        </div>
        <div
          ref={rowRef}
          className="flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-hidden"
        >
          {labelsPending ? (
            <span data-slot="multi-select-value-skeleton" className="flex h-6 items-center ps-1.25">
              <SkeletonLine className="w-24" />
              <span className="sr-only">{t.loading}</span>
            </span>
          ) : (
            shown.map((item, index) => (
              <ComboboxChip
                key={getValue(item)}
                removeLabel={fillMessage(t.remove, { label: getString(item) })}
                data-armed={armed === index || undefined}
                style={index === 0 && fit.firstMax ? { maxWidth: fit.firstMax } : undefined}
              >
                {getLabel(item)}
              </ComboboxChip>
            ))
          )}
          {!labelsPending && hidden.length > 0 && (
            <Tooltip open={tipOpen || countArmed} onOpenChange={setTipOpen}>
              <TooltipTrigger
                render={
                  <ComboboxChipCount
                    count={hidden.length}
                    data-armed={countArmed || undefined}
                    disabled={disabled}
                    // Base UI hides the field but the input from assistive
                    // technology while the list is open, so the count
                    // leaves the tab order too.
                    tabIndex={open ? -1 : undefined}
                    onClick={() => {
                      inputRef.current?.focus();
                      setOpen(true);
                    }}
                  />
                }
              />
              <TooltipContent>
                <ul data-slot="multi-select-hidden-values">
                  {hidden.map((item) => (
                    <li key={getValue(item)}>{hiddenLabel(item)}</li>
                  ))}
                </ul>
              </TooltipContent>
            </Tooltip>
          )}
          <ComboboxChipsInput
            ref={inputRef}
            id={id ?? fallbackId}
            aria-label={ariaLabel}
            aria-labelledby={labelledBy}
            aria-invalid={invalid || undefined}
            aria-busy={labelsPending || undefined}
            placeholder={ids.length === 0 ? t.placeholder : undefined}
            className="min-w-6"
            // While the highlight is hidden, the input does not point at the
            // row either, so a screen reader does not read it as active.
            render={(props) => (
              <input
                {...props}
                aria-activedescendant={highlightHidden ? undefined : props['aria-activedescendant']}
              />
            )}
            onClick={() => setArmed(null)}
            onKeyDown={(event) => {
              const action = multiSelectKeyAction({
                key: event.key,
                inputEmpty: event.currentTarget.value === '',
                open,
                quiet,
                hasHighlight,
                stale: pending,
                valueCount: ids.length,
                armed,
              });
              if (action.type === 'pass') return;
              if (action.type === 'disarm') {
                setArmed(null);
                return;
              }
              event.preventBaseUIHandler();
              if (action.type !== 'escape') event.preventDefault();
              if (action.type === 'reveal') setNavigated(true);
              else if (action.type === 'arm') setArmed(action.index);
              else if (action.type === 'remove') {
                setIds(ids.filter((_, index) => index !== action.index));
                setArmed(null);
              } else if (action.type === 'escape') setArmed(null);
            }}
          />
        </div>
        <ComboboxChipsActions
          showClear={ids.length > 0}
          isLoading={isLoading && items !== undefined}
          disabled={disabled}
        />
        <span aria-live="polite" className="sr-only">
          {armedItem ? fillMessage(t.armed, { label: getString(armedItem) }) : ''}
        </span>
      </ComboboxChips>
      <ComboboxContent anchor={anchor} className={contentClassName}>
        <ComboboxEmpty>{t.empty}</ComboboxEmpty>
        <ComboboxList
          data-quiet={highlightHidden || undefined}
          className="data-quiet:[&_[data-highlighted]]:bg-transparent! data-quiet:[&_[data-highlighted]]:outline-none!"
        >
          {groups
            ? (group: ItemGroup<T>) => (
                <ComboboxGroup key={group.value} items={group.items}>
                  {group.value ? <ComboboxLabel>{group.value}</ComboboxLabel> : null}
                  <ComboboxCollection>{renderItem}</ComboboxCollection>
                </ComboboxGroup>
              )
            : renderItem}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

export { MultiSelect };
