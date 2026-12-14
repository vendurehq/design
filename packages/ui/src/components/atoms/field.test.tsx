import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';

import { Checkbox } from './checkbox.tsx';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldReset,
  FieldSet,
  FieldTitle,
  fieldDescribedBy,
  mergeFieldControlProps,
} from './field.tsx';
import { Input } from './input.tsx';
import { Textarea } from './textarea.tsx';

// Static rendering runs no effects, so message registration (and with it the
// rendered aria-describedby) is covered through the pure helpers; the ids,
// aria-invalid and explicit-prop precedence are covered through markup.

function attr(html: string, slot: string, name: string): string | undefined {
  const tag = html.match(new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`))?.[0];
  return tag?.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
}

describe('fieldDescribedBy', () => {
  test('lists descriptions before errors, in mount order', () => {
    expect(
      fieldDescribedBy([
        { id: 'err', kind: 'error' },
        { id: 'desc-1', kind: 'description' },
        { id: 'desc-2', kind: 'description' },
      ]),
    ).toBe('desc-1 desc-2 err');
  });

  test('is undefined when nothing is rendered', () => {
    expect(fieldDescribedBy([])).toBeUndefined();
  });
});

describe('mergeFieldControlProps', () => {
  const field = { describedBy: 'desc err', invalid: true };

  test('adds the field ids and invalid state', () => {
    expect(mergeFieldControlProps({}, field)).toEqual({
      'aria-describedby': 'desc err',
      'aria-invalid': true,
    });
  });

  test('explicit aria-describedby and aria-invalid win', () => {
    expect(
      mergeFieldControlProps({ 'aria-describedby': 'own', 'aria-invalid': false }, field),
    ).toEqual({ 'aria-describedby': 'own', 'aria-invalid': false });
  });

  test('a valid field adds no aria-invalid', () => {
    expect(mergeFieldControlProps({}, { describedBy: undefined, invalid: false })).toEqual({
      'aria-describedby': undefined,
      'aria-invalid': undefined,
    });
  });

  test('outside a Field, props pass through unchanged', () => {
    const props = { 'aria-describedby': 'own' };
    expect(mergeFieldControlProps(props, null)).toBe(props);
  });
});

describe('Field markup', () => {
  test('description and error get stable ids', () => {
    const html = renderToStaticMarkup(
      <Field data-invalid="true">
        <FieldLabel htmlFor="sku">SKU</FieldLabel>
        <Input id="sku" />
        <FieldDescription>Unique per variant.</FieldDescription>
        <FieldError>Enter a SKU.</FieldError>
      </Field>,
    );
    expect(attr(html, 'field-description', 'id')).toBeTruthy();
    expect(attr(html, 'field-error', 'id')).toBeTruthy();
    expect(attr(html, 'field-description', 'id')).not.toBe(attr(html, 'field-error', 'id'));
  });

  test('a consumer id on a message is kept', () => {
    const html = renderToStaticMarkup(
      <Field>
        <FieldDescription id="sku-help">Unique per variant.</FieldDescription>
      </Field>,
    );
    expect(attr(html, 'field-description', 'id')).toBe('sku-help');
  });

  test('controls in an invalid field get aria-invalid', () => {
    for (const control of [<Input key="i" />, <Textarea key="t" />, <Checkbox key="c" />]) {
      const html = renderToStaticMarkup(<Field data-invalid="true">{control}</Field>);
      expect(html).toContain('aria-invalid="true"');
    }
  });

  test('controls in a valid field get no aria-invalid', () => {
    const html = renderToStaticMarkup(
      <Field>
        <Input />
      </Field>,
    );
    expect(attr(html, 'input', 'aria-invalid')).toBeUndefined();
  });

  test("a control's explicit aria-invalid and aria-describedby win", () => {
    const html = renderToStaticMarkup(
      <Field data-invalid="true">
        <Input aria-invalid={false} aria-describedby="own-hint" />
      </Field>,
    );
    expect(attr(html, 'input', 'aria-invalid')).toBe('false');
    expect(attr(html, 'input', 'aria-describedby')).toBe('own-hint');
  });

  test('a reset isolates helper controls and preserves their own validation', () => {
    const html = renderToStaticMarkup(
      <Field data-invalid>
        <Textarea />
        <FieldReset>
          <Input />
          <Checkbox aria-invalid aria-describedby="choice-error" />
        </FieldReset>
      </Field>,
    );
    expect(attr(html, 'textarea', 'aria-invalid')).toBe('true');
    expect(attr(html, 'input', 'aria-invalid')).toBeUndefined();
    expect(attr(html, 'checkbox', 'aria-invalid')).toBe('true');
    expect(attr(html, 'checkbox', 'aria-describedby')).toBe('choice-error');
  });

  test('a reset preserves inherited text color, in a valid and an invalid field', () => {
    for (const invalid of [false, true]) {
      const html = renderToStaticMarkup(
        <Field data-invalid={invalid}>
          <FieldReset><Input /></FieldReset>
        </Field>,
      );
      expect(html).toContain('<div class="contents">');
    }
  });

  test('an empty FieldError renders nothing', () => {
    const html = renderToStaticMarkup(
      <Field>
        <FieldError errors={[]} />
      </Field>,
    );
    expect(html).not.toContain('field-error');
  });
});

// The computed colors are proved in the InvalidColors story; here the classes
// that produce them are pinned, because CI runs no stories on v3.
describe('invalid Field colors', () => {
  const red = 'text-destructive-text';
  const tokensOf = (html: string, text: string) =>
    (html.match(new RegExp(`class="([^"]*)"[^>]*>${text}<`))?.[1] ?? '').split(' ');

  test('the Field sets no text color, so a control inherits the normal one', () => {
    for (const orientation of ['vertical', 'horizontal', 'responsive'] as const) {
      const html = renderToStaticMarkup(
        <Field data-invalid orientation={orientation}>
          <Input />
        </Field>,
      );
      // `*:` classes color the Field's children by slot, not the Field.
      const own = (attr(html, 'field', 'class') ?? '').split(' ').filter((token) => !token.includes('*:'));
      expect(own.filter((token) => /(^|:)text-/.test(token))).toEqual([]);
    }
  });

  test('a label and a title turn red at any depth and in every orientation', () => {
    for (const orientation of ['vertical', 'horizontal', 'responsive'] as const) {
      const html = renderToStaticMarkup(
        <Field data-invalid orientation={orientation}>
          <div>
            <FieldLabel>Stock</FieldLabel>
            <FieldTitle>Delivery</FieldTitle>
          </div>
        </Field>,
      );
      expect(tokensOf(html, 'Stock')).toContain(red);
      expect(tokensOf(html, 'Delivery')).toContain(red);
    }
  });

  test('labels stay normal in a valid field, a valid field inside and a reset', () => {
    const html = renderToStaticMarkup(
      <>
        <Field>
          <FieldLabel>Valid</FieldLabel>
        </Field>
        <Field data-invalid>
          <Field>
            <FieldLabel>Option</FieldLabel>
          </Field>
          <FieldReset>
            <FieldLabel>Tool</FieldLabel>
          </FieldReset>
        </Field>
      </>,
    );
    for (const label of ['Valid', 'Option', 'Tool']) {
      expect(tokensOf(html, label)).toContain('font-medium');
      expect(tokensOf(html, label)).not.toContain(red);
    }
  });

  test("a label's and an error's own color class wins", () => {
    const html = renderToStaticMarkup(
      <Field data-invalid orientation="horizontal">
        <FieldLabel className="text-foreground">Stock</FieldLabel>
        <FieldError className="text-foreground">Enter a number.</FieldError>
      </Field>,
    );
    for (const text of ['Stock', 'Enter a number.']) {
      expect(tokensOf(html, text)).toContain('text-foreground');
      expect(tokensOf(html, text)).not.toContain(red);
    }
  });

  test('a single error, a list of errors and own content use the same color', () => {
    for (const error of [
      <FieldError key="one" errors={[{ message: 'Enter a SKU.' }]} />,
      <FieldError key="list" errors={[{ message: 'Too short.' }, { message: 'Add a number.' }]} />,
      <FieldError key="own">Enter a SKU.</FieldError>,
    ]) {
      expect(attr(renderToStaticMarkup(error), 'field-error', 'class')?.split(' ')).toContain(red);
    }
  });
});

