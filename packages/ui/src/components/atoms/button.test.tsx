import { describe, expect, mock, test } from 'bun:test';
import type * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { Button, ButtonLabelSwap } from './button.tsx';
import { ButtonGroup } from './button-group.tsx';
import { slotTokens } from '../../test/slot-tokens.ts';

const buttonTokens = (element: React.ReactElement) => slotTokens(renderToStaticMarkup(element), 'button');

test.each(['icon-xs', 'icon-sm'] as const)('%s supports a visual-only hit area', (size) => {
  const button = <Button size={size} data-hit-area="visual" aria-label="More" />;
  expect(renderToStaticMarkup(button)).toContain('data-hit-area="visual"');
  expect(buttonTokens(button)).toContain('data-[hit-area=visual]:before:hidden');
});

describe('Button press feedback', () => {
  // Base UI's Button never emits data-pressed, so a data-pressed rule is dead.
  test('scales on :active, with a reduced-motion fallback', () => {
    const tokens = buttonTokens(<Button>Save</Button>);
    expect(tokens).toContain('active:scale-[0.97]');
    expect(tokens).toContain('focus-visible:active:scale-none');
    expect(tokens).toContain('motion-reduce:active:scale-none');
    expect(tokens).not.toContain('motion-reduce:active:scale-100');
    expect(tokens).toContain(
      '[transition:background-color_var(--transition-duration-quick)_var(--ease-default),border-color_var(--transition-duration-quick)_var(--ease-default),color_var(--transition-duration-quick)_var(--ease-default),opacity_var(--transition-duration-quick)_var(--ease-default),box-shadow_var(--transition-duration-quick)_var(--ease-default),scale_var(--transition-duration-moderate)_var(--ease-press)]',
    );
    expect(tokens).not.toContain('transition-all');
    expect(tokens.filter((token) => token.includes('data-pressed'))).toEqual([]);
  });
});

describe('Button v3 look', () => {
  test('uses the xl radius and 14px medium text', () => {
    const tokens = buttonTokens(<Button>Save</Button>);
    expect(tokens).toContain('rounded-xl');
    expect(tokens).toContain('text-sm');
    expect(tokens).toContain('font-medium');
  });

  test('default is 34px and sm is 28px, icon-only sizes are matching squares', () => {
    expect(buttonTokens(<Button>Save</Button>)).toEqual(expect.arrayContaining(['h-8.5', 'px-3.25', 'gap-1.75']));
    expect(buttonTokens(<Button size="sm">Save</Button>)).toContain('h-7');
    expect(buttonTokens(<Button size="icon" aria-label="More" />)).toContain('size-8.5');
    expect(buttonTokens(<Button size="icon-sm" aria-label="More" />)).toContain('size-7');
  });

  test('outline sits on the card fill with the outline edge (the border colour)', () => {
    const tokens = buttonTokens(<Button variant="outline">Cancel</Button>);
    expect(tokens).toContain('bg-card');
    expect(tokens).toContain('border-border');
    expect(tokens).not.toContain('border-input');
  });

  test('light outline paints its fill under the border, except inside a group', () => {
    // A padding-clipped fill lets shadow-control show through the translucent
    // light border, which darkens the side edges. Dark keeps the clip.
    const tokens = buttonTokens(<Button variant="outline">Cancel</Button>);
    expect(tokens).toContain('not-dark:[&:not([data-slot=button-group]>*)]:bg-clip-border');
  });

  test('primary, brand, outline, destructive and destructive-outline sit on shadow-control; disabled drops it', () => {
    for (const variant of ['default', 'brand', 'outline', 'destructive', 'destructive-outline'] as const) {
      expect(buttonTokens(<Button variant={variant}>Save</Button>)).toContain('shadow-control');
    }
    for (const variant of ['ghost', 'link', 'secondary'] as const) {
      expect(buttonTokens(<Button variant={variant}>Save</Button>)).not.toContain('shadow-control');
    }
    expect(buttonTokens(<Button>Save</Button>)).toContain('disabled:shadow-none');
  });

  test('outline hover steps the edge up to input, except inside a group, when invalid or aria-disabled', () => {
    const tokens = buttonTokens(<Button variant="outline">Cancel</Button>);
    expect(tokens).toContain(
      "[&:not([data-slot=button-group]>*,[data-slot=toggle-group-item][data-spacing='0'],[aria-invalid=true],[aria-disabled=true])]:hover:border-input",
    );
  });

  // destructive-foreground on destructive is checked at 4.5:1 in both modes in
  // @vendure-io/design-tokens (src/contrast.test.ts).
  test('destructive is a solid fill with destructive-foreground text', () => {
    const tokens = buttonTokens(<Button variant="destructive">Delete</Button>);
    expect(tokens).toContain('bg-destructive');
    expect(tokens).toContain('text-destructive-foreground');
    expect(tokens.filter((token) => /^(bg-destructive\/|text-destructive-subtle)/.test(token))).toEqual([]);
  });

  // destructive-text on the card and on the hover mix is checked at 4.5:1 in
  // both modes in @vendure-io/design-tokens (src/contrast.test.ts).
  test('destructive-outline is the outline button with a red label and a red hover tint', () => {
    const quiet = buttonTokens(<Button variant="destructive-outline">Tear down</Button>);
    const outline = buttonTokens(<Button variant="outline">Tear down</Button>);
    for (const token of ['border-border', 'bg-card', 'shadow-control']) {
      expect(outline).toContain(token);
      expect(quiet).toContain(token);
    }
    expect(quiet).toContain('text-destructive-text');
    expect(quiet).toContain('hover:bg-(--destructive-outline-hover)');
    expect(quiet).not.toContain('bg-destructive');
    expect(quiet).not.toContain('text-foreground');
  });
});

