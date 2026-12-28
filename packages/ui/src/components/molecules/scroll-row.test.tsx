import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';

import { ScrollRow, ScrollRowViewport } from './scroll-row.tsx';

function render(node: React.ReactNode) {
  return renderToStaticMarkup(node).replaceAll('&amp;', '&');
}

function classesOf(html: string, slot: string) {
  const tag = html.match(new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`))?.[0] ?? '';
  return (tag.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/);
}

describe('ScrollRow', () => {
  test('a server render marks no overflow: the row measures in the browser', () => {
    const html = render(
      <ScrollRow>
        <ScrollRowViewport>Items</ScrollRowViewport>
      </ScrollRow>,
    );
    expect(html).toContain('data-slot="scroll-row"');
    expect(html).toContain('data-slot="scroll-row-viewport"');
    expect(html).not.toContain(' data-overflow-start=""');
    expect(html).not.toContain(' data-overflow-end=""');
    expect(html).not.toContain(' data-shown=""');
  });

  test('the viewport hides its scrollbar and keeps a focused item clear of the fade', () => {
    const classes = classesOf(
      render(
        <ScrollRow>
          <ScrollRowViewport>Items</ScrollRowViewport>
        </ScrollRow>,
      ),
      'scroll-row-viewport',
    );
    expect(classes).toEqual(
      expect.arrayContaining([
        'overflow-x-auto',
        '[scrollbar-width:none]',
        '[scroll-padding-inline:calc(var(--scroll-row-fade-size)+var(--spacing))]',
        'data-overflow-start:[mask-image:var(--scroll-row-fade)]',
        'data-overflow-end:[mask-image:var(--scroll-row-fade)]',
      ]),
    );
  });

  test('a row that fits renders no scroll buttons', () => {
    // The row has nothing to scroll until the browser measures it. The buttons
    // (fine pointer only, out of the tab order, aria-hidden) are checked in the
    // ScrollRow stories, where the row overflows.
    const html = render(
      <ScrollRow>
        <ScrollRowViewport>Items</ScrollRowViewport>
      </ScrollRow>,
    );
    expect(html).not.toContain('data-slot="scroll-row-edge"');
    expect(html).not.toContain('<button');
  });

  test('render sets the element of each part, and props reach it', () => {
    const html = render(
      <ScrollRow render={<nav />} aria-label="Sections" data-slot="tabs-nav">
        <ScrollRowViewport render={<code />} data-testid="value">
          Items
        </ScrollRowViewport>
      </ScrollRow>,
    );
    expect(html).toMatch(/<nav[^>]*data-slot="tabs-nav"[^>]*aria-label="Sections"/);
    expect(html).toMatch(/<code[^>]*data-slot="scroll-row-viewport"[^>]*data-testid="value"/);
  });

  test('a viewport outside a row throws', () => {
    expect(() => render(<ScrollRowViewport>Items</ScrollRowViewport>)).toThrow(
      'ScrollRowViewport must be used inside a ScrollRow.',
    );
  });
});
