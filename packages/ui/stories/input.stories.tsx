import './read-only-alternatives.css';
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

    for (const name of ['SKU', 'Note', 'Slug', 'Summary']) {
      const field = readOnly.getByRole<HTMLInputElement | HTMLTextAreaElement>('textbox', { name });
      const editableField = editable.getByRole('textbox', { name });
      const disabledField = disabled.getByRole('textbox', { name });
      const style = getComputedStyle(field);
      const paintedField = field.closest('[data-slot=input-group]') ?? field;
      const paintedEditable = editableField.closest('[data-slot=input-group]') ?? editableField;
      const paintedDisabled = disabledField.closest('[data-slot=input-group]') ?? disabledField;

      await expect(getComputedStyle(paintedField).backgroundColor).not.toBe(
        getComputedStyle(paintedEditable).backgroundColor,
      );
      await expect(getComputedStyle(paintedDisabled).backgroundColor).toBe(
        getComputedStyle(paintedEditable).backgroundColor,
      );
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

function SlugComparison({ option }: { option: 'fill' | 'border' }) {
  const [locked, setLocked] = useState(true);
  return (
    <section data-readonly-option={option} className="grid gap-3">
      <h3 className="text-sm font-semibold">{option === 'fill' ? 'A · Subtle fill' : 'B · Dashed border'}</h3>
      {(['Editable', 'Slug', 'Disabled'] as const).map((label) => (
        <label key={label} className="grid gap-1 text-sm">
          {label}
          <InputGroup>
            <InputGroupInput defaultValue="laptop" readOnly={label === 'Slug' && locked} disabled={label === 'Disabled'} />
          </InputGroup>
        </label>
      ))}
      <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setLocked(!locked)}>
        {locked ? 'Unlock slug' : 'Lock slug'}
      </Button>
    </section>
  );
}

export const ReadOnlyAlternatives: Story = {
  globals: { theme: 'light' },
  render: () => (
    <div className="mx-auto grid max-w-6xl gap-6">
      <figure className="grid gap-2">
        <figcaption className="text-sm font-semibold">Product slug in the Dashboard</figcaption>
        <img
          src={new URL('./assets/read-only-slug-comparison.png', import.meta.url).href}
          alt="Locked and unlocked Laptop slugs in light and dark themes. Option A changes the fill. Option B adds a dashed border. Editable and disabled references appear below."
          width={1100}
          height={587}
          className="h-auto w-full"
        />
      </figure>
      <LightAndDark>
        {() => (
          <div className="grid gap-6 lg:grid-cols-2">
            <SlugComparison option="fill" />
            <SlugComparison option="border" />
          </div>
        )}
      </LightAndDark>
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const section of canvasElement.querySelectorAll<HTMLElement>('[data-readonly-option]')) {
      const canvas = within(section);
      const slug = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Slug' });
      await expect(canvas.getByRole('textbox', { name: 'Disabled' })).toBeDisabled();
      await userEvent.click(slug);
      await expect(slug).toHaveFocus();
      await userEvent.keyboard('x');
      await expect(slug).toHaveValue('laptop');
      await userEvent.click(canvas.getByRole('button', { name: 'Unlock slug' }));
      await expect(slug).not.toHaveAttribute('readonly');
      await userEvent.click(canvas.getByRole('button', { name: 'Lock slug' }));
      await expect(slug).toHaveAttribute('readonly');
    }
    (document.activeElement as HTMLElement).blur();
  },
};
