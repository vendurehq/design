import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { SearchIcon } from 'lucide-react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  Field,
  FieldLabel,
  FieldReset,
  FieldDescription,
  FieldError,
  FieldContent,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '../src/components/atoms/field.tsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../src/components/atoms/card.tsx';
import { Label } from '../src/components/atoms/label.tsx';
import { Button } from '../src/components/atoms/button.tsx';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '../src/components/atoms/popover.tsx';
import { Checkbox } from '../src/components/atoms/checkbox.tsx';
import { Input } from '../src/components/atoms/input.tsx';
import { RadioGroup, RadioGroupItem } from '../src/components/atoms/radio-group.tsx';
import { Switch } from '../src/components/atoms/switch.tsx';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupTextarea,
} from '../src/components/atoms/input-group.tsx';
import { NativeSelect, NativeSelectOption } from '../src/components/atoms/native-select.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../src/components/atoms/select.tsx';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../src/components/atoms/table.tsx';
import { Textarea } from '../src/components/atoms/textarea.tsx';
import { DatePicker } from '../src/components/molecules/date-picker.tsx';

const meta = {
  title: 'Atoms/Forms/Field',
  component: Field,
  tags: ['autodocs'],
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Field>
      <FieldLabel htmlFor="email">Email</FieldLabel>
      <FieldContent>
        <Input id="email" placeholder="you@example.com" />
        <FieldDescription>We will never share your email.</FieldDescription>
      </FieldContent>
    </Field>
  ),
};

export const Horizontal: Story = {
  render: () => (
    <Field orientation="horizontal">
      <FieldLabel htmlFor="username">Username</FieldLabel>
      <FieldContent>
        <Input id="username" placeholder="johndoe" />
        <FieldDescription>Your public display name.</FieldDescription>
      </FieldContent>
    </Field>
  ),
};

export const WithError: Story = {
  render: () => (
    <Field data-invalid="true">
      <FieldLabel htmlFor="password-error">Password</FieldLabel>
      <FieldContent>
        <Input id="password-error" type="password" aria-invalid="true" />
        <FieldError>Password must be at least 8 characters.</FieldError>
      </FieldContent>
    </Field>
  ),
};

export const WithMultipleErrors: Story = {
  render: () => (
    <Field data-invalid="true">
      <FieldLabel htmlFor="password-errors">Password</FieldLabel>
      <FieldContent>
        <Input id="password-errors" type="password" aria-invalid="true" />
        <FieldError
          errors={[
            { message: 'Password must be at least 8 characters.' },
            { message: 'Password must contain a number.' },
          ]}
        />
      </FieldContent>
    </Field>
  ),
};