describe('Button data-icon padding', () => {
  test('no size narrows the icon side', () => {
    for (const size of ['default', 'xs', 'sm', 'lg'] as const) {
      const tokens = buttonTokens(<Button size={size}>Save</Button>);
      // Only the content inset reads the icon; no padding does.
      expect(
        tokens.filter((token) => token.includes('data-[icon=') && !token.includes('--content-inset')),
      ).toEqual([]);
    }
  });
});

describe('Button content inset', () => {
  // The distance from the box to the first letter: padding + 1px border, plus a
  // leading icon and the gap. A DataTable cell pulls the button back by it.
  test('each text size sets its inset, wider with a leading icon', () => {
    const expected = {
      default: ['3.25+1px', '9+1px'],
      xs: ['2+1px', '6+1px'],
      sm: ['2.5+1px', '8.25+1px'],
      lg: ['4+1px', '10+1px'],
    } as const;
    for (const [size, [plain, withIcon]] of Object.entries(expected)) {
      const tokens = buttonTokens(<Button size={size as keyof typeof expected}>Save</Button>);
      expect(tokens).toContain(`[--content-inset:calc(var(--spacing)*${plain})]`);
      expect(tokens).toContain(
        `has-data-[icon=inline-start]:[--content-inset:calc(var(--spacing)*${withIcon})]`,
      );
    }
  });

  test('icon-only sizes set no inset', () => {
    const tokens = buttonTokens(<Button size="icon" aria-label="More" />);
    expect(tokens.filter((token) => token.includes('[--content-inset:'))).toEqual([]);
  });
});

describe('Button menu chevron', () => {
  test('a ChevronDown turns while its menu is open, at once with reduced motion', () => {
    const tokens = buttonTokens(<Button>Deploy</Button>);
    expect(tokens).toContain('aria-expanded:[&>svg.lucide-chevron-down]:rotate-180');
    expect(tokens).toContain(
      '[&>svg]:[transition:opacity_var(--transition-duration-moderate)_var(--ease-default),rotate_var(--transition-duration-button-icon-turn)_var(--ease-out)]',
    );
    expect(tokens).toContain(
      'motion-reduce:[&>svg]:[transition:opacity_var(--transition-duration-moderate)_var(--ease-default)]',
    );
  });
});

