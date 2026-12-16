import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';
import { type ReactNode, useState } from 'react';
import { FieldLabel } from '../src/components/atoms/field.tsx';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
} from '../src/components/atoms/input-group.tsx';
import { Input } from '../src/components/atoms/input.tsx';
import { Textarea } from '../src/components/atoms/textarea.tsx';

const meta = {
  title: 'Atoms/Forms/Input',
  component: Input,
  tags: ['autodocs'],
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { 'aria-label': 'Email' },
};

/**
 * `size="sm"` is 28px, the height of a small Button, so a field and a button
 * in one dense row line up. Both have the 8px control corner.
 */
export const Small: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Input size="sm" aria-label="Search" placeholder="Search" className="w-56" />
      <Button size="sm">Search</Button>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Search' });
    const button = canvas.getByRole('button', { name: 'Search' });
    await expect(input.offsetHeight).toBe(28);
    await expect(input.offsetHeight).toBe(button.offsetHeight);
    await expect(getComputedStyle(input).borderTopLeftRadius).toBe(getComputedStyle(button).borderTopLeftRadius);
  },
};

export const WithPlaceholder: Story = {
  args: { 'aria-label': 'Email', placeholder: 'Enter your email...' },
};

export const Disabled: Story = {
  args: { 'aria-label': 'Email', placeholder: 'Disabled input', disabled: true },
};

export const WithValue: Story = {
  args: { 'aria-label': 'Email', defaultValue: 'hello@vendure.io', type: 'email' },
};

/**
 * `type="number"` shows no browser arrows, at rest, on hover or on focus. The
 * Up and Down keys still step the value, and `min`, `max` and `step` still
 * validate it.
 */
export const NumberField: Story = {
  name: 'Number',
  render: () => (
    <div className="flex w-64 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <FieldLabel htmlFor="number-on-hand">On hand</FieldLabel>
        <Input id="number-on-hand" type="number" min={0} max={500} step={1} defaultValue={100} className="text-right tabular-nums" />
      </div>
      <div className="flex flex-col gap-1">
        <FieldLabel htmlFor="number-weight">Weight (kg)</FieldLabel>
        <Input id="number-weight" type="number" min={0} step={0.5} defaultValue={2.5} />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const onHand = canvas.getByRole<HTMLInputElement>('spinbutton', { name: 'On hand' });
    const weight = canvas.getByRole<HTMLInputElement>('spinbutton', { name: 'Weight (kg)' });

    for (const field of [onHand, weight]) {
      await expect(getComputedStyle(field).appearance).toBe('textfield');
      await expect(field.offsetHeight).toBe(34);
    }

    await userEvent.clear(onHand);
    await userEvent.type(onHand, '501');
    await expect(onHand).toHaveValue(501);
    await expect(onHand.validity.rangeOverflow).toBe(true);
    await userEvent.clear(onHand);
    await userEvent.type(onHand, '100');
    await expect(onHand).toBeValid();
    onHand.blur();
  },
};

function FieldStates() {
  const [locked, setLocked] = useState(true);

  return (
    <div className="grid gap-6 rounded-lg bg-surface p-6 sm:grid-cols-3">
      {(['Editable', 'Read-only', 'Disabled'] as const).map((state) => {
        const readOnly = state === 'Read-only';
        const disabled = state === 'Disabled';

        return (
          <section key={state} aria-label={state} className="flex min-w-0 flex-col gap-3">
            <h2 className="text-sm font-semibold">{state}</h2>
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor={`sku-${state}`}>SKU</FieldLabel>
              <Input id={`sku-${state}`} defaultValue="TS-100" readOnly={readOnly} disabled={disabled} />
            </div>
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor={`note-${state}`}>Note</FieldLabel>
              <Textarea id={`note-${state}`} defaultValue="Limited edition" readOnly={readOnly} disabled={disabled} />
            </div>
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor={`slug-${state}`}>Slug</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id={`slug-${state}`}
                  defaultValue="linen-shirt"
                  readOnly={readOnly && locked}
                  disabled={disabled}
                />
                {readOnly && (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton onClick={() => setLocked((value) => !value)}>
                      {locked ? 'Unlock' : 'Lock'}
                    </InputGroupButton>
                  </InputGroupAddon>
                )}
              </InputGroup>
            </div>
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor={`summary-${state}`}>Summary</FieldLabel>
              <InputGroup>
                <InputGroupTextarea
                  id={`summary-${state}`}
                  defaultValue="Organic linen"
                  readOnly={readOnly}
                  disabled={disabled}
                />
              </InputGroup>
            </div>
          </section>
        );
      })}
    </div>
  );
}

