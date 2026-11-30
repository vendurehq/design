import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Card, CardContent, CardHeader, CardTitle } from '../src/components/atoms/card.tsx';
import { Field, FieldDescription, FieldError, FieldLabel } from '../src/components/atoms/field.tsx';
import { Label } from '../src/components/atoms/label.tsx';
import { MultiSelect, type MultiSelectProps } from '../src/components/molecules/multi-select.tsx';

const meta = {
  title: 'Molecules/MultiSelect',
  component: MultiSelect,
  tags: ['autodocs'],
  // baseline args to satisfy required props; all stories use render()
  args: { items: [] },
} satisfies Meta<typeof MultiSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const fruits = ['Apple', 'Banana', 'Blueberry', 'Grapes', 'Pineapple'];

type User = { id: number; name: string; email: string };

const users: User[] = [
  { id: 1, name: 'Ada Lovelace', email: 'ada@vendure.io' },
  { id: 2, name: 'Alan Turing', email: 'alan@vendure.io' },
  { id: 3, name: 'Grace Hopper', email: 'grace@vendure.io' },
  { id: 4, name: 'Katherine Johnson', email: 'katherine@vendure.io' },
];

type FacetValue = { id: string; facet: string; name: string };

const FACETS: Record<string, string[]> = {
  Category: ['Electronics', 'Computers', 'Photo', 'Sports & Outdoor', 'Home & Garden', 'Furniture'],
  Brand: ['Apple', 'Logitech', 'Samsung', 'Sony', 'Nikon', 'Bose'],
  Colour: ['Black', 'Silver', 'Blue', 'Red'],
  Material: ['Aluminium', 'Wood', 'Glass'],
};

const FACET_VALUES: FacetValue[] = Object.entries(FACETS).flatMap(([facet, names]) =>
  names.map((name) => ({ id: `${facet}:${name}`, facet, name })),
);

const TWO = ['Brand:Apple', 'Category:Electronics'];
const FIVE = ['Brand:Apple', 'Category:Electronics', 'Colour:Silver', 'Material:Aluminium', 'Category:Computers'];
const EIGHT = [...FIVE, 'Colour:Black', 'Material:Glass', 'Brand:Logitech'];

function searchFacets(search: string) {
  const query = search.trim().toLowerCase();
  if (!query) return FACET_VALUES;
  return FACET_VALUES.filter(
    (value) => value.name.toLowerCase().includes(query) || value.facet.toLowerCase().includes(query),
  );
}

/**
 * A fake server search: each new search answers after `delay` ms. A search
 * for which `hold` returns true never answers, to show the loading state.
 */
function useFacetSearch({ delay = 300, hold }: { delay?: number; hold?: (search: string) => boolean } = {}) {
  const [search, setSearch] = React.useState('');
  const [results, setResults] = React.useState(() => searchFacets(''));
  const [isLoading, setIsLoading] = React.useState(false);
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setIsLoading(true);
    if (hold?.(search)) return;
    const timer = setTimeout(() => {
      setResults(searchFacets(search));
      setIsLoading(false);
    }, delay);
    return () => clearTimeout(timer);
  }, [search, delay, hold]);
  return { results, isLoading, onSearchChange: setSearch };
}

// ---------------------------------------------------------------------------
// Layout helpers
// ---------------------------------------------------------------------------

/** A visible label wired to the input, so every story control has a name. */
function LabelledField({ label, children }: { label: string; children: (id: string) => React.ReactNode }) {
  const id = React.useId();
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
    </div>
  );
}

type FacetFieldProps = {
  defaultValue?: string[];
  delay?: number;
  hold?: (search: string) => boolean;
  testId?: string;
} & Pick<MultiSelectProps<FacetValue>, 'disabled' | 'invalid'>;