describe('ButtonGroup', () => {
  test('draws one outer edge; children drop their own border', () => {
    const html = renderToStaticMarkup(
      <ButtonGroup>
        <Button variant="outline">Copy</Button>
        <Button variant="outline">Paste</Button>
      </ButtonGroup>,
    );
    const tokens = slotTokens(html, 'button-group');
    expect(tokens).toEqual(expect.arrayContaining(['inset-ring', 'inset-ring-border', 'bg-card', 'rounded-xl']));
    expect(tokens).toContain('*:data-slot:border-transparent');
    expect(tokens).toContain('[&>[data-slot]~[data-slot]]:border-s-border');
  });

  test('the group sits on shadow-control; children and a layout row of groups drop it', () => {
    const html = renderToStaticMarkup(
      <ButtonGroup>
        <Button variant="outline">Copy</Button>
      </ButtonGroup>,
    );
    const tokens = slotTokens(html, 'button-group');
    expect(tokens).toContain('shadow-control');
    expect(tokens).toContain('[&>[data-slot]:not([data-slot=button-group])]:shadow-none');
    expect(tokens).toContain('has-[>[data-slot=button-group]]:shadow-none');
  });

  test('variant="primary" puts the segments on one primary fill', () => {
    const html = renderToStaticMarkup(
      <ButtonGroup variant="primary">
        <Button>Deploy</Button>
        <Button size="icon" aria-label="More deploy options" />
      </ButtonGroup>,
    );
    expect(html).toContain('data-variant="primary"');
    const tokens = slotTokens(html, 'button-group');
    expect(tokens).toContain('bg-primary');
    expect(tokens).toContain('[&>[data-slot]~[data-slot]]:border-s-primary-foreground/20');
    expect(tokens).not.toContain('inset-ring');
  });
});

describe('ButtonLabelSwap', () => {
  const labels = ['Select', 'Selected'];
  const swapHtml = (active: number) =>
    renderToStaticMarkup(
      <Button>
        <ButtonLabelSwap labels={labels} active={active} />
      </Button>,
    );

  test('shows the active label; the others are hidden from the accessible name', () => {
    const html = swapHtml(1);
    expect(html).toContain('<span data-swap="before" aria-hidden="true"');
    expect(html).toContain('<span data-swap="in"');
    expect(html).not.toContain('data-swap="in" aria-hidden');
  });

  test('clips its width on one line, with the button timing', () => {
    const tokens = slotTokens(swapHtml(0), 'button-label-swap');
    expect(tokens).toContain('overflow-x-clip');
    expect(tokens).toContain('whitespace-nowrap');
    expect(tokens).toContain('[--label-swap-shift:calc(var(--spacing)*1)]');
  });
});

describe('Button aria-disabled', () => {
  // The real hover and press are checked in the DisabledWithReason story
  // (hoverText with keepsLook in the story test runner).
  test('disabled with focusableWhenDisabled keeps the tab stop and renders aria-disabled', () => {
    const html = renderToStaticMarkup(
      <Button disabled focusableWhenDisabled>
        Deploy
      </Button>,
    );
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('data-disabled=""');
    expect(html).not.toMatch(/ disabled=""/);
  });

  test('looks like native disabled, with a not-allowed cursor and no press', () => {
    const tokens = buttonTokens(<Button aria-disabled>Deploy</Button>);
    expect(tokens).toEqual(
      expect.arrayContaining([
        'aria-disabled:opacity-50',
        'aria-disabled:shadow-none',
        'aria-disabled:cursor-not-allowed',
        'aria-disabled:active:scale-none',
      ]),
    );
    expect(tokens).not.toContain('aria-disabled:pointer-events-none');
  });

  test('every variant undoes its hover fill while aria-disabled', () => {
    const rest = {
      default: 'aria-disabled:hover:bg-primary',
      brand: 'aria-disabled:hover:bg-brand',
      outline: 'aria-disabled:hover:bg-card',
      secondary: 'aria-disabled:hover:bg-secondary',
      ghost: 'aria-disabled:hover:bg-transparent',
      destructive: 'aria-disabled:hover:bg-destructive',
      'destructive-outline': 'aria-disabled:hover:bg-card',
      link: 'aria-disabled:hover:no-underline',
    } as const;
    for (const [variant, token] of Object.entries(rest)) {
      expect(buttonTokens(<Button variant={variant as keyof typeof rest}>Deploy</Button>)).toContain(token);
    }
    expect(buttonTokens(<Button variant="ghost">Deploy</Button>)).toContain(
      'aria-disabled:hover:text-foreground-secondary',
    );
  });

  test('a decorative icon keeps its rest strength on hover', () => {
    const icon = "[&>svg:not([role=status]):not([class*='opacity-'])]";
    expect(buttonTokens(<Button variant="outline">Deploy</Button>)).toContain(`aria-disabled:hover:${icon}:opacity-55`);
    const primary = buttonTokens(<Button>Deploy</Button>);
    expect(primary).toContain(`aria-disabled:hover:${icon}:opacity-75`);
    expect(primary).not.toContain(`aria-disabled:hover:${icon}:opacity-55`);
  });
});