export const Responsive: Story = {
  render: () => (
    <Field orientation="responsive">
      <FieldLabel htmlFor="display-name">Display Name</FieldLabel>
      <FieldContent>
        <Input id="display-name" placeholder="Enter your name" />
        <FieldDescription>This is how others will see you.</FieldDescription>
      </FieldContent>
    </Field>
  ),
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
 * The label and the error use destructive-text, which reaches 4.5:1 on every
 * surface in both modes. Pinned to the light page theme.
 */
export const ErrorLightAndDark: Story = {
  globals: { theme: 'light' },
  render: () => (
    <LightAndDark>
      {(theme) => (
        <Field data-invalid="true">
          <FieldLabel>SKU</FieldLabel>
          <FieldContent>
            <Input aria-label={`SKU, ${theme}`} aria-invalid="true" />
            <FieldError>Enter a SKU.</FieldError>
          </FieldContent>
        </Field>
      )}
    </LightAndDark>
  ),
};

/**
 * An invalid field marks its label and its error with destructive-text. What
 * the user typed, the placeholder and the description keep their own colours,
 * above a field and beside it. Labels of a valid Field inside it stay normal.
 */
export const InvalidColors: Story = {
  render: () => (
    <Card className="w-full max-w-[760px]">
      <CardHeader>
        <CardTitle>New product</CardTitle>
        <CardDescription>Fix the marked fields to save.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <Field data-invalid>
          <FieldLabel htmlFor="invalid-sku">SKU</FieldLabel>
          <Input id="invalid-sku" defaultValue="TSHIRT RED M" />
          <FieldDescription>Unique per variant.</FieldDescription>
          <FieldError>Use letters, numbers and dashes only.</FieldError>
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor="invalid-name">Name</FieldLabel>
          <Input id="invalid-name" placeholder="Trail Runner GTX" />
          <FieldDescription>Shown on the product page.</FieldDescription>
          <FieldError errors={[{ message: 'Enter a name.' }]} />
        </Field>
        <Field data-invalid>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="invalid-summary" className="text-xs">Summary</FieldLabel>
            <span className="text-muted-foreground text-xs">English</span>
          </div>
          <Textarea id="invalid-summary" defaultValue="Waterproof trail shoe!!" />
          <FieldError
            errors={[{ message: 'Write at least 40 characters.' }, { message: 'Remove the exclamation marks.' }]}
          />
        </Field>
        <Field data-invalid>
          <FieldLabel id="invalid-description-label">Description</FieldLabel>
          <InputGroup className="h-auto">
            <div
              role="textbox"
              aria-multiline="true"
              aria-invalid="true"
              aria-labelledby="invalid-description-label"
              data-slot="input-group-control"
              contentEditable
              suppressContentEditableWarning
              className="min-h-16 w-full px-2.5 py-2 text-sm outline-none"
            >
              A <strong>grippy</strong> outsole for wet rock.
            </div>
          </InputGroup>
          <FieldError>Add the materials.</FieldError>
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor="invalid-category">Category</FieldLabel>
          <Select items={[{ value: 'archived', label: 'Winter 2024' }]} defaultValue="archived">
            <SelectTrigger id="invalid-category" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="archived">Winter 2024</SelectItem>
            </SelectContent>
          </Select>
          <FieldError>This category is archived.</FieldError>
        </Field>
        <Field data-invalid data-disabled="true">
          <FieldLabel htmlFor="invalid-barcode">Barcode (disabled)</FieldLabel>
          <Input id="invalid-barcode" defaultValue="4006381" disabled />
          <FieldError>The imported barcode is too short.</FieldError>
        </Field>
        <Field data-invalid orientation="horizontal" className="border-t pt-5 sm:col-span-2">
          <FieldContent>
            <FieldLabel htmlFor="invalid-stock">Stock level</FieldLabel>
            <FieldDescription>Units in the main warehouse.</FieldDescription>
            <FieldError>Enter a whole number.</FieldError>
          </FieldContent>
          <Input id="invalid-stock" defaultValue="12.5" className="w-28 sm:w-48" />
        </Field>
        <Field data-invalid orientation="horizontal" className="sm:col-span-2">
          <FieldContent>
            <FieldTitle id="invalid-delivery">Delivery</FieldTitle>
            <FieldError>Choose a delivery option.</FieldError>
          </FieldContent>
          <RadioGroup aria-labelledby="invalid-delivery" className="flex w-28 flex-col gap-2 sm:w-48">
            {(['Standard', 'Express'] as const).map((option) => (
              <Field key={option} orientation="horizontal">
                <RadioGroupItem id={`invalid-delivery-${option}`} value={option} />
                <FieldLabel htmlFor={`invalid-delivery-${option}`}>{option}</FieldLabel>
              </Field>
            ))}
          </RadioGroup>
        </Field>
      </CardContent>
    </Card>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const probe = document.createElement('span');
    canvasElement.append(probe);
    const colorOf = (className: string) => {
      probe.className = className;
      return getComputedStyle(probe).color;
    };
    const color = (element: Element, pseudo?: string) => getComputedStyle(element, pseudo).color;
    const red = colorOf('text-destructive-text');
    const normal = colorOf('text-foreground');
    const muted = colorOf('text-muted-foreground');
    const faint = colorOf('text-faint-foreground');
    probe.remove();
    await expect(red).not.toBe(normal);

    for (const label of [
      'SKU',
      'Name',
      'Summary',
      'Description',
      'Category',
      'Barcode (disabled)',
      'Stock level',
      'Delivery',
    ]) {
      await expect(color(canvas.getByText(label)), label).toBe(red);
    }
    const errors = canvas.getAllByRole('alert');
    await expect(errors).toHaveLength(8);
    for (const error of errors) await expect(color(error)).toBe(red);

    // The value the user entered is not an error message.
    for (const value of [...canvas.getAllByRole('textbox'), canvas.getByRole('combobox', { name: 'Category' })]) {
      await expect(color(value)).toBe(normal);
    }
    await expect(color(canvas.getByText('grippy'))).toBe(normal);
    await expect(color(canvas.getByRole('textbox', { name: 'Name' }), '::placeholder')).toBe(faint);
    for (const text of ['Unique per variant.', 'Shown on the product page.', 'Units in the main warehouse.', 'English']) {
      await expect(color(canvas.getByText(text)), text).toBe(muted);
    }
    for (const option of ['Standard', 'Express']) {
      await expect(color(canvas.getByText(option)), option).toBe(normal);
    }

    // Only the colour carries over: the control is still linked to its messages.
    const sku = canvas.getByRole('textbox', { name: 'SKU' });
    await expect(sku).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() =>
      expect(sku).toHaveAccessibleDescription('Unique per variant. Use letters, numbers and dashes only.'),
    );
  },
};