/** A server-searched facet value field, grouped by facet. */
function FacetValuesField({ defaultValue = [], delay, hold, testId: _testId, ...props }: FacetFieldProps) {
  const id = React.useId();
  const search = useFacetSearch({ delay, hold });
  // The saved values: their items come with the form, not with a search.
  const saved = React.useMemo(
    () => FACET_VALUES.filter((value) => defaultValue.includes(value.id)),
    [defaultValue],
  );
  return (
    <>
      <FieldLabel htmlFor={id}>Values</FieldLabel>
      <MultiSelect<FacetValue>
        id={id}
        items={search.results}
        isLoading={search.isLoading}
        onSearchChange={search.onSearchChange}
        itemToValue="id"
        itemToLabel="name"
        itemToGroup="facet"
        selectedItems={saved}
        defaultValue={defaultValue}
        placeholder="Search facet values…"
        {...props}
      />
    </>
  );
}

function FacetCard({ width, error, ...props }: FacetFieldProps & { width: number; error?: string }) {
  return (
    <Card style={{ width }} className="shrink-0">
      <CardHeader>
        <CardTitle>Facet values</CardTitle>
      </CardHeader>
      <CardContent>
        <Field
          data-testid={props.testId}
          data-invalid={!!error || undefined}
          data-disabled={props.disabled || undefined}
        >
          <FacetValuesField {...props} invalid={!!error} />
          {error ? (
            <FieldError>{error}</FieldError>
          ) : (
            <FieldDescription>Shoppers filter the storefront by these values.</FieldDescription>
          )}
        </Field>
      </CardContent>
    </Card>
  );
}

/** A narrow (320px) and a wide (720px) card side by side, with room under them for the list. */
function CardPair({ narrow, wide }: { narrow: FacetFieldProps; wide?: FacetFieldProps }) {
  return (
    <div className="flex items-start gap-8 pb-80">
      <FacetCard width={320} testId="field-320" {...narrow} />
      <FacetCard width={720} testId="field-720" {...(wide ?? narrow)} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Play helpers
// ---------------------------------------------------------------------------

const body = () => within(document.body);
const fieldIn = (canvasElement: HTMLElement, testId: string) => {
  const wrapper = canvasElement.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  const field = wrapper?.querySelector<HTMLElement>('[data-slot=multi-select]');
  const input = field?.querySelector<HTMLInputElement>('input[role=combobox]');
  if (!field || !input) throw new Error(`no field ${testId}`);
  return { field, input };
};
const chipLabels = (field: HTMLElement) =>
  [...field.querySelectorAll('[data-slot=combobox-chip-label]')].map((label) => label.textContent);
/** Waits until the list is open and done with its open transition. */
async function openList() {
  return waitFor(() => {
    const popup = document.querySelector<HTMLElement>('[data-slot=combobox-content]');
    if (!popup) throw new Error('no list');
    expect(popup).toHaveAttribute('data-open');
    expect(popup).not.toHaveAttribute('data-starting-style');
    // The open transition scales the popup: positions are final once it ends.
    expect(popup.getAnimations({ subtree: true })).toHaveLength(0);
    return popup;
  });
}
/** Closes the open list and waits until it is gone. */
async function closeList() {
  const input = document.activeElement;
  if (!(input instanceof HTMLInputElement) || input.getAttribute('role') !== 'combobox') {
    await userEvent.click(document.body);
  } else {
    await userEvent.keyboard('{Escape}');
  }
  await waitFor(() => expect(document.querySelector('[data-slot=combobox-content][data-open]')).toBeNull());
  await waitFor(() => expect(document.querySelector('[data-slot=multi-select] [aria-hidden=true]:has(input)')).toBeNull());
}
const highlightedRow = () => document.querySelector<HTMLElement>('[data-slot=combobox-item][data-highlighted]');
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Samples a box every frame while `action` runs and for `settle` ms after,
 * and returns every distinct height and top it had.
 */
async function sampleFrames(element: () => HTMLElement | null, action: () => Promise<void>, settle = 450) {
  const heights = new Set<number>();
  const tops = new Set<number>();
  let running = true;
  const tick = () => {
    const rect = element()?.getBoundingClientRect();
    if (rect) {
      heights.add(Math.round(rect.height * 10) / 10);
      tops.add(Math.round(rect.top * 10) / 10);
    }
    if (running) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  await action();
  await pause(settle);
  running = false;
  return { heights: [...heights], tops: [...tops] };
}

// ---------------------------------------------------------------------------
// Stories
// ---------------------------------------------------------------------------

/** Simplest case: an array of strings. The item is both the label and the value. */
export const Default: Story = {
  render: function MultiSelectDefault() {
    return (
      <LabelledField label="Fruits">
        {(id) => (
          <MultiSelect
            id={id}
            className="w-[320px]"
            items={fruits}
            defaultValue={['Banana']}
            placeholder="Search fruits…"
          />
        )}
      </LabelledField>
    );
  },
};

/**
 * Facet values, searched on the server and grouped by facet, in a 320px and
 * a 720px card. The chips stay on one line; the ones that do not fit go
 * behind "+N", whose tooltip names them.
 */
export const FacetValues: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="p-10">
      <CardPair narrow={{ defaultValue: TWO }} wide={{ defaultValue: FIVE }} />
    </div>
  ),
};

/** Many picked values: a "+N" chip stands in for the ones that do not fit. Hover it for the list. */
export const ManyPicked: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="p-10">
      <CardPair narrow={{ defaultValue: EIGHT }} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const { field } = fieldIn(canvasElement, 'field-320');
    const count = field.querySelector<HTMLElement>('[data-slot=combobox-chip-count]');
    await expect(count).not.toBeNull();
    const shown = chipLabels(field).length;
    await expect(count).toHaveAccessibleName(`${EIGHT.length - shown} more`);
    await expect(field.offsetHeight).toBe(34);
    await userEvent.hover(count as HTMLElement);
    const tooltip = await body().findByRole('list', {}, { timeout: 2000 });
    await expect(within(tooltip).getAllByRole('listitem')[0]).toHaveTextContent(/·/);
  },
};