export const ReadOnly: Story = {
  render: () => <FieldStates />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const editable = within(canvas.getByRole('region', { name: 'Editable' }));
    const readOnly = within(canvas.getByRole('region', { name: 'Read-only' }));
    const disabled = within(canvas.getByRole('region', { name: 'Disabled' }));

    // The fills are foreground tints; their alpha is the visible step.
    const alphaOf = (element: Element) =>
      Number(/\/\s*([\d.]+)\)$/.exec(getComputedStyle(element).backgroundColor)?.[1] ?? 1);
    const painted = (element: Element) => element.closest('[data-slot=input-group]') ?? element;
    const root = document.documentElement;
    const wasDark = root.classList.contains('dark');

    for (const dark of [false, true]) {
      root.classList.toggle('dark', dark);
      const sample = document.createElement('span');
      sample.style.backgroundColor = 'var(--field-readonly)';
      canvasElement.append(sample);
      const readOnlyFill = getComputedStyle(sample).backgroundColor;
      sample.remove();

      for (const name of ['SKU', 'Note', 'Slug', 'Summary']) {
        const field = painted(readOnly.getByRole('textbox', { name }));
        const editableField = painted(editable.getByRole('textbox', { name }));
        const disabledField = painted(disabled.getByRole('textbox', { name }));

        await expect(getComputedStyle(field).backgroundColor).toBe(readOnlyFill);
        // At least 4 points of foreground above the editable fill, in each theme.
        await expect(alphaOf(field) - alphaOf(editableField)).toBeGreaterThanOrEqual(0.04);
        await expect(getComputedStyle(disabledField).backgroundColor).toBe(
          getComputedStyle(editableField).backgroundColor,
        );
      }
    }
    root.classList.toggle('dark', wasDark);

    for (const name of ['SKU', 'Note', 'Slug', 'Summary']) {
      const field = readOnly.getByRole<HTMLInputElement | HTMLTextAreaElement>('textbox', { name });
      const editableField = editable.getByRole('textbox', { name });
      const disabledField = disabled.getByRole('textbox', { name });
      const style = getComputedStyle(field);

      await expect(style.color).toBe(getComputedStyle(editableField).color);
      await expect(style.opacity).toBe('1');
      await expect(style.cursor).toBe('default');
      await expect(disabledField).toBeDisabled();

      const value = field.value;
      await userEvent.click(field);
      await expect(field).toHaveFocus();
      await userEvent.keyboard('x');
      await expect(field).toHaveValue(value);
      field.select();
      await expect(field.selectionStart).toBe(0);
      await expect(field.selectionEnd).toBe(value.length);
      field.setSelectionRange(0, 0);
    }

    const group = readOnly.getByRole('textbox', { name: 'Slug' }).closest<HTMLElement>('[data-slot=input-group]')!;
    const editableGroup = editable.getByRole('textbox', { name: 'Slug' }).closest<HTMLElement>('[data-slot=input-group]')!;
    await userEvent.click(readOnly.getByRole('button', { name: 'Unlock' }));
    await expect(getComputedStyle(group).backgroundColor).toBe(getComputedStyle(editableGroup).backgroundColor);
    await userEvent.click(readOnly.getByRole('button', { name: 'Lock' }));
    (document.activeElement as HTMLElement).blur();
  },
};

export const File: Story = {
  args: { 'aria-label': 'Attachment', type: 'file' },
};

type Theme = 'light' | 'dark';

/** Renders the children once in light and once in dark, side by side. */
function LightAndDark({ children }: { children: (theme: Theme) => ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-6">
      {(['light', 'dark'] as const).map((theme) => (
        <div key={theme} className={theme === 'dark' ? 'dark' : undefined}>
          <div className="bg-background text-foreground flex flex-col gap-4 rounded-lg border p-6">
            <p className="text-sm font-medium">{theme === 'dark' ? 'Dark' : 'Light'}</p>
            {children(theme)}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Rest and invalid (`aria-invalid`), in light and dark. Invalid swaps the 1px
 * inset hairline for `destructive`; focus thickens it to 2px.
 * Pinned to the light page theme so the left panel stays light.
 */
export const Invalid: Story = {
  globals: { theme: 'light' },
  render: () => (
    <LightAndDark>
      {(theme) => (
        <>
          <Input aria-label={`Email, ${theme}`} placeholder="Email" />
          <Input aria-label={`Email, invalid, ${theme}`} aria-invalid defaultValue="not-an-email" />
        </>
      )}
    </LightAndDark>
  ),
};
