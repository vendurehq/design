import { beforeAll, describe, expect, test } from 'bun:test';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { outlineEdge } from '../../lib/outline-edge.ts';
import { Button } from '../atoms/button.tsx';
import { SegmentedControl, SegmentedControlItem } from './segmented-control.tsx';

const control = (props: { value?: string; disabled?: boolean; size?: 'sm' | 'lg' } = {}) => (
  <SegmentedControl
    aria-label="Threshold"
    value={props.value}
    disabled={props.disabled}
    size={props.size}
  >
    <SegmentedControlItem value="5">≤ 5</SegmentedControlItem>
    <SegmentedControlItem value="10">≤ 10</SegmentedControlItem>
    <SegmentedControlItem value="20" disabled>
      ≤ 20
    </SegmentedControlItem>
  </SegmentedControl>
);

// The opening tag of the segment whose text is `text`.
function itemTag(html: string, text: string) {
  const index = html.indexOf(text);
  const start = html.lastIndexOf('<button', index);
  return html.slice(start, html.indexOf('>', start) + 1);
}

describe('SegmentedControl', () => {
  test('is a radio group: one radio per segment, the picked one checked', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-label="Threshold"');
    expect(html.match(/role="radio"/g)).toHaveLength(3);
    expect(itemTag(html, '≤ 10')).toContain('aria-checked="true"');
    expect(itemTag(html, '≤ 5')).toContain('aria-checked="false"');
  });

  test('segments are buttons, not toggle buttons', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    expect(itemTag(html, '≤ 10').startsWith('<button')).toBe(true);
    expect(html).not.toContain('aria-pressed');
  });

  test('draws one picked fill per control, hidden from assistive tech, flush with the inside of the edge', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    expect(html.match(/data-slot="segmented-control-thumb"/g)).toHaveLength(1);
    const thumbAt = html.indexOf('data-slot="segmented-control-thumb"');
    const layer = html.slice(
      html.lastIndexOf('<span', html.lastIndexOf('<span', thumbAt) - 1),
      thumbAt,
    );
    expect(layer).toContain('aria-hidden="true"');
    // inset-0 of a bordered box is the inside of the border.
    for (const token of [
      'absolute',
      'inset-0',
      'z-0',
      'overflow-hidden',
      'rounded-(--segmented-control-inner-radius)',
    ]) {
      expect(layer).toContain(token);
    }
    const thumb = html.slice(thumbAt, html.indexOf('>', thumbAt)).split(/[\s"]/);
    // Full inner height, the inner radius, the accent fill: no edge, no shadow.
    for (const token of ['inset-y-0', 'rounded-(--segmented-control-inner-radius)', 'bg-accent']) {
      expect(thumb).toContain(token);
    }
    expect(thumb.some((c) => /^(shadow|border|ring)/.test(c))).toBe(false);
  });

  test('the track is drawn like an outline Button, with no padding inside the edge', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    const track = html.slice(0, html.indexOf('>') + 1).split(/[\s"]/);
    // The outline Button's edge, fill, clip, shadow and radius.
    for (const token of [
      'border',
      outlineEdge,
      'bg-card',
      'bg-clip-padding',
      'not-dark:bg-clip-border',
      'shadow-control',
      'rounded-xl',
      '[--segmented-control-inner-radius:calc(var(--radius-xl)-1px)]',
    ]) {
      expect(track).toContain(token);
    }
    const button = renderToStaticMarkup(<Button variant="outline">Save</Button>).split(/[\s"]/);
    for (const token of ['border', outlineEdge, 'bg-card', 'shadow-control', 'rounded-xl']) {
      expect(button).toContain(token);
    }
    expect(track.some((c) => /^(p[xytrblse]?-|ring|inset-shadow)/.test(c))).toBe(false);
    // It overflows whole instead of shrinking under its segments.
    expect(track).not.toContain('max-w-full');
  });

  test('segments draw no divider and no edge', () => {
    const item = itemTag(renderToStaticMarkup(control({ value: '10' })), '≤ 5').split(/[\s"]/);
    expect(item.some((c) => c.includes('border') || c.includes('before:'))).toBe(false);
    expect(item).toContain('rounded-(--segmented-control-inner-radius)');
  });

  test('before the fill is placed, the picked segment draws it', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    expect(html).toContain('data-thumb="pending"');
    expect(itemTag(html, '≤ 10')).toContain(
      'group-data-[thumb=pending]/segmented-control:data-checked:bg-accent',
    );
  });

  test('segments that are not picked keep full opacity in the muted colour; the pick is foreground', () => {
    const item = itemTag(renderToStaticMarkup(control({ value: '10' })), '≤ 5').split(/[\s"]/);
    expect(item).toContain('text-muted-foreground');
    expect(item).toContain('data-checked:text-foreground');
    expect(item.some((c) => /^opacity-\d/.test(c))).toBe(false);
  });

  test('`fullWidth` stretches the track and shares the width equally', () => {
    const html = renderToStaticMarkup(
      <SegmentedControl aria-label="Range" value="30" fullWidth>
        <SegmentedControlItem value="7">7d</SegmentedControlItem>
        <SegmentedControlItem value="30">30d</SegmentedControlItem>
      </SegmentedControl>,
    );
    const track = html.slice(0, html.indexOf('>') + 1);
    expect(track).toContain('data-full-width=""');
    expect(track).toContain('data-full-width:w-full');
    const item = itemTag(html, '7d');
    expect(item).toContain('group-data-full-width/segmented-control:flex-1');
    expect(item).toContain('group-data-full-width/segmented-control:basis-0');
    expect(renderToStaticMarkup(control({ value: '10' }))).not.toContain('data-full-width=""');
  });

  test('a disabled segment is disabled and dimmed; the control can be disabled whole', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    const item = itemTag(html, '≤ 20');
    expect(item).toContain('data-disabled');
    expect(item).toContain('data-disabled:opacity-50');
    const all = renderToStaticMarkup(control({ value: '10', disabled: true }));
    expect(all).toContain('aria-disabled="true"');
    expect(itemTag(all, '≤ 5')).toContain('data-disabled');
  });

  test('sizes match the control heights: 28, 34 and 40px', () => {
    const track = (html: string) => html.slice(0, html.indexOf('>') + 1);
    expect(track(renderToStaticMarkup(control({ size: 'sm' })))).toContain('h-7');
    expect(track(renderToStaticMarkup(control()))).toContain('h-8.5');
    expect(track(renderToStaticMarkup(control({ size: 'lg' })))).toContain('h-10');
  });

  test('uses the design-system focus ring', () => {
    const item = itemTag(renderToStaticMarkup(control({ value: '10' })), '≤ 5');
    expect(item).toContain('focus-visible:outline-2');
    // The focused segment rises over its neighbours, so their edges do not cover the ring.
    expect(item).toContain('focus-visible:z-20');
    expect(item).toContain('focus-visible:outline-offset-2');
    expect(item).toContain('focus-visible:outline-ring');
  });

  test('the press scale is pointer only and off under reduced motion', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    expect(html).toContain(
      'motion-safe:group-active/segmented-control-item:not-group-focus-visible/segmented-control-item:scale-[0.97]',
    );
  });

  describe('icon-only segment', () => {
    const tag = (html: string, marker: string) =>
      html.slice(
        html.lastIndexOf('<button', html.indexOf(marker)),
        html.indexOf('>', html.indexOf(marker)),
      );

    test('a lone icon with `iconOnly` makes a square segment', () => {
      const html = renderToStaticMarkup(
        <SegmentedControl aria-label="View" value="grid">
          <SegmentedControlItem value="grid" iconOnly aria-label="Grid">
            <svg />
          </SegmentedControlItem>
        </SegmentedControl>,
      );
      const item = tag(html, 'aria-label="Grid"');
      expect(item).toContain('data-icon-only=""');
      expect(item).toContain('data-icon-only:aspect-square');
      expect(item).toContain('data-icon-only:px-0');
    });

    test('an element that renders text keeps the text layout', () => {
      const Label = () => <span>AND</span>;
      const html = renderToStaticMarkup(
        <SegmentedControl aria-label="Combine" value="and">
          <SegmentedControlItem value="and">
            <Label />
          </SegmentedControlItem>
        </SegmentedControl>,
      );
      expect(itemTag(html, 'AND')).not.toContain('data-icon-only=""');
    });

    test('an icon with a label keeps the text layout', () => {
      const html = renderToStaticMarkup(
        <SegmentedControl aria-label="View" value="list">
          <SegmentedControlItem value="list">
            <svg />
            List
          </SegmentedControlItem>
        </SegmentedControl>,
      );
      expect(itemTag(html, 'List')).not.toContain('data-icon-only=""');
    });

    test('a lone icon without `iconOnly` is not guessed to be an icon', () => {
      const html = renderToStaticMarkup(
        <SegmentedControl aria-label="View" value="grid">
          <SegmentedControlItem value="grid">
            <svg />
          </SegmentedControlItem>
        </SegmentedControl>,
      );
      expect(html).not.toContain('data-icon-only=""');
    });

    test('does not leak `iconOnly` to the DOM', () => {
      const html = renderToStaticMarkup(
        <SegmentedControl aria-label="View" value="grid">
          <SegmentedControlItem value="grid" iconOnly aria-label="Grid">
            <svg />
          </SegmentedControlItem>
        </SegmentedControl>,
      );
      expect(html.toLowerCase()).not.toContain('icononly');
    });
  });
});

// The thumb's motion runs on the real motion library in a child process that
// controls its own frame clock (src/test/segmented-control-motion.ts), so no
// clock or global change reaches this process. Each case glides the thumb out
// and back, then changes it again while the way back is running.
describe('SegmentedControl thumb motion', () => {
  type Reading = { x: number; width: number; opacity: number };
  type Case = {
    name: string;
    moved: boolean;
    after: Reading;
    steps: number;
    changes: Record<string, number>;
    offPlace: number | null;
    backwards?: number;
    final: Reading;
  };
  let cases: Case[] = [];

  beforeAll(() => {
    const fixture = fileURLToPath(
      new URL('../../test/segmented-control-motion.ts', import.meta.url),
    );
    const child = Bun.spawnSync([process.execPath, fixture]);
    expect(child.stderr.toString()).toBe('');
    expect(child.exitCode).toBe(0);
    cases = JSON.parse(child.stdout.toString());
  });

  const find = (name: string) => {
    const found = cases.find((c) => c.name === name);
    if (!found) throw new Error(`no case "${name}"`);
    // The way back moved before the change, and frames ran after it.
    expect(found.moved).toBe(true);
    expect(found.steps).toBeGreaterThan(0);
    return found;
  };

  const moments = ['late', 'midway', 'settled'];

  test.each(moments)('%s: a jump holds its place', (when) => {
    const c = find(`${when} jump`);
    expect(c.after).toMatchObject({ x: 50, width: 70 });
    expect(c.changes).toEqual({ x: 0, width: 0 });
    expect(c.offPlace).toBe(0);
    expect(c.final).toMatchObject({ x: 50, width: 70 });
  });

  test.each(moments)('%s: hiding stops the thumb where it is', (when) => {
    const c = find(`${when} hide`);
    expect(c.after.opacity).toBe(0);
    expect(c.changes).toEqual({ x: 0, width: 0 });
    expect(c.offPlace).toBe(0);
  });

  test.each(moments)('%s: unmounting stops every animation', (when) => {
    const c = find(`${when} unmount`);
    expect(c.changes).toEqual({ x: 0, width: 0 });
    expect(c.offPlace).toBe(0);
  });

  test.each(moments)('%s: a third glide settles on its own target', (when) => {
    const c = find(`${when} glide`);
    expect(c.backwards).toBe(0);
    expect(c.final).toMatchObject({ x: 200, width: 90 });
  });

  test.each(moments)('%s: hiding during a fade keeps the thumb hidden', (when) => {
    const c = find(`${when} fade then hide`);
    expect(c.changes).toEqual({ opacity: 0 });
    expect(c.offPlace).toBe(0);
    expect(c.final.opacity).toBe(0);
  });
});
