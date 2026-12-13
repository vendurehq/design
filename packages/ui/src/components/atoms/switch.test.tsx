import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';

import { Switch } from './switch.tsx';

const track = (html: string) => html.match(/<span[^>]*data-slot="switch"[^>]*>/)?.[0] ?? '';
const thumb = (html: string) => html.match(/<span[^>]*data-slot="switch-thumb"[^>]*>/)?.[0] ?? '';

describe('Switch motion', () => {
  const html = renderToStaticMarkup(<Switch aria-label="Airplane mode" />);

  // Same tokens as the Checkbox: the `--ease-*` and `--transition-duration-*`
  // variables, never a raw duration or cubic-bezier.
  test('track and thumb transition with motion tokens only', () => {
    for (const classes of [track(html), thumb(html)]) {
      expect(classes).not.toMatch(/\[transition:[^\]]*\b\d+m?s\b/);
      expect(classes).not.toContain('cubic-bezier');
      expect(classes).not.toMatch(/(^|\s)transition(-transform|-\[|\s|")/);
    }
    expect(track(html)).toContain('data-checked:[transition:background-color_var(--transition-duration-normal)_var(--ease-out)');
    expect(thumb(html)).toContain('[transition:translate_var(--transition-duration-moderate)_var(--ease-out),scale_var(--transition-duration-fast)_var(--ease-press)');
    expect(thumb(html)).toContain('data-checked:[transition:translate_var(--transition-duration-normal)_var(--ease-out)');
  });

  test('the thumb slides with translate, not a margin or a position', () => {
    expect(thumb(html)).toContain('data-checked:translate-x-[calc(100%-2px)]');
    expect(thumb(html)).toContain('rtl:data-checked:-translate-x-[calc(100%-2px)]');
    expect(thumb(html)).toContain('rtl:origin-right rtl:data-checked:origin-left');
    expect(thumb(html)).not.toMatch(/(^|\s)(left|right|ml|mr)-/);
  });

  // The thumb stretches toward the middle of the track from the side it rests
  // on, only for an enabled switch.
  test('a press stretches the thumb from its resting side, not while disabled', () => {
    const classes = thumb(html);
    expect(classes).toContain('origin-left data-checked:origin-right');
    expect(classes).toContain('motion-safe:group-[:active:not(:focus-visible,[data-disabled],[aria-readonly=true])]/switch:scale-x-[1.15]');
  });

  test('keyboard activation skips thumb and track transitions', () => {
    expect(track(html)).toContain('data-key-toggle:transition-none!');
    expect(thumb(html)).toContain('group-data-key-toggle/switch:transition-none!');
  });

  test('moves by transitions only', () => {
    expect(html).not.toMatch(/animate-|\[animation:/);
  });

  // Reduced motion: the slide and the stretch are gone; only colours fade.
  test('reduced motion keeps colour fades only', () => {
    const classes = thumb(html);
    expect(classes).toContain('motion-reduce:[transition:background-color_var(--transition-duration-fast)_var(--ease-soft)]');
    expect(classes).toContain('motion-reduce:data-checked:[transition:background-color_var(--transition-duration-normal)_var(--ease-soft)]');
    expect(classes).not.toMatch(/motion-reduce:[^\s]*(translate|scale)/);
    expect(classes).toContain('motion-safe:group-[');
  });
});

// A controlled `checked` that the page sets from code shows at once. The
// press stretch stays; the slide and the colour fades are gone. Only pointer toggles slide
// the thumb: that path is covered by the story play tests
// (the `SetFromCode` and `Toggle` stories), because the package has no DOM
// test environment. `use-user-toggle-motion.test.ts` pins the decision.
describe('Switch programmatic changes', () => {
  const controlled = renderToStaticMarkup(<Switch aria-label="Airplane mode" checked onCheckedChange={() => {}} />);
  const uncontrolled = renderToStaticMarkup(<Switch aria-label="Airplane mode" defaultChecked />);

  test('a controlled switch starts with no slide and no colour fade', () => {
    for (const classes of [track(controlled), thumb(controlled)]) {
      expect(classes).not.toMatch(/\[transition:[^\]]*(translate|background-color|border-color)/);
    }
    expect(thumb(controlled)).toContain('[transition:scale_var(--transition-duration-fast)_var(--ease-press)]');
    expect(thumb(controlled)).toContain('motion-safe:group-[:active:not(:focus-visible,[data-disabled],[aria-readonly=true])]/switch:scale-x-[1.15]');
  });

  test('an uncontrolled switch only changes by the user, so it keeps the motion', () => {
    expect(track(uncontrolled)).toContain('data-checked:[transition:background-color_var(--transition-duration-normal)_var(--ease-out)');
    expect(thumb(uncontrolled)).toContain('[transition:translate_var(--transition-duration-moderate)_var(--ease-out)');
  });
});