/**
 * Field wires its control: the input gets aria-describedby with the ids of the
 * FieldDescription and FieldError it renders, and aria-invalid while the Field
 * is data-invalid. No ids are passed by hand.
 */
export const ValidAndInvalid: Story = {
  globals: { theme: 'light' },
  render: () => (
    <LightAndDark>
      {(theme) => (
        <>
          <Field>
            <FieldLabel htmlFor={`sku-valid-${theme}`}>SKU</FieldLabel>
            <Input id={`sku-valid-${theme}`} defaultValue="TSHIRT-RED-M" />
            <FieldDescription>Unique per variant.</FieldDescription>
          </Field>
          <Field data-invalid="true">
            <FieldLabel htmlFor={`sku-invalid-${theme}`}>SKU</FieldLabel>
            <Input id={`sku-invalid-${theme}`} defaultValue="" />
            <FieldDescription>Unique per variant.</FieldDescription>
            <FieldError>Enter a SKU.</FieldError>
          </Field>
        </>
      )}
    </LightAndDark>
  ),
};

/**
 * The v3 field label and placeholder: a 12px, weight 500 label in the muted
 * text colour, 6px above its field, and a placeholder fainter than muted text.
 * An invalid field keeps its red label.
 */
export const LabelLook: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      <Field>
        <FieldLabel htmlFor="label-look-name">Name</FieldLabel>
        <Input id="label-look-name" placeholder="Acme Inc." />
      </Field>
      <Field data-invalid>
        <FieldLabel htmlFor="label-look-email">Email</FieldLabel>
        <Input id="label-look-email" aria-invalid placeholder="you@example.com" />
      </Field>
      <Field>
        <FieldLabel htmlFor="label-look-note">Note</FieldLabel>
        <Textarea id="label-look-note" placeholder="Visible to your team" />
      </Field>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const probe = document.createElement('span');
    canvasElement.append(probe);
    const colorOf = (className: string) => {
      probe.className = className;
      return getComputedStyle(probe).color;
    };

    const name = canvas.getByLabelText('Name');
    const label = canvas.getByText('Name');
    const style = getComputedStyle(label);
    await expect(style.fontSize).toBe('12px');
    await expect(style.fontWeight).toBe('500');
    await expect(style.color).toBe(colorOf('text-muted-foreground'));
    await expect(Math.round(name.getBoundingClientRect().top - label.getBoundingClientRect().bottom)).toBe(6);

    await expect(getComputedStyle(canvas.getByText('Email')).color).toBe(
      colorOf('text-destructive-text'),
    );

    const faint = colorOf('text-faint-foreground');
    await expect(faint).not.toBe(colorOf('text-muted-foreground'));
    for (const field of [name, canvas.getByLabelText('Note')]) {
      await expect(getComputedStyle(field, '::placeholder').color).toBe(faint);
    }
    probe.remove();
  },
};

