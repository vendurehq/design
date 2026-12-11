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

// The group's inner radius: its radius minus the 1px edge.
const INNER_RADIUS = 'rounded-[calc(var(--radius-xl)-1px)]';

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

  test('draws one rounded fill per control, hidden from assistive tech, inside the edge', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    expect(html.match(/data-slot="segmented-control-thumb"/g)).toHaveLength(1);
    const thumbAt = html.indexOf('data-slot="segmented-control-thumb"');
    const layer = html.slice(
      html.lastIndexOf('<span', html.lastIndexOf('<span', thumbAt) - 1),
      thumbAt,
    );
    expect(layer).toContain('aria-hidden="true"');
    for (const token of ['absolute', 'inset-0', 'z-0', 'overflow-hidden', INNER_RADIUS]) {
      expect(layer).toContain(token);
    }
    const thumb = html.slice(thumbAt, html.indexOf('>', thumbAt));
    for (const token of ['bg-accent', 'inset-y-0', INNER_RADIUS]) {
      expect(thumb).toContain(token);
    }
    expect(thumb).not.toContain('shadow');
    expect(thumb).not.toContain('border');
  });

  test('the group draws the outline: edge, card fill, shadow, xl corners, no padding, no track', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    const group = html.slice(0, html.indexOf('>') + 1);
    for (const token of ['border', 'border-border', 'bg-card', 'shadow-control', 'rounded-xl']) {
      expect(group.split(/[\s"]/)).toContain(token);
    }
    expect(group).not.toMatch(/(^|\s)p-\S+/);
    expect(group).not.toContain('bg-inset');
    // Like the ToggleGroup, it overflows whole instead of shrinking under its segments.
    expect(group).not.toContain('max-w-full');
  });

  test('segments sit 1px apart with a divider line in the gap; the ends take the inner radius', () => {
    const item = itemTag(renderToStaticMarkup(control({ value: '10' })), '≤ 5');
    for (const token of [
      'not-first-of-type:ms-px',
      'before:absolute',
      'before:-start-px',
      'before:w-px',
      'before:bg-border',
      'first-of-type:before:hidden',
      'rounded-none',
      `first-of-type:rounded-s-[calc(var(--radius-xl)-1px)]`,
      `last-of-type:rounded-e-[calc(var(--radius-xl)-1px)]`,
      'z-10',
      'bg-transparent',
      'px-2',
    ]) {
      expect(item.split(/[\s"]/)).toContain(token);
    }
    expect(item.split(/[\s"]/)).not.toContain('border');
  });

  test('the dividers on both sides of the picked segment fade out, driven by the pick', () => {
    // The markup escapes `&` in the class names.
    const item = itemTag(renderToStaticMarkup(control({ value: '10' })), '≤ 5').replaceAll(
      '&amp;',
      '&',
    );
    for (const token of [
      // the divider before the picked segment
      'data-checked:before:opacity-0',
      // the divider after it, past the hidden input Base UI adds
      '[[data-checked]+&]:before:opacity-0',
      '[[data-checked]+input+&]:before:opacity-0',
      'before:[transition:opacity_var(--transition-duration-quick)_var(--ease-default)]',
    ]) {
      expect(item.split(/[\s"]/)).toContain(token);
    }
  });

  test('before the fill is placed, the picked segment draws it, rounded', () => {
    const html = renderToStaticMarkup(control({ value: '10' }));
    expect(html).toContain('data-thumb="pending"');
    const item = itemTag(html, '≤ 10');
    expect(item).toContain('group-data-[thumb=pending]/segmented-control:data-checked:bg-accent');
    expect(item).toContain(
      `group-data-[thumb=pending]/segmented-control:data-checked:${INNER_RADIUS}`,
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
