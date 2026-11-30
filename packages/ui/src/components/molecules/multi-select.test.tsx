import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { FormatProvider } from './format-provider.tsx';
import { MultiSelect, type MultiSelectProps } from './multi-select.tsx';

const SKELETON = 'data-slot="multi-select-value-skeleton"';
const fruits = ['Apple', 'Banana'];

function render(props: Partial<MultiSelectProps<string>>) {
  return renderToStaticMarkup(<MultiSelect<string> items={fruits} {...props} />);
}
// The chips row: everything in the field before the trailing buttons, without
// the hidden row the chips are measured in.
const trigger = (html: string) => {
  const field =
    html.match(/data-slot="multi-select"[\s\S]*?data-slot="combobox-chips-actions"/)?.[0] ?? '';
  return field.replace(
    /<div aria-hidden="true"[^>]*>[\s\S]*?data-measure="count"[^>]*>[^<]*<\/span><\/div>/,
    '',
  );
};

describe('MultiSelect while the first load runs', () => {
  test('a picked value shows a skeleton and "Loading…", not a blank or a raw value', () => {
    const html = trigger(render({ items: undefined, defaultValue: ['Apple'] }));
    expect(html).toContain(SKELETON);
    expect(html).toContain('<span class="sr-only">Loading…</span>');
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain('Apple');
  });

  test('with nothing picked, the input shows the placeholder', () => {
    const html = trigger(render({ items: undefined, placeholder: 'Pick fruit' }));
    expect(html).toContain('placeholder="Pick fruit"');
    expect(html).not.toContain(SKELETON);
  });

  test('loaded items show the picked values as chips and no busy state', () => {
    const html = trigger(render({ defaultValue: ['Apple', 'Banana'] }));
    expect(html).toMatch(/combobox-chip-label"[^>]*>Apple</);
    expect(html).toMatch(/combobox-chip-label"[^>]*>Banana</);
    expect(html).not.toContain(SKELETON);
    expect(html).not.toContain('aria-busy');
  });

  test('[] is a loaded, empty list: no skeleton', () => {
    expect(trigger(render({ items: [], defaultValue: ['Apple'] }))).not.toContain(SKELETON);
  });

  test('the text reads messages.multiSelect.loading, and loadingLabel wins', () => {
    const messages = { multiSelect: { loading: 'Wird geladen…' } };
    const fromMessages = renderToStaticMarkup(
      <FormatProvider messages={messages}>
        <MultiSelect<string> items={undefined} defaultValue={['Apple']} />
      </FormatProvider>,
    );
    expect(fromMessages).toContain('<span class="sr-only">Wird geladen…</span>');
    const fromProp = renderToStaticMarkup(
      <FormatProvider messages={messages}>
        <MultiSelect<string>
          items={undefined}
          defaultValue={['Apple']}
          loadingLabel="Chargement…"
        />
      </FormatProvider>,
    );
    expect(fromProp).toContain('<span class="sr-only">Chargement…</span>');
  });
});

describe('MultiSelect chips', () => {
  test('each chip has a remove button named after its value', () => {
    const html = render({ defaultValue: ['Apple'] });
    expect(html).toContain('aria-label="Remove Apple"');
  });

  test('the remove name reads messages.multiSelect.remove', () => {
    const html = renderToStaticMarkup(
      <FormatProvider messages={{ multiSelect: { remove: '{label} entfernen' } }}>
        <MultiSelect<string> items={fruits} defaultValue={['Apple']} />
      </FormatProvider>,
    );
    expect(html).toContain('aria-label="Apple entfernen"');
  });

  test('the clear-all button keeps its place while nothing is picked, hidden', () => {
    const empty = render({});
    expect(empty).toMatch(/<button[^>]*aria-label="Clear all"[^>]*aria-hidden="true"/);
    expect(empty).toContain('invisible');
    const picked = render({ defaultValue: ['Apple'] });
    expect(picked).toMatch(/<button[^>]*aria-label="Clear all"/);
    expect(picked).not.toMatch(/<button[^>]*aria-label="Clear all"[^>]*aria-hidden="true"/);
  });

  test('the placeholder shows only while nothing is picked', () => {
    expect(render({ placeholder: 'Pick fruit' })).toContain('placeholder="Pick fruit"');
    expect(render({ placeholder: 'Pick fruit', defaultValue: ['Apple'] })).not.toContain(
      'placeholder=',
    );
  });

  test('a search that loads turns the chevrons into a spinner', () => {
    expect(render({ isLoading: true, onSearchChange: () => {} })).toContain(
      'data-slot="combobox-chips-loading"',
    );
    expect(render({})).not.toContain('data-slot="combobox-chips-loading"');
  });

  test('a value picked from an earlier search keeps its chip through selectedItems', () => {
    const html = render({
      items: ['Banana'],
      selectedItems: ['Apple'],
      defaultValue: ['Apple'],
      onSearchChange: () => {},
    });
    expect(html).toMatch(/combobox-chip-label"[^>]*>Apple</);
  });
});

test('the input and the open button never share an id', () => {
  const ids = (render({}).match(/ id="[^"]*"/g) ?? []).filter(
    (attr) => !attr.endsWith('-hidden-input"'),
  );
  expect(new Set(ids).size).toBe(ids.length);
});
