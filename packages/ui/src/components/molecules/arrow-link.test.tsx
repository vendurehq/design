import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { slotTokens } from '../../test/slot-tokens.ts';
import { ArrowLink } from './arrow-link.tsx';

/** Stands in for a router's link component. */
function RouterLink(props: React.ComponentProps<'a'>) {
  return <a data-router="" {...props} />;
}

describe('ArrowLink', () => {
  test('renders an anchor with the label, then a decorative right chevron, not an arrow', () => {
    const html = renderToStaticMarkup(<ArrowLink href="/deployments">All deployments</ArrowLink>);
    expect(html).toStartWith('<a');
    expect(html).toContain('href="/deployments"');
    expect(html).toContain('data-slot="arrow-link"');
    expect(html.indexOf('All deployments')).toBeLessThan(
      html.indexOf('data-slot="arrow-link-arrow"'),
    );
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
    // Chevrons for straight directions, arrows only for diagonals.
    expect(html).toContain('lucide-chevron-right');
    expect(html).not.toContain('lucide-arrow');
  });

  test('render swaps the element for a router link and keeps the look', () => {
    const html = renderToStaticMarkup(
      <ArrowLink render={<RouterLink href="/logs" />}>Open worker logs</ArrowLink>,
    );
    expect(html).toStartWith('<a');
    expect(html).toContain('data-router');
    expect(slotTokens(html, 'arrow-link')).toContain('text-foreground-secondary');
  });

  test('text is foreground-secondary at rest and full on hover and keyboard focus', () => {
    const tokens = slotTokens(
      renderToStaticMarkup(<ArrowLink href="#">View details</ArrowLink>),
      'arrow-link',
    );
    expect(tokens).toEqual(
      expect.arrayContaining([
        'text-sm',
        'font-medium',
        'text-foreground-secondary',
        'hover:text-foreground',
        'focus-visible:text-foreground',
        'group/arrow-link',
      ]),
    );
  });

  test('the chevron is 15px at 45%, and on hover goes full and moves 2px out', () => {
    const tokens = slotTokens(
      renderToStaticMarkup(<ArrowLink href="#">View details</ArrowLink>),
      'arrow-link-arrow',
    );
    expect(tokens).toEqual(
      expect.arrayContaining([
        'size-3.75',
        'opacity-45',
        'group-hover/arrow-link:opacity-100',
        'pointer-fine:group-hover/arrow-link:translate-x-0.5',
        'rtl:pointer-fine:group-hover/arrow-link:-translate-x-0.5',
        'group-focus-visible/arrow-link:opacity-100',
        'group-focus-visible/arrow-link:transition-none!',
        'motion-reduce:translate-none!',
      ]),
    );
  });

  test('motion runs on tokens', () => {
    const html = renderToStaticMarkup(<ArrowLink href="#">View details</ArrowLink>);
    expect(slotTokens(html, 'arrow-link')).toEqual(
      expect.arrayContaining(['duration-quick', 'ease-soft']),
    );
    expect(slotTokens(html, 'arrow-link-arrow')).toContain(
      '[transition:opacity_var(--transition-duration-moderate)_var(--ease-soft),translate_var(--transition-duration-normal)_var(--ease-out)]',
    );
  });

  test('external ends with a 14px up-right arrow at 40% that moves 1.5px out on hover', () => {
    const html = renderToStaticMarkup(
      <ArrowLink href="https://example.com" direction="external">
        Open storefront
      </ArrowLink>,
    );
    expect(html).toContain('lucide-arrow-up-right');
    expect(html).not.toContain('lucide-chevron');
    expect(html.indexOf('Open storefront')).toBeLessThan(
      html.indexOf('data-slot="arrow-link-arrow"'),
    );
    expect(slotTokens(html, 'arrow-link-arrow')).toEqual(
      expect.arrayContaining([
        'size-3.5',
        'opacity-40',
        'group-hover/arrow-link:opacity-85',
        'group-focus-visible/arrow-link:opacity-85',
        'pointer-fine:group-hover/arrow-link:translate-x-[--spacing(0.375)]',
        'pointer-fine:group-hover/arrow-link:-translate-y-[--spacing(0.375)]',
        'rtl:-scale-x-100',
        'rtl:pointer-fine:group-hover/arrow-link:-translate-x-[--spacing(0.375)]',
        'motion-reduce:translate-none!',
        '[transition:opacity_var(--transition-duration-moderate)_var(--ease-soft),translate_var(--transition-duration-external-arrow)_var(--ease-out)]',
      ]),
    );
  });
});
