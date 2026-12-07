import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';

import { FormatProvider } from './format-provider.tsx';
import { SearchTrigger } from './search-trigger.tsx';

const html = (node: React.ReactElement) => renderToStaticMarkup(node);

describe('SearchTrigger', () => {
  test('a 28px button that looks like a field, with the word and the shortcut', () => {
    const markup = html(<SearchTrigger />);

    expect(markup).toContain('<button type="button" data-slot="search-trigger"');
    expect(markup).toContain('h-7');
    expect(markup).toContain('bg-muted');
    expect(markup).toContain('text-foreground-secondary');
    expect(markup).toContain('>Search</span>');
    expect(markup).toContain('data-slot="kbd"');
  });

  test('the accessible name says what it opens, and it announces a dialog', () => {
    const markup = html(<SearchTrigger />);

    expect(markup).toContain('aria-label="Search (command palette)"');
    expect(markup).toContain('aria-haspopup="dialog"');
  });

  test('a custom label and accessible name', () => {
    const markup = html(<SearchTrigger label="Suchen" aria-label="Suchen (Befehlspalette)" />);

    expect(markup).toContain('>Suchen</span>');
    expect(markup).toContain('aria-label="Suchen (Befehlspalette)"');
  });

  test('the server render shows Ctrl and the Control shortcut', () => {
    const markup = html(<SearchTrigger />);

    expect(markup).toContain('Ctrl K');
    expect(markup).toContain('aria-keyshortcuts="Control+K"');
  });

  test('shortcutKey={null} shows no shortcut', () => {
    const markup = html(<SearchTrigger shortcutKey={null} />);

    expect(markup).not.toContain('data-slot="kbd"');
    expect(markup).not.toContain('aria-keyshortcuts');
  });

  test('the focus ring is the standard 2px ring', () => {
    expect(html(<SearchTrigger />)).toContain(
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    );
  });

  test('collapse: below md by default, never, or always', () => {
    expect(html(<SearchTrigger />)).toContain('max-md:w-7');
    expect(html(<SearchTrigger />)).toContain('max-md:hidden');
    const never = html(<SearchTrigger collapse="never" />);
    expect(never).not.toContain('max-md:');
    const always = html(<SearchTrigger collapse="always" />);
    expect(always).toContain('w-7');
    expect(always).not.toContain('w-55');
    expect(always).toMatch(/<span class="[^"]*\bhidden\b[^"]*">Search<\/span>/);
  });

  test('width: 220px by default, or the container with width="full"', () => {
    const tokens = (markup: string) =>
      markup.match(/data-slot="search-trigger"[^>]*class="([^"]*)"/)?.[1]?.split(' ') ?? [];
    const fixed = tokens(html(<SearchTrigger />));
    expect(fixed).toContain('w-55');
    expect(fixed).toContain('shrink-0');
    const full = tokens(html(<SearchTrigger width="full" />));
    expect(full).toContain('w-full');
    expect(full).toContain('min-w-0');
    expect(full).toContain('shrink');
    expect(full).not.toContain('w-55');
    expect(full).not.toContain('shrink-0');
    // Collapsed, it is still the 28px icon button.
    expect(full).toContain('max-md:w-7');
    const always = tokens(html(<SearchTrigger width="full" collapse="always" />));
    expect(always).toContain('w-7');
    expect(always).not.toContain('w-full');
  });

  test('reads the word and the accessible name from FormatProvider messages', () => {
    const markup = html(
      <FormatProvider
        messages={{ searchTrigger: { label: 'Suchen', commandPalette: 'Befehlspalette' } }}
      >
        <SearchTrigger />
      </FormatProvider>,
    );

    expect(markup).toContain('>Suchen</span>');
    expect(markup).toContain('aria-label="Suchen (Befehlspalette)"');
  });

  test('the label prop wins over FormatProvider messages', () => {
    const markup = html(
      <FormatProvider messages={{ searchTrigger: { label: 'Suchen' } }}>
        <SearchTrigger label="Finden" />
      </FormatProvider>,
    );

    expect(markup).toContain('>Finden</span>');
  });
});