/** Long labels shorten with "…"; a chip never wraps or pushes the field wider. */
export const LongLabels: Story = {
  render: function MultiSelectLongLabels() {
    const items = [
      'Organic fair-trade single-origin Ethiopian coffee beans',
      'Stainless steel vacuum-insulated travel mug with lid',
      'Short',
    ];
    return (
      <LabelledField label="Products">
        {(id) => <MultiSelect id={id} className="w-[320px]" items={items} defaultValue={items} />}
      </LabelledField>
    );
  },
  play: async ({ canvasElement }) => {
    const field = canvasElement.querySelector<HTMLElement>('[data-slot=multi-select]') as HTMLElement;
    const label = field.querySelector<HTMLElement>('[data-slot=combobox-chip-label]') as HTMLElement;
    await expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    await expect(field.offsetHeight).toBe(34);
    await expect(field.offsetWidth).toBe(320);
  },
};

/** A narrow field: two picks, then "+N" from the third. */
export const Narrow: Story = {
  render: () => (
    <div className="w-[320px]">
      <Field>
        <FacetValuesField defaultValue={FIVE} />
      </Field>
    </div>
  ),
};

/**
 * Server search. `onSearchChange` gets the typed text and `items` are the
 * results; `isLoading` turns the chevrons into a spinner while the previous
 * results stay. Enter picks nothing until the new results arrive.
 */
export const AsyncSearch: Story = {
  render: () => (
    <div className="w-[480px] pb-80">
      <Field>
        <FacetValuesField defaultValue={TWO} />
      </Field>
    </div>
  ),
};