// A choice card tints while its control is checked. The control marks itself
// with a class only inside a FieldLabel, so a checkbox elsewhere (a DataTable
// row) never changes a :has() key; a :has() on `data-checked` restyles every
// DataTable row in Chromium when its checkboxes change.
describe('FieldLabel choice card', () => {
  const label = (html: string) => html.match(/<label[^>]*>/)?.[0] ?? '';
  const box = (html: string) => html.match(/<span[^>]*data-slot="checkbox"[^>]*>/)?.[0] ?? '';

  test('a checked control inside a FieldLabel carries the class the label reads', () => {
    const checked = renderToStaticMarkup(
      <FieldLabel>
        <Field orientation="horizontal">
          <Checkbox aria-label="Ship" defaultChecked />
        </Field>
      </FieldLabel>,
    );
    expect(label(checked)).toContain('has-[.choice-checked]:bg-primary/5');
    expect(label(checked)).not.toContain('has-data-');
    expect(box(checked)).toContain('choice-checked');
    const unchecked = renderToStaticMarkup(
      <FieldLabel>
        <Checkbox aria-label="Ship" />
      </FieldLabel>,
    );
    expect(box(unchecked)).not.toContain('choice-checked');
  });

  test('outside a FieldLabel a checked control adds nothing', () => {
    expect(box(renderToStaticMarkup(<Checkbox aria-label="Ship" defaultChecked />))).not.toContain(
      'choice-checked',
    );
  });
});

describe('FieldSet', () => {
  // The overflow itself is proved in the WideTable story (needs layout); here
  // the class that prevents it is pinned, and a caller's classes still merge.
  test('can shrink below its content, so a wide child does not stretch it', () => {
    const html = renderToStaticMarkup(<FieldSet className="gap-2" />);
    const tag = html.match(/<fieldset[^>]*>/)?.[0] ?? '';
    expect(tag).toMatch(/class="[^"]*\bmin-w-0\b/);
    expect(tag).toContain('gap-2');
  });
});

describe('FieldDescription size', () => {
  const classes = (orientation: 'vertical' | 'horizontal') =>
    attr(
      renderToStaticMarkup(
        <Field orientation={orientation}>
          <FieldLabel htmlFor="threshold">Out-of-stock threshold</FieldLabel>
          <Input id="threshold" />
          <FieldDescription>Sets the stock level at which this variant counts as out of stock.</FieldDescription>
        </Field>,
      ),
      'field',
      'class',
    )?.split(' ') ?? [];

  test('a vertical field sets its description to 12px, like its label', () => {
    expect(classes('vertical')).toContain('*:data-[slot=field-label]:text-xs');
    expect(classes('vertical')).toContain('*:data-[slot=field-description]:text-xs');
    expect(classes('vertical')).toContain(
      '*:data-[slot=field-content]:*:data-[slot=field-description]:text-xs',
    );
  });

  test('a horizontal field keeps the 14px description', () => {
    expect(classes('horizontal').filter((token) => token.includes('field-description'))).toEqual([]);
  });
});
