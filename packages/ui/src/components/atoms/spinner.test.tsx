import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';

import { FormatProvider } from '../molecules/format-provider.tsx';
import { Button } from './button.tsx';
import { RefreshIcon, Spinner } from './spinner.tsx';

const svgTag = (markup: string) => markup.match(/<svg[^>]*>/)?.[0] ?? '';
const classes = (markup: string) => svgTag(markup).match(/class="([^"]*)"/)?.[1]?.split(' ') ?? [];
const shape = (markup: string) => markup.match(/<svg[^>]*>(.*)<\/svg>/)?.[1];

describe('Spinner', () => {
  test('stays the loader arc: 16px, one turn a second, announced as Loading', () => {
    const html = renderToStaticMarkup(<Spinner />);
    expect(classes(html)).toEqual([
      'lucide',
      'lucide-loader-circle',
      'size-4',
      'animate-spin',
      'motion-reduce:animate-none',
    ]);
    expect(svgTag(html)).toContain('role="status"');
    expect(svgTag(html)).toContain('aria-label="Loading"');
  });

  test('takes a class, a provider text and a label prop', () => {
    expect(classes(renderToStaticMarkup(<Spinner className="size-6" />))).toContain('size-6');
    expect(classes(renderToStaticMarkup(<Spinner className="size-6" />))).not.toContain('size-4');
    const german = (label?: string) =>
      renderToStaticMarkup(
        <FormatProvider messages={{ spinner: { loading: 'Lädt' } }}>
          <Spinner aria-label={label} />
        </FormatProvider>,
      );
    expect(german()).toContain('aria-label="Lädt"');
    expect(german('Speichert')).toContain('aria-label="Speichert"');
  });
});

describe('RefreshIcon', () => {
  const idle = renderToStaticMarkup(<RefreshIcon />);
  const busy = renderToStaticMarkup(<RefreshIcon spinning />);

  test('draws the same refresh icon idle and busy; only busy turns', () => {
    expect(classes(idle)).toContain('lucide-refresh-cw');
    expect(shape(busy)).toBe(shape(idle) as string);
    expect(idle).not.toContain('animate-spin');
    expect(classes(busy)).toEqual(expect.arrayContaining(['animate-spin', 'motion-reduce:animate-none']));
  });

  // A size class opts out of the size the control gives its icons. An opacity
  // class, or role="status", opts out of the dimming next to a label.
  test('leaves its size and strength to the control', () => {
    for (const html of [idle, busy]) {
      expect(classes(html).filter((name) => /^(size|h|w|opacity)-/.test(name))).toEqual([]);
      expect(svgTag(html)).not.toContain('role=');
    }
  });

  test('a control named by its content keeps its name while busy', () => {
    const button = renderToStaticMarkup(
      <Button aria-busy>
        <RefreshIcon spinning />
        Refresh
      </Button>,
    );
    expect(svgTag(button)).toContain('aria-hidden="true"');
    expect(svgTag(button)).not.toContain('aria-label');
    expect(button).toContain('aria-busy="true"');
  });

  test('takes svg props and a class', () => {
    const html = renderToStaticMarkup(<RefreshIcon spinning className="size-5" data-testid="icon" />);
    expect(classes(html)).toEqual(expect.arrayContaining(['size-5', 'animate-spin']));
    expect(svgTag(html)).toContain('data-testid="icon"');
  });
});