/** A search that does not come back: the previous results stay and the chevrons spin. */
export const SearchLoading: Story = {
  parameters: { layout: 'fullscreen' },
  render: function MultiSelectSearchLoading() {
    const hold = React.useCallback((search: string) => search === 'nik', []);
    return (
      <div className="p-10">
        <CardPair narrow={{ defaultValue: TWO, hold }} />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const { field, input } = fieldIn(canvasElement, 'field-720');
    await userEvent.click(input);
    await userEvent.keyboard('ni');
    await body().findByRole('option', { name: 'Nikon' }, { timeout: 2000 });
    await waitFor(() => expect(body().queryByRole('option', { name: 'Apple' })).toBeNull());
    await userEvent.keyboard('k');
    await waitFor(() => expect(field.querySelector('[data-slot=combobox-chips-loading]')).not.toBeNull());
    // The previous results stay; no loading row replaces them.
    await expect(body().getByRole('option', { name: 'Nikon' })).toBeVisible();
    await expect(document.querySelector('[data-slot=combobox-loading]')).toBeNull();
    // No row shows as highlighted, and none is announced as active.
    await expect(input).not.toHaveAttribute('aria-activedescendant');
    await expect(document.querySelector('[data-slot=combobox-list]')).toHaveAttribute('data-quiet');
    // Enter picks nothing while the search loads.
    await userEvent.keyboard('{Enter}');
    await expect(chipLabels(field)).toEqual(['Apple', 'Electronics']);
    // Close the list: while it is open, Base UI hides the rest of the page,
    // the other field included, from assistive technology.
    await closeList();
  },
};

/** Object items: `itemToLabel` names the property to show, `itemToValue` the one to store. */
export const ObjectItems: Story = {
  render: function MultiSelectObjectItems() {
    return (
      <LabelledField label="Users">
        {(id) => (
          <MultiSelect
            id={id}
            className="w-[320px]"
            items={users}
            itemToLabel="name"
            itemToValue="id"
            defaultValue={[1, 3]}
            placeholder="Assign users"
          />
        )}
      </LabelledField>
    );
  },
};

/** Controlled usage: the parent owns the array of picked values. */
export const Controlled: Story = {
  render: function MultiSelectControlled() {
    const [value, setValue] = React.useState<(string | number)[]>(['Apple', 'Grapes']);
    return (
      <div className="flex w-[320px] flex-col gap-2">
        <LabelledField label="Fruits">
          {(id) => <MultiSelect id={id} items={fruits} value={value} onValueChange={setValue} />}
        </LabelledField>
        <p className="text-muted-foreground text-sm">
          {value.length > 0 ? `Picked: ${value.join(', ')}` : 'Nothing picked'}
        </p>
      </div>
    );
  },
};

/** Disabled: no input, no remove buttons, no list. */
export const Disabled: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="p-10">
      <CardPair narrow={{ defaultValue: TWO, disabled: true }} wide={{ defaultValue: EIGHT, disabled: true }} />
    </div>
  ),
};

/** Error state: `aria-invalid` on the input turns the field's hairline destructive. */
export const Invalid: Story = {
  render: () => (
    <div className="w-[320px]">
      <FacetCard width={320} error="Pick at least one value." />
    </div>
  ),
};

/**
 * The first load: `items` is `undefined`. A picked value shows as a skeleton
 * (its label comes with the options), and the open list shows a loading row,
 * one option tall. Here the options arrive 800 ms after the input is focused.
 * The field keeps its height.
 */
export const FirstLoad: Story = {
  render: function MultiSelectFirstLoad() {
    const [items, setItems] = React.useState<User[] | undefined>(undefined);
    const started = React.useRef(false);
    return (
      <LabelledField label="Reviewers">
        {(id) => (
          <div
            className="w-[400px]"
            onFocus={() => {
              if (started.current) return;
              started.current = true;
              setTimeout(() => setItems(users), 800);
            }}
          >
            <MultiSelect<User> id={id} items={items} itemToValue="id" itemToLabel="name" defaultValue={[2, 3]} />
          </div>
        )}
      </LabelledField>
    );
  },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox', { name: 'Reviewers' });
    const field = input.closest<HTMLElement>('[data-slot=multi-select]') as HTMLElement;
    await expect(field.querySelector('[data-slot=multi-select-value-skeleton]')).not.toBeNull();
    await expect(input).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(input);
    const loadingRow = await waitFor(() => {
      const row = document.querySelector<HTMLElement>('[data-slot=combobox-loading]');
      if (!row) throw new Error('no loading row yet');
      return row;
    });
    const loadingRowHeight = loadingRow.offsetHeight;
    const option = await body().findByRole('option', { name: 'Alan Turing' }, { timeout: 3000 });
    await expect(option.offsetHeight).toBe(loadingRowHeight);
    await expect(chipLabels(field)).toEqual(['Alan Turing', 'Grace Hopper']);
    await expect(input).not.toHaveAttribute('aria-busy');
    await expect(field.offsetHeight).toBe(34);
  },
};