const thresholdHelp =
  'Sets the stock level at which this variant counts as out of stock. With a negative value, customers can order it as a back-order.';

/**
 * The description is never larger than the label. Above its field the label
 * is 12px, and so is the description, also inside a FieldContent. Beside its
 * field (horizontal) the label is 14px, and the description stays 14px.
 */
export const DescriptionSize: Story = {
  render: () => (
    <div className="grid w-96 gap-6">
      <Field>
        <FieldLabel htmlFor="description-size-threshold">Out-of-stock threshold</FieldLabel>
        <Input id="description-size-threshold" defaultValue="0" />
        <FieldDescription>{thresholdHelp}</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="description-size-sku">SKU</FieldLabel>
        <FieldContent>
          <Input id="description-size-sku" defaultValue="WSH-01" />
          <FieldDescription>Unique within the channel.</FieldDescription>
        </FieldContent>
      </Field>
      <Field orientation="horizontal">
        <Checkbox id="description-size-track" defaultChecked />
        <FieldContent>
          <FieldLabel htmlFor="description-size-track">Track inventory</FieldLabel>
          <FieldDescription>Count stock for this variant.</FieldDescription>
        </FieldContent>
      </Field>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const size = (text: string) => getComputedStyle(canvas.getByText(text)).fontSize;
    await expect(size('Out-of-stock threshold')).toBe('12px');
    await expect(size(thresholdHelp)).toBe('12px');
    await expect(size('Unique within the channel.')).toBe('12px');
    await expect(size('Track inventory')).toBe('14px');
    await expect(size('Count stock for this variant.')).toBe('14px');
  },
};

/**
 * Every field in the v3 look, side by side: the field fill, a 1px inset
 * hairline, the 6px radius, 34px tall, and a 2px ring inside the field on
 * keyboard focus. The play function reads the computed styles.
 */
export const FieldLook: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      <Input aria-label="Name" placeholder="Name" />
      <Select items={[{ value: 'eur', label: 'Euro' }]}>
        <SelectTrigger aria-label="Currency" className="w-full">
          <SelectValue placeholder="Currency" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="eur">Euro</SelectItem>
        </SelectContent>
      </Select>
      <NativeSelect aria-label="Country" className="w-full">
        <NativeSelectOption value="at">Austria</NativeSelectOption>
      </NativeSelect>
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput aria-label="Search" placeholder="Search" />
      </InputGroup>
      <DatePicker aria-label="Ship date" />
      <Textarea aria-label="Note" placeholder="Note" />
      <InputGroup>
        <InputGroupInput aria-label="Coupon" aria-invalid defaultValue="SAVE" />
      </InputGroup>
      <InputGroup>
        <InputGroupTextarea aria-label="Reason" aria-invalid placeholder="Reason" />
      </InputGroup>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const probe = document.createElement('div');
    probe.className = 'bg-field inset-ring inset-ring-border';
    canvasElement.append(probe);
    const fields = [
      canvas.getByRole('textbox', { name: 'Name' }),
      canvas.getByRole('combobox', { name: 'Currency' }),
      canvas.getByRole('combobox', { name: 'Country' }),
      canvasElement.querySelector<HTMLElement>('[data-slot="input-group"]') as HTMLElement,
      canvas.getByRole('button', { name: /Pick a date/ }),
      canvas.getByRole('textbox', { name: 'Note' }),
    ];
    for (const field of fields) {
      const style = getComputedStyle(field);
      await expect(style.backgroundColor).toBe(getComputedStyle(probe).backgroundColor);
      await expect(style.boxShadow).toBe(getComputedStyle(probe).boxShadow);
      await expect(style.borderTopLeftRadius).toBe('8px');
      // No border: the fill reaches the edge, under the hairline.
      await expect(style.borderTopWidth).toBe('0px');
      if (field.tagName !== 'TEXTAREA') await expect(field.offsetHeight).toBe(34);
      // The text starts 10px in, as in an Input. An InputGroup starts with its addon.
      if (field.dataset.slot !== 'input-group') await expect(style.paddingLeft).toBe('10px');
    }

    // An InputGroup's leading icon starts 10px in, like the text in the others.
    const group = fields[3] as HTMLElement;
    const icon = group.querySelector('svg') as SVGElement;
    await expect(Math.round(icon.getBoundingClientRect().left - group.getBoundingClientRect().left)).toBe(10);

    // Select and NativeSelect put the chevron 10px from the edge, like the text.
    for (const select of [fields[1], fields[2]] as HTMLElement[]) {
      const chevron = (select.querySelector('svg') ?? select.parentElement?.querySelector('svg')) as SVGElement;
      await expect(Math.round(select.getBoundingClientRect().right - chevron.getBoundingClientRect().right)).toBe(10);
    }

    // A placeholder shown as text is as faint as a native one.
    probe.className = 'text-faint-foreground';
    const faint = getComputedStyle(probe).color;
    for (const placeholder of [
      canvas.getByText('Currency'),
      canvas.getByText('Pick a date'),
    ]) {
      await expect(getComputedStyle(placeholder).color).toBe(faint);
    }

    // An invalid control in an InputGroup turns the group's hairline red and
    // draws no edge of its own, so the field shows one red edge.
    probe.className = 'inset-ring inset-ring-destructive';
    for (const control of [canvas.getByRole('textbox', { name: 'Coupon' }), canvas.getByRole('textbox', { name: 'Reason' })]) {
      const group = control.closest<HTMLElement>('[data-slot="input-group"]') as HTMLElement;
      await expect(getComputedStyle(group).boxShadow).toBe(getComputedStyle(probe).boxShadow);
      // Tailwind composes shadow-none from zero-size layers: no length may be above 0.
      await expect(getComputedStyle(control).boxShadow).not.toMatch(/(^|\s)(0?\.\d*[1-9]|[1-9][\d.]*)px/);
    }
    probe.remove();

    // Keyboard focus rings the field 2px inside, over the hairline.
    const [name] = fields as [HTMLElement];
    await userEvent.tab();
    await waitFor(() => expect(getComputedStyle(name).outlineOffset).toBe('-2px'));
    await expect(getComputedStyle(name).outlineWidth).toBe('2px');
  },
};

