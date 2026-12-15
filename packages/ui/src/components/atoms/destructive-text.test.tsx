import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';

import { Alert, AlertDescription, AlertTitle } from './alert.tsx';
import { Badge } from './badge.tsx';
import { Field, FieldError, FieldLabel } from './field.tsx';
import { Input } from './input.tsx';

// Dark destructive is below 4.5:1 as text on the dark surfaces. Text on a
// destructive tint (Badge) uses destructive-subtle-foreground, and text on a
// plain surface (a field's label and error) uses destructive-text.
// @vendure-io/design-tokens checks both at 4.5:1 on all four surfaces in both
// modes. Fills keep the destructive slot. The destructive Button is a solid
// fill; button.test.tsx pins its pair.

/** Every class token in the markup, entity-decoded. */
function allTokens(html: string): string[] {
  return [...html.matchAll(/class="([^"]*)"/g)].flatMap((match) =>
    (match[1] ?? '').replace(/&amp;/g, '&').split(/\s+/).filter(Boolean),
  );
}

/** The class tokens of the element with this data-slot only, not of its parents or children. */
function slotTokens(html: string, slot: string): string[] {
  const tag = html.match(new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`))?.[0];
  if (!tag) throw new Error(`No data-slot="${slot}" in ${html}`);
  return allTokens(tag);
}

describe('destructive tone text', () => {
  test('Badge uses destructive-subtle-foreground for text', () => {
    const tokens = allTokens(renderToStaticMarkup(<Badge variant="destructive">Cancelled</Badge>));
    expect(tokens.some((token) => token.endsWith('text-destructive-subtle-foreground'))).toBe(true);
    expect(tokens.filter((token) => /text-destructive(\/\d+)?!?$/.test(token))).toEqual([]);
  });

  const field = renderToStaticMarkup(
    <Field data-invalid="true">
      <FieldLabel htmlFor="sku">SKU</FieldLabel>
      <Input id="sku" defaultValue="TSHIRT RED" />
      <FieldError>Use letters, numbers and dashes only.</FieldError>
    </Field>,
  );

  test('FieldError itself uses destructive-text', () => {
    expect(slotTokens(field, 'field-error')).toContain('text-destructive-text');
  });

  test('the label of an invalid Field itself uses destructive-text', () => {
    expect(slotTokens(field, 'field-label')).toContain('text-destructive-text');
  });

  test('the typed value of an invalid Field takes no destructive text color', () => {
    // Its own classes, and the Field's: the input inherits a color set there.
    // Classes for the Field's children (`*:`) do not reach the input.
    const own = [...slotTokens(field, 'input'), ...slotTokens(field, 'field')].filter(
      (token) => !token.includes('*:'),
    );
    expect(own.filter((token) => /text-destructive/.test(token))).toEqual([]);
  });

  test('no part of an invalid Field uses a fill or subtle-tier slot for text', () => {
    expect(
      allTokens(field).filter((token) =>
        /text-destructive(-subtle-foreground)?(\/\d+)?!?$/.test(token),
      ),
    ).toEqual([]);
  });
});

// A critical Alert keeps its copy in the neutral text slots on its faint
// destructive tint; only the icon takes the tone, through the text-safe
// destructive-text.
test('Alert colors only its icon, with destructive-text', () => {
  const tokens = allTokens(
    renderToStaticMarkup(
      <Alert tone="critical">
        <AlertTitle>Payment failed</AlertTitle>
        <AlertDescription>The card was declined.</AlertDescription>
      </Alert>,
    ),
  );
  expect(tokens).toContain('*:[svg]:text-destructive-text');
  expect(tokens.filter((token) => /text-destructive(\/\d+)?!?$/.test(token))).toEqual([]);
});