/** The options never arrive: the skeleton in the field and the list's loading row. */
export const FirstLoadHeld: Story = {
  tags: ['!autodocs'],
  render: () => (
    <LabelledField label="Reviewers">
      {(id) => (
        <div className="w-[320px]">
          <MultiSelect<User> id={id} items={undefined} itemToValue="id" itemToLabel="name" defaultValue={[2, 3]} />
        </div>
      )}
    </LabelledField>
  ),
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox', { name: 'Reviewers' });
    await userEvent.click(input);
    await waitFor(() => expect(document.querySelector('[data-slot=combobox-loading]')).not.toBeNull());
  },
};

// ---------------------------------------------------------------------------
// Behaviour tests (play functions)
// ---------------------------------------------------------------------------

/**
 * A pick clears the typed text: the list is back to all results, the focus
 * stays in the input, and no row shows as highlighted. Enter does nothing
 * until the user types or uses the arrow keys. Removing a chip keeps the text.
 */
export const PickClearsTheSearch: Story = {
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  render: FacetValues.render,
  play: async ({ canvasElement }) => {
    const { field, input } = fieldIn(canvasElement, 'field-720');
    await userEvent.click(input);
    await openList();
    await userEvent.keyboard('re');
    // Typing highlights the first result.
    await waitFor(() => expect(highlightedRow()).toHaveTextContent('Furniture'), { timeout: 2000 });
    await userEvent.keyboard('{Enter}');
    await expect(chipLabels(field)).toContain('Furniture');
    await expect(input).toHaveValue('');
    await expect(input).toHaveFocus();
    await body().findByRole('option', { name: 'Photo' }, { timeout: 2000 });
    // No row shows as highlighted, and the input points at none.
    await expect(input).not.toHaveAttribute('aria-activedescendant');
    const row = highlightedRow();
    // A held row looks like every other row.
    const plain = document.querySelector<HTMLElement>('[data-slot=combobox-item]:not([data-highlighted])');
    if (row && plain) await expect(getComputedStyle(row).backgroundColor).toBe(getComputedStyle(plain).backgroundColor);
    // Enter twice after a pick removes nothing.
    const before = chipLabels(field);
    await userEvent.keyboard('{Enter}{Enter}');
    await expect(chipLabels(field)).toEqual(before);
    // The first arrow shows the first row.
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(highlightedRow()).toHaveTextContent('Electronics'));
    await expect(input).toHaveAttribute('aria-activedescendant');
    // Removing a chip keeps the typed text.
    await userEvent.keyboard('sil');
    // While the list is open, Base UI hides the chips from assistive
    // technology, so the button is found by its name attribute.
    const remove = field.querySelector<HTMLElement>('[aria-label="Remove Apple"]') as HTMLElement;
    await userEvent.click(remove);
    await expect(input).toHaveValue('sil');
    await expect(chipLabels(field)).not.toContain('Apple');
    // Close the list: while it is open, Base UI hides the rest of the page,
    // the other field included, from assistive technology.
    await closeList();
  },
};

/**
 * Picking moves nothing, in any frame: the field stays 34px high and the
 * rows of the open list keep their place.
 */
export const PickMovesNothing: Story = {
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  render: FacetValues.render,
  play: async ({ canvasElement }) => {
    for (const testId of ['field-320', 'field-720']) {
      const { field, input } = fieldIn(canvasElement, testId);
      await userEvent.click(input);
      const popup = await openList();
      // A row in full view, so the click does not scroll the list.
      const furniture = () => body().queryByRole('option', { name: 'Furniture' });
      const rowTop = furniture()?.getBoundingClientRect().top;
      const popupTop = popup.getBoundingClientRect().top;
      const computers = body().getByRole('option', { name: 'Computers' });
      const fieldFrames = await sampleFrames(
        () => field,
        async () => {
          await userEvent.click(computers);
        },
      );
      await expect(fieldFrames.heights).toEqual([34]);
      await expect(fieldFrames.tops.length).toBe(1);
      await expect(furniture()?.getBoundingClientRect().top).toBe(rowTop);
      await expect(popup.getBoundingClientRect().top).toBe(popupTop);
      await expect(chipLabels(field).length + (field.querySelector('[data-slot=combobox-chip-count]') ? 1 : 0)).toBeGreaterThan(0);
      await closeList();
    }
  },
};