/**
 * Fields on a card. The field fill is the `field` token: in light mode it is
 * lighter than `muted`, so an enabled field does not read as disabled on a
 * white card; in dark mode it is the `muted` value. A disabled field is the
 * same field at half opacity.
 */
export const FillOnCard: Story = {
  render: () => (
    <Card className="w-[560px]">
      <CardHeader>
        <CardTitle>Product details</CardTitle>
        <CardDescription>Shown on the storefront product page.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel htmlFor="fill-name">Name</FieldLabel>
            <Input id="fill-name" defaultValue="Trail Runner GTX" />
          </Field>
          <Field>
            <FieldLabel htmlFor="fill-category">Category</FieldLabel>
            <Select
              items={[
                { value: 'shoes', label: 'Running shoes' },
                { value: 'apparel', label: 'Apparel' },
              ]}
              defaultValue="shoes"
            >
              <SelectTrigger id="fill-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="shoes">Running shoes</SelectItem>
                <SelectItem value="apparel">Apparel</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field className="col-span-2">
            <FieldLabel htmlFor="fill-description">Description</FieldLabel>
            <Textarea id="fill-description" defaultValue="A waterproof trail shoe with a grippy outsole." />
          </Field>
          <Field>
            <FieldLabel htmlFor="fill-date">Available from</FieldLabel>
            <DatePicker id="fill-date" defaultValue="2026-12-01" className="max-w-none" />
          </Field>
          <Field>
            <FieldLabel htmlFor="fill-price">Price</FieldLabel>
            <InputGroup>
              <InputGroupAddon>$</InputGroupAddon>
              <InputGroupInput id="fill-price" defaultValue="149.00" inputMode="decimal" />
            </InputGroup>
          </Field>
          <Field>
            <FieldLabel htmlFor="fill-sku">SKU (disabled)</FieldLabel>
            <Input id="fill-sku" defaultValue="TR-GTX-42" disabled />
          </Field>
          <Field>
            <FieldLabel htmlFor="fill-barcode">Barcode (disabled)</FieldLabel>
            <Input id="fill-barcode" placeholder="None" disabled />
          </Field>
        </div>
      </CardContent>
    </Card>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const probe = document.createElement('div');
    canvasElement.append(probe);
    probe.className = 'bg-muted';
    const muted = getComputedStyle(probe).backgroundColor;
    probe.className = 'bg-field';
    const field = getComputedStyle(probe).backgroundColor;
    probe.remove();

    // Light: its own, lighter fill. Dark: the `muted` value.
    if (document.documentElement.classList.contains('dark')) await expect(field).toBe(muted);
    else await expect(field).not.toBe(muted);

    for (const control of [
      canvas.getByRole('textbox', { name: 'Name' }),
      canvas.getByRole('combobox', { name: 'Category' }),
      canvas.getByRole('textbox', { name: 'Description' }),
      canvas.getByRole('textbox', { name: 'Price' }).closest('[data-slot="input-group"]') as HTMLElement,
      canvas.getByRole('textbox', { name: 'SKU (disabled)' }),
    ]) {
      await expect(getComputedStyle(control).backgroundColor).toBe(field);
    }
    // Disabled is the same fill at half opacity.
    await expect(getComputedStyle(canvas.getByRole('textbox', { name: 'SKU (disabled)' })).opacity).toBe('0.5');
  },
};

