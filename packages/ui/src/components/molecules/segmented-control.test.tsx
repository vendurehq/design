import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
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

  test('draws one fill per control, hidden from assistive tech and clipped to the corners', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    expect(html.match(/data-slot="segmented-control-thumb"/g)).toHaveLength(1);
    const thumbAt = html.indexOf('data-slot="segmented-control-thumb"');
    const layer = html.slice(
      html.lastIndexOf('<span', html.lastIndexOf('<span', thumbAt) - 1),
      thumbAt,
    );
    expect(layer).toContain('aria-hidden="true"');
    for (const token of ['absolute', 'inset-0', 'z-0', 'overflow-hidden', 'rounded-[inherit]']) {
      expect(layer).toContain(token);
    }
    const thumb = html.slice(thumbAt, html.indexOf('>', thumbAt));
    expect(thumb).toContain('bg-accent');
    expect(thumb).toContain('inset-y-0');
    expect(thumb).not.toContain('shadow');
    expect(thumb).not.toContain('border');
  });

  test('the group is the outline ToggleGroup: card fill, shadow, xl corners, no padding, no track', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    const group = html.slice(0, html.indexOf('>') + 1);
    for (const token of ['bg-card', 'shadow-control', 'rounded-xl']) {
      expect(group).toContain(token);
    }
    expect(group).not.toMatch(/(^|\s)p-\S+/);
    expect(group).not.toContain('bg-inset');
    // Like the ToggleGroup, it overflows whole instead of shrinking under its segments.
    expect(group).not.toContain('max-w-full');
    expect(group).not.toMatch(/(^|\s)border(\s|")/);
  });

  test('segments carry the edge: dividers between them, the outer corners on the ends only', () => {
    const item = itemTag(renderToStaticMarkup(control({ value: '10' })), '≤ 5');
    for (const token of [
      'border',
      'border-s-0',
      'border-border',
      'first-of-type:border-s',
      'rounded-none',
      'first-of-type:rounded-s-xl',
      'last-of-type:rounded-e-xl',
      'z-10',
      'bg-transparent',
      'px-2',
    ]) {
      expect(item.split(/[\s"]/)).toContain(token);
    }
  });

  test('before the fill is placed, the picked segment draws it', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    expect(html).toContain('data-thumb="pending"');
    expect(itemTag(html, '≤ 10')).toContain(
      'group-data-[thumb=pending]/segmented-control:data-checked:bg-accent',
    );
  });

  test('the picked segment takes no hover fill, so the fill under it shows', () => {
    const item = itemTag(renderToStaticMarkup(control({ value: '10' })), '≤ 5');
    expect(item).toContain('hover:not-data-checked:bg-');
  });

  test('segments that are not picked keep full opacity and the foreground text colour', () => {
    const item = itemTag(renderToStaticMarkup(control({ value: '10' })), '≤ 5');
    expect(item).toContain('text-foreground');
    expect(item).not.toContain('text-muted-foreground');
    expect(item).not.toMatch(/(^|\s)opacity-\d/);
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

    test('a lone icon with `iconOnly` marks the segment as icon-only', () => {
      const html = renderToStaticMarkup(
        <SegmentedControl aria-label="View" value="grid">
          <SegmentedControlItem value="grid" iconOnly aria-label="Grid">
            <svg />
          </SegmentedControlItem>
        </SegmentedControl>,
      );
      expect(tag(html, 'aria-label="Grid"')).toContain('data-icon-only=""');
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