/**
 * The keyboard: Backspace in an empty search takes two presses, Escape with
 * the list closed keeps the values, Enter with no results keeps the list open.
 */
export const KeyboardRules: Story = {
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  render: FacetValues.render,
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const { field, input } = fieldIn(canvasElement, 'field-720');
    await waitFor(() => expect(chipLabels(field)).toHaveLength(5));
    const values = chipLabels(field);
    await userEvent.click(input);
    await openList();
    await userEvent.keyboard('{Escape}');
    // Escape with the list closed keeps every value.
    await userEvent.keyboard('{Escape}');
    await expect(chipLabels(field)).toEqual(values);
    // The first Backspace marks the last value, the second removes it.
    await userEvent.keyboard('{Backspace}');
    await waitFor(() => expect(field.querySelector('[data-armed]')).not.toBeNull());
    await expect(field.querySelector('[aria-live]')).toHaveTextContent('marked. Press Backspace again to remove it.');
    await expect(chipLabels(field)).toEqual(values);
    await userEvent.keyboard('{Backspace}');
    await expect(chipLabels(field)).toEqual(values.slice(0, -1));
    await expect(field.querySelector('[data-armed]')).toBeNull();
    // Typing drops the mark.
    await userEvent.keyboard('{Backspace}');
    await expect(field.querySelector('[data-armed]')).not.toBeNull();
    await userEvent.keyboard('zzz');
    await expect(field.querySelector('[data-armed]')).toBeNull();
    // Enter with no results picks nothing and keeps the list open.
    await body().findByText('No results.', {}, { timeout: 2000 });
    await userEvent.keyboard('{Enter}');
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    // Close the list: while it is open, Base UI hides the rest of the page,
    // the other field included, from assistive technology.
    await closeList();
  },
};

/**
 * Enter during a search waits for its results: typing and pressing Enter at
 * once picks nothing from the previous results. Here the search answers
 * after 600 ms.
 */
export const EnterWaitsForTheSearch: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="w-[480px] pb-80">
      <Field data-testid="field">
        <FacetValuesField defaultValue={TWO} delay={600} />
      </Field>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const { field, input } = fieldIn(canvasElement, 'field');
    await waitFor(() => expect(chipLabels(field)).toEqual(['Apple', 'Electronics']));
    await userEvent.click(input);
    await openList();
    await userEvent.keyboard('so{Enter}');
    await expect(chipLabels(field)).toEqual(['Apple', 'Electronics']);
    await waitFor(() => expect(highlightedRow()).toHaveTextContent('Sony'), { timeout: 2000 });
    await userEvent.keyboard('{Enter}');
    await expect(chipLabels(field)).toEqual(['Apple', 'Electronics', 'Sony']);
    // Close the list: while it is open, Base UI hides the rest of the page,
    // the other field included, from assistive technology.
    await closeList();
  },
};

/**
 * On open, Base UI holds the first picked value as the highlighted row. It
 * does not show, and the input does not point at it, so a screen reader does
 * not read it as active. The first arrow key shows it.
 */
export const HiddenHighlightOnOpen: Story = {
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  render: FacetValues.render,
  play: async ({ canvasElement }) => {
    const { input } = fieldIn(canvasElement, 'field-720');
    await userEvent.click(input);
    await openList();
    await expect(input).not.toHaveAttribute('aria-activedescendant');
    await userEvent.keyboard('{Enter}');
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
    await expect(highlightedRow()).not.toBeNull();
    // Close the list: while it is open, Base UI hides the rest of the page,
    // the other field included, from assistive technology.
    await closeList();
  },
};

/** Ends with the list open, so the accessibility check scans it. */
export const Open: Story = {
  tags: ['!autodocs'],
  render: Default.render,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox', { name: 'Fruits' }));
    await waitFor(() => expect(within(document.body).getByRole('listbox', { name: 'Fruits' })).toBeVisible());
  },
};