// There is no DOM in this suite, so the keyboard and click behaviour is read
// from the props the link receives. Real Enter and click activation runs in the
// AsLink and DisabledLink stories (test-storybook).
describe('Button rendered as a link', () => {
  // A router link: takes `to`, draws an `<a href>`, and records its props.
  let received: React.ComponentProps<'a'> = {};
  function RouterLink({ to, ...props }: React.ComponentProps<'a'> & { to: string }) {
    received = props;
    return <a href={to} {...props} />;
  }

  test('an anchor render keeps the link role and the full button look', () => {
    const html = renderToStaticMarkup(
      <Button variant="outline" render={<a href="/projects" />}>
        Projects
      </Button>,
    );
    expect(html).toMatch(/^<a /);
    expect(html).toContain('href="/projects"');
    expect(html).not.toMatch(/ role="/);
    expect(html).not.toMatch(/ type="/);
    const tokens = slotTokens(html, 'button');
    expect(tokens).toEqual(
      expect.arrayContaining(['bg-card', 'shadow-control', 'h-8.5', 'active:scale-[0.97]', 'aria-disabled:opacity-50']),
    );
    expect(tokens).toContain('focus-visible:outline-ring');
  });

  test('a custom link component keeps the link role, found by its `to` or `href`', () => {
    const router = renderToStaticMarkup(<Button render={<RouterLink to="/team" />}>Team</Button>);
    expect(router).toContain('href="/team"');
    expect(router).not.toMatch(/ role="/);
    expect(router).toContain('data-slot="button"');
    const href = renderToStaticMarkup(<Button render={<RouterLink to="/x" href="/y" />}>Team</Button>);
    expect(href).not.toMatch(/ role="/);
  });

  test('the default and a non-link render keep the button role', () => {
    expect(renderToStaticMarkup(<Button>Save</Button>)).toMatch(/^<button [^>]*type="button"/);
    expect(renderToStaticMarkup(<Button>Save</Button>)).not.toMatch(/ role="/);
    expect(renderToStaticMarkup(<Button render={<div />}>Save</Button>)).toContain('role="button"');
  });

  test('a link gets none of the button key handling: Enter follows it, Space scrolls', () => {
    renderToStaticMarkup(<Button render={<RouterLink to="/team" />}>Team</Button>);
    expect(received.onKeyDown).toBeUndefined();
    expect(received.onKeyUp).toBeUndefined();
    expect(received.tabIndex).toBeUndefined();
  });

  test('a disabled anchor loses its href, says it is disabled and leaves the tab order', () => {
    const html = renderToStaticMarkup(
      <Button disabled render={<a href="/billing" />}>
        Billing
      </Button>,
    );
    expect(html).not.toContain('href=');
    expect(html).toContain('role="link"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('data-disabled=""');
    expect(html).toContain('tabindex="-1"');
  });

  test('focusableWhenDisabled keeps the tab stop, for a link with a tooltip', () => {
    const html = renderToStaticMarkup(
      <Button disabled focusableWhenDisabled render={<a href="/billing" />}>
        Billing
      </Button>,
    );
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain('tabindex');
    // disabled and nativeButton never reach the DOM
    expect(html).not.toMatch(/ disabled[ =>]/);
    expect(html).not.toContain('nativebutton');
  });

  test('a disabled link does not navigate: its click and middle click are prevented', () => {
    renderToStaticMarkup(
      <Button disabled render={<RouterLink to="/billing" />}>
        Billing
      </Button>,
    );
    for (const handler of [received.onClick, received.onAuxClick]) {
      const preventDefault = mock(() => {});
      handler?.({ preventDefault } as unknown as React.MouseEvent<HTMLAnchorElement>);
      expect(preventDefault).toHaveBeenCalledTimes(1);
    }
  });

  test('an enabled link has no click handler of its own', () => {
    renderToStaticMarkup(<Button render={<RouterLink to="/team" />}>Team</Button>);
    expect(received.onClick).toBeUndefined();
    expect(received['aria-disabled']).toBeUndefined();
  });
});