/**
 * Choice cards: a FieldLabel around a Field with a checkbox, radio or switch
 * takes a border, and tints while its control is checked.
 */
export const ChoiceCards: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3">
      <FieldLabel htmlFor="card-checkbox">
        <Field orientation="horizontal">
          <Checkbox id="card-checkbox" />
          <FieldContent>Email me a receipt</FieldContent>
        </Field>
      </FieldLabel>
      <RadioGroup defaultValue="standard">
        {(['standard', 'express'] as const).map((value) => (
          <FieldLabel key={value} htmlFor={`card-${value}`}>
            <Field orientation="horizontal">
              <RadioGroupItem id={`card-${value}`} value={value} />
              <FieldContent>{value === 'standard' ? 'Standard delivery' : 'Express delivery'}</FieldContent>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
      <FieldLabel htmlFor="card-switch">
        <Field orientation="horizontal">
          <Switch id="card-switch" />
          <FieldContent>Gift wrap</FieldContent>
        </Field>
      </FieldLabel>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = (name: string) => canvas.getByText(name).closest('[data-slot=field-label]') as HTMLElement;
    // The untinted look, read from a card that starts unchecked.
    const plain = getComputedStyle(card('Gift wrap')).backgroundColor;
    const tinted = (name: string) => getComputedStyle(card(name)).backgroundColor !== plain;
    await expect(tinted('Standard delivery')).toBe(true);
    await expect(tinted('Express delivery')).toBe(false);
    await expect(tinted('Email me a receipt')).toBe(false);
    await expect(tinted('Gift wrap')).toBe(false);
    // A click anywhere on a card toggles its control.
    for (const name of ['Email me a receipt', 'Express delivery', 'Gift wrap']) {
      await userEvent.click(canvas.getByText(name));
    }
    await waitFor(() => expect(tinted('Email me a receipt')).toBe(true));
    await expect(tinted('Express delivery')).toBe(true);
    await expect(tinted('Standard delivery')).toBe(false);
    await expect(tinted('Gift wrap')).toBe(true);
  },
};

/**
 * A FieldSet around a table wider than its parent. The FieldSet fits the
 * parent and the table scrolls sideways in its own container. A browser
 * fieldset defaults to `min-inline-size: min-content`, which would stretch it
 * to the table; the play function fails if it does.
 */
export const WideTable: Story = {
  render: () => (
    <div data-testid="narrow-parent" className="w-[358px] rounded-lg border p-4">
      <FieldSet>
        <FieldLegend>Permissions</FieldLegend>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Resource</TableHead>
              <TableHead>Read</TableHead>
              <TableHead>Create</TableHead>
              <TableHead>Update</TableHead>
              <TableHead>Delete</TableHead>
              <TableHead>Manage access</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {['Projects', 'Deployments', 'Environments'].map((resource) => (
              <TableRow key={resource}>
                <TableCell className="whitespace-nowrap">{resource}</TableCell>
                {['Read', 'Create', 'Update', 'Delete', 'Manage access'].map((action) => (
                  <TableCell key={action} className="whitespace-nowrap">
                    <Checkbox aria-label={`${resource} ${action}`} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </FieldSet>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const parent = canvas.getByTestId('narrow-parent');
    const fieldset = canvasElement.querySelector<HTMLElement>('[data-slot="field-set"]') as HTMLElement;
    const container = canvasElement.querySelector<HTMLElement>('[data-slot="table-container"]') as HTMLElement;
    // The FieldSet stays inside the parent's content box.
    await expect(Math.round(fieldset.getBoundingClientRect().right)).toBeLessThanOrEqual(
      Math.round(parent.getBoundingClientRect().right - 16),
    );
    // The table is wider than the FieldSet and scrolls in its own container.
    await expect(container.scrollWidth).toBeGreaterThan(container.clientWidth);
    await expect(getComputedStyle(container).overflowX).toBe('auto');
  },
};

/** Wrap the tools of a composite field in FieldReset. Keep the value and its messages in the Field. */
export const CompositeField: Story = {
  render: () => (
    <Field data-invalid className="w-96">
      <FieldLabel htmlFor="product-description">Description</FieldLabel>
      <FieldReset>
        <div className="flex items-center gap-2">
          <Label htmlFor="text-style">Text style</Label>
          <NativeSelect id="text-style">
            <NativeSelectOption>Paragraph</NativeSelectOption>
            <NativeSelectOption>Heading</NativeSelectOption>
          </NativeSelect>
          <Popover>
            <PopoverTrigger render={<Button variant="outline" />}>Insert link</PopoverTrigger>
            <PopoverContent>
              <PopoverTitle>Insert link</PopoverTitle>
              <div className="grid gap-1.5">
                <Label htmlFor="link-text">Link text</Label>
                <Input id="link-text" />
              </div>
              <Field data-invalid>
                <FieldLabel htmlFor="link-url">URL</FieldLabel>
                <Input id="link-url" defaultValue="https://" />
                <FieldError>Enter a complete URL.</FieldError>
              </Field>
            </PopoverContent>
          </Popover>
        </div>
      </FieldReset>
      <Textarea id="product-description" />
      <FieldDescription>Shown on the product page.</FieldDescription>
      <FieldError>Enter a description.</FieldError>
    </Field>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const value = canvas.getByRole('textbox', { name: 'Description' });
    const style = canvas.getByRole('combobox', { name: 'Text style' });
    await waitFor(() => expect(value).toHaveAccessibleDescription('Shown on the product page. Enter a description.'));
    await expect(value).toHaveAttribute('aria-invalid', 'true');
    await expect(style).not.toHaveAttribute('aria-invalid');
    await expect(style).not.toHaveAccessibleDescription();
    await expect(getComputedStyle(value).color).toBe(getComputedStyle(canvasElement).color);
    await expect(getComputedStyle(canvas.getByText('Text style')).color).toBe(getComputedStyle(canvasElement).color);
    await expect(getComputedStyle(style).boxShadow).not.toBe(getComputedStyle(value).boxShadow);

    await userEvent.click(canvas.getByRole('button', { name: 'Insert link' }));
    const popup = within(await within(canvasElement.ownerDocument.body).findByRole('dialog', { name: 'Insert link' }));
    const linkText = popup.getByRole('textbox', { name: 'Link text' });
    await expect(linkText).not.toHaveAttribute('aria-invalid');
    await expect(linkText).not.toHaveAccessibleDescription();
    const url = popup.getByRole('textbox', { name: 'URL' });
    await expect(url).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(url).toHaveAccessibleDescription('Enter a complete URL.'));
    await expect(value).toHaveAccessibleDescription('Shown on the product page. Enter a description.');
    await userEvent.keyboard('{Escape}');
  },
};
