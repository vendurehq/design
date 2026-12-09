import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { Checkbox } from '../src/components/atoms/checkbox.tsx';
import { Label } from '../src/components/atoms/label.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../src/components/atoms/select.tsx';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
} from '../src/components/atoms/combobox.tsx';
import { MultiSelect } from '../src/components/molecules/multi-select.tsx';

/**
 * Guidance, not props. When MultiSelect is the right multi-value control versus
 * a checkbox group, a single Select, or a searchable combobox, and how the
 * chosen values read in the field. For the component API and its
 * props, see the MultiSelect stories.
 */
const meta = {
  title: 'Molecules/MultiSelect/Guidance',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

// ── shared primitives (copied per guidance file, not imported) ───────────────

function Section({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-10">
      <h2 className="mb-1 text-lg font-semibold tracking-tight">{title}</h2>
      {intro ? <p className="text-muted-foreground mb-4 max-w-2xl text-sm">{intro}</p> : null}
      {children}
    </section>
  );
}

function Example({
  verdict,
  caption,
  children,
}: {
  verdict: 'do' | 'dont';
  caption: string;
  children: ReactNode;
}) {
  const isDo = verdict === 'do';
  return (
    <div className="rounded-lg border p-4">
      <p
        className={`mb-3 text-xs font-semibold uppercase tracking-wide ${
          isDo ? 'text-success-subtle-foreground' : 'text-destructive-subtle-foreground'
        }`}
      >
        {isDo ? 'Do' : "Don't"}
      </p>
      <div className="flex flex-wrap items-start gap-2">{children}</div>
      <p className="text-muted-foreground mt-3 text-sm">{caption}</p>
    </div>
  );
}

// ── data ─────────────────────────────────────────────────────────────────────

/** A bounded, closed set: the case MultiSelect is built for. */
const channels = [
  'Default',
  'B2C Europe',
  'B2C North America',
  'Wholesale',
  'Retail',
  'Marketplace',
];

/** A small, fixed set that reads best fully visible (a checkbox group). */
const exportColumns = ['Orders', 'Customers', 'Products'];

type Control = {
  control: string;
  picks: string;
  reach: string;
  sibling?: string;
};

const CONTROLS: Control[] = [
  {
    control: 'Checkbox group',
    picks: 'Several',
    reach:
      'A small, fixed set (roughly six or fewer) where seeing every option at once matters and the page has room for them. No collapsing, no summary to read.',
  },
  {
    control: 'MultiSelect',
    picks: 'Several',
    reach:
      'Several values from a managed set of any length. Type to search; search large sets on the server. The picks are chips on one line, and the rest go behind a “+N” chip.',
  },
  {
    control: 'Select',
    picks: 'Exactly one',
    reach:
      'Only one answer is valid. A multi-value affordance invites a mistake the data model will reject.',
    sibling: 'atoms/Select',
  },
  {
    control: 'Combobox (searchable)',
    picks: 'Exactly one',
    reach:
      'One value from a list long enough that people need to type to find it, or one that is fetched async.',
    sibling: 'atoms/Combobox',
  },
  {
    control: 'ComboboxFreeText',
    picks: 'One, open',
    reach:
      'An open vocabulary: values the user can invent (tags, ad-hoc labels), not a fixed list. MultiSelect can only offer the values you pass in items.',
    sibling: 'molecules/ComboboxFreeText',
  },
];

const RULES: { rule: string; body: string }[] = [
  {
    rule: 'Closed set only',
    body: 'Every selectable value must exist in items. There is no "add new" affordance; for user-invented values, use ComboboxFreeText.',
  },
  {
    rule: 'Search large sets on the server',
    body: 'MultiSelect filters items as the user types. For a large or fetched set, pass onSearchChange and give the results as items, with isLoading while they load, and pass the saved values as selectedItems.',
  },
  {
    rule: 'Give objects a stable value',
    body: 'When items are objects, pass itemToValue (e.g. itemToValue="id") so a selection survives the items array being recreated on the next render.',
  },
];

/** The don't: a chips field built from Combobox parts, which wraps. */
function WrappingChips({ id, values }: { id: string; values: string[] }) {
  return (
    <Combobox items={values} multiple defaultValue={values}>
      <ComboboxChips className="w-[260px] flex-wrap">
        {values.map((value) => (
          <ComboboxChip key={value}>{value}</ComboboxChip>
        ))}
        <ComboboxChipsInput id={id} />
      </ComboboxChips>
    </Combobox>
  );
}

// ── 1 · choosing the control ─────────────────────────────────────────────────

export const ChoosingTheControl: Story = {
  name: '1 · Which multi-value control',
  render: () => (
    <div className="text-foreground max-w-4xl p-1">
      <Section
        title="Pick the control before the component"
        intro="MultiSelect is one point on a spectrum of value-picking controls. Choose by two questions: how many values, and is the set fixed and known. MultiSelect owns several values from a managed set, short or long."
      >
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="text-muted-foreground border-b text-xs uppercase tracking-wide">
                <th className="p-3 font-medium">Control</th>
                <th className="p-3 font-medium">Picks</th>
                <th className="p-3 font-medium">Reach for it when</th>
              </tr>
            </thead>
            <tbody>
              {CONTROLS.map(({ control, picks, reach, sibling }) => (
                <tr key={control} className="border-b align-top last:border-0">
                  <td className="p-3">
                    <span className="font-mono text-xs">{control}</span>
                    {sibling ? (
                      <span className="text-muted-foreground mt-0.5 block text-2xs">
                        {sibling}
                      </span>
                    ) : null}
                  </td>
                  <td className="text-muted-foreground p-3 text-xs">{picks}</td>
                  <td className="text-muted-foreground p-3 text-xs">{reach}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        title="The three closed-set controls, side by side"
        intro="All three take a known list. The count of options, and whether every option needs to stay visible, decides which one."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide">Checkbox group</p>
            <div className="flex flex-col gap-2">
              {exportColumns.map((col, i) => (
                <div key={col} className="flex items-center gap-2">
                  {/* The Checkbox atom puts `id` on its hidden input, so
                      `htmlFor` alone does not name the checkbox. */}
                  <Checkbox
                    id={`col-${col}`}
                    aria-labelledby={`col-${col}-label`}
                    defaultChecked={i === 0}
                  />
                  <Label
                    id={`col-${col}-label`}
                    htmlFor={`col-${col}`}
                    className="text-sm font-normal"
                  >
                    {col}
                  </Label>
                </div>
              ))}
            </div>
            <p className="text-muted-foreground mt-3 text-xs">
              Three fixed columns to export. Everything visible; nothing to open.
            </p>
          </div>

          <div className="rounded-lg border p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide">MultiSelect</p>
            <Label htmlFor="guidance-channels-1">Sales channels</Label>
            <MultiSelect
              id="guidance-channels-1"
              items={channels}
              defaultValue={['Default', 'B2C Europe']}
              placeholder="Assign channels"
            />
            <p className="text-muted-foreground mt-3 text-xs">
              Several sales channels from a closed list. The picks stay on one line.
            </p>
          </div>

          <div className="rounded-lg border p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide">Select</p>
            <Label htmlFor="guidance-tax-category" className="mb-2">
              Tax category
            </Label>
            <Select defaultValue="Standard">
              <SelectTrigger id="guidance-tax-category" className="w-full">
                <SelectValue placeholder="Tax category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Standard">Standard</SelectItem>
                <SelectItem value="Reduced">Reduced</SelectItem>
                <SelectItem value="Zero">Zero-rated</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-muted-foreground mt-3 text-xs">
              Exactly one tax category. Multi would model an impossible state.
            </p>
          </div>
        </div>
      </Section>
    </div>
  ),
};

// ── 2 · reading the selection ────────────────────────────────────────────────

export const ReadingTheSelection: Story = {
  name: '2 · Reading the selection',
  render: () => (
    <div className="text-foreground max-w-4xl p-1">
      <Section
        title="The field is one line of chips"
        intro="MultiSelect shows each pick as a chip on one line. The picks that do not fit go behind a “+N” chip, and its tooltip names them. The field stays 34px high however much is picked, and a pick moves nothing on the page. Do not build a chips field from Combobox parts that wraps onto new lines."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Example
            verdict="do"
            caption="Four channels in a 260px field: the chips that fit and a “+N” chip. Hover it for the rest."
          >
            <Label htmlFor="guidance-channels-2">Sales channels</Label>
            <MultiSelect
              id="guidance-channels-2"
              className="w-[260px]"
              items={channels}
              defaultValue={['Default', 'B2C Europe', 'Wholesale', 'Retail']}
              placeholder="Assign channels"
            />
          </Example>
          <Example
            verdict="dont"
            caption="A hand-built chips field: every pick that does not fit adds a line, so the form below jumps."
          >
            <Label htmlFor="guidance-channels-3">Sales channels</Label>
            <WrappingChips id="guidance-channels-3" values={channels} />
          </Example>
        </div>
      </Section>

      <Section
        title="Keep the field a stable width"
        intro="The field defaults to full width and does not grow with the picks. Give it a real width via className (a w-* class) whenever it sits in a toolbar or a form row, so the number of chips that fit does not change with the container."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Example
            verdict="do"
            caption="A pinned width. The chips that do not fit go behind “+N”; neighbouring fields never shift."
          >
            <Label htmlFor="guidance-channels-4">Sales channels</Label>
            <MultiSelect
              id="guidance-channels-4"
              className="w-[200px]"
              items={channels}
              defaultValue={['Default', 'B2C Europe', 'B2C North America']}
              placeholder="Assign channels"
            />
          </Example>
          <Example
            verdict="dont"
            caption="No pinned width in a row: the field stretches or shrinks with its container, and the chips behind “+N” change with it."
          >
            <Label htmlFor="guidance-channels-5">Sales channels</Label>
            <MultiSelect
              id="guidance-channels-5"
              items={channels}
              defaultValue={['Wholesale']}
              placeholder="Assign channels"
            />
          </Example>
        </div>
      </Section>
    </div>
  ),
};

// ── 3 · closed set vs open vocabulary ────────────────────────────────────────

export const ClosedSetVsOpen: Story = {
  name: '3 · Closed set vs open vocabulary',
  render: () => (
    <div className="text-foreground max-w-4xl p-1">
      <Section
        title="MultiSelect can only offer what you pass it"
        intro="Every value comes from items. The user can search them, but cannot add a value that is not there. That makes it right for a closed, known set, and wrong the moment the vocabulary is open."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Example
            verdict="do"
            caption="A closed, known set: the sales channels a product can belong to."
          >
            <Label htmlFor="guidance-channels-6">Sales channels</Label>
            <MultiSelect
              id="guidance-channels-6"
              className="w-[240px]"
              items={channels}
              defaultValue={['Default']}
              placeholder="Assign channels"
            />
          </Example>
          <Example
            verdict="dont"
            caption="Product tags a merchant invents are an open vocabulary: there is no fixed items list to pass. Reach for ComboboxFreeText."
          >
            <Label htmlFor="guidance-tags">Tags</Label>
            <MultiSelect
              id="guidance-tags"
              className="w-[240px]"
              items={['Sale', 'New', 'Clearance']}
              placeholder="Add tags…"
            />
          </Example>
        </div>
      </Section>

      <Section
        title="Three rules that keep it in its lane"
        intro="Cross-reference the sibling controls in prose: ComboboxFreeText for open vocabularies, the searchable Combobox for one value from a long list, and Select when only one answer is valid."
      >
        <div className="flex flex-col gap-3">
          {RULES.map(({ rule, body }) => (
            <div key={rule} className="border-l-2 pl-4">
              <h3 className="text-sm font-semibold">{rule}</h3>
              <p className="text-muted-foreground mt-1 text-sm">{body}</p>
            </div>
          ))}
        </div>
      </Section>
    </div>
  ),
};
