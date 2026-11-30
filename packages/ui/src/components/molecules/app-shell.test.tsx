import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { slotTokens } from '../../test/slot-tokens.ts';
import { SidebarInset } from '../atoms/sidebar.tsx';
import {
  AppShell,
  AppShellContent,
  AppShellHeader,
  AppShellMain,
  AppShellPage,
  AppShellSidebar,
  pageEnterClassName,
  pageFrameClassName,
} from './app-shell.tsx';
import { SkipLink } from './skip-link.tsx';

test('AppShell exposes a matching skip link and focus target', () => {
  const html = renderToStaticMarkup(
    <>
      <SkipLink />
      <AppShell>
        <AppShellContent>
          <AppShellHeader>Header</AppShellHeader>
          <AppShellMain>Content</AppShellMain>
        </AppShellContent>
      </AppShell>
    </>,
  );
  expect(html).toContain('href="#main-content"');
  expect(html).toContain('id="main-content"');
  expect(html).toContain('tabindex="-1"');
  expect(html).toContain('data-slot="app-shell-header"');
});

test('AppShell is viewport-bound, so main scrolls and the header stays in view', () => {
  const html = renderToStaticMarkup(
    <AppShell>
      <AppShellContent>
        <AppShellMain>Content</AppShellMain>
      </AppShellContent>
    </AppShell>,
  );

  expect(html).toContain('h-svh');
  expect(html).toContain('overflow-hidden');
  expect(html).toContain('min-h-0 min-w-0 flex-1 overflow-auto');
});

test('AppShellMain can leave scroll ownership to its container', () => {
  const html = renderToStaticMarkup(<AppShellMain scrollOwner="container">Content</AppShellMain>);

  expect(html).toContain('min-w-0 flex-1 outline-none');
  expect(html).not.toContain('overflow-auto');
  expect(html).toContain('id="main-content"');
  expect(html).toContain('tabindex="-1"');
});

test('SidebarInset can be structural when AppShellMain owns the landmark', () => {
  const html = renderToStaticMarkup(
    <SidebarInset render={<div />}>
      <AppShellHeader>Header</AppShellHeader>
      <AppShellMain>Content</AppShellMain>
    </SidebarInset>,
  );

  expect(html.match(/<main/g)).toHaveLength(1);
  expect(html).toContain('data-slot="sidebar-inset"');
  expect(html).toContain('data-slot="app-shell-main"');
});

test('AppShellHeader is a 52px opaque sticky bar with an inset hairline', () => {
  const html = renderToStaticMarkup(<AppShellHeader>Header</AppShellHeader>);
  const tag = html.match(/<header[^>]*>/)?.[0] ?? '';
  const tokens = (tag.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/);

  expect(tokens).toEqual(
    expect.arrayContaining([
      'h-13',
      'sticky',
      'top-0',
      'bg-background',
      'shadow-[inset_0_-1px_0_var(--border)]',
    ]),
  );
  expect(tokens).not.toContain('h-12');
  expect(tokens.filter((token) => /backdrop-blur|\/85$|^border-b$/.test(token))).toEqual([]);
});

// The 28px toggle centres in the 52px bar, 12px from the top. The header keeps
// the same 12px on the toggle's start (ps-3, no toggle margin) and on its end
// (the 6px gap plus a 6px end margin), whatever margin a consumer passes.
test('AppShellHeader frames the sidebar toggle with an even 12px', () => {
  const html = renderToStaticMarkup(<AppShellHeader>Header</AppShellHeader>);
  const tag = html.match(/<header[^>]*>/)?.[0] ?? '';
  const tokens = (tag.match(/class="([^"]*)"/)?.[1] ?? '').replaceAll('&amp;', '&').split(/\s+/);

  expect(tokens).toEqual(
    expect.arrayContaining([
      'h-13',
      'ps-3',
      'gap-1.5',
      '[&_[data-slot=sidebar-trigger]]:ms-0',
      '[&_[data-slot=sidebar-trigger]]:me-1.5',
    ]),
  );
});

// Forced-colors mode removes box shadows. The hairline comes back there as a
// CanvasText border on an ::after line, which overlays the header instead of
// taking a pixel from it. In normal mode nothing changes.
test('AppShellHeader ends its content on the page gutter', () => {
  const html = renderToStaticMarkup(<AppShellHeader>Header</AppShellHeader>);
  const tokens = (html.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/);
  const gutter = pageFrameClassName.match(/--app-shell-page-gutter:--spacing\((\d+)\)/)?.[1];

  expect(gutter).toBe('4');
  expect(tokens.filter((name) => /(^|:)(p|px|pe|pr)-/.test(name))).toEqual([`pe-${gutter}`]);
});

test('AppShellHeader keeps a hairline in forced-colors mode without a border on the box', () => {
  const html = renderToStaticMarkup(<AppShellHeader>Header</AppShellHeader>);
  const tag = html.match(/<header[^>]*>/)?.[0] ?? '';
  const tokens = (tag.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/);

  expect(tokens).toEqual(
    expect.arrayContaining([
      'forced-colors:after:absolute',
      'forced-colors:after:bottom-0',
      'forced-colors:after:inset-x-0',
      'forced-colors:after:border-b',
      'forced-colors:after:border-[CanvasText]',
    ]),
  );
  expect(tokens.filter((token) => /^(forced-colors:)?border-b$/.test(token))).toEqual([]);
});

test('the page is flat: the content is not inset, and the sidebar has a 1px end border', () => {
  const html = renderToStaticMarkup(
    <AppShell>
      <AppShellSidebar>Nav</AppShellSidebar>
      <AppShellContent>
        <AppShellHeader>Header</AppShellHeader>
        <AppShellMain>Content</AppShellMain>
      </AppShellContent>
    </AppShell>,
  );
  const content = slotTokens(html, 'app-shell-content');
  for (const token of ['m-3', 'rounded-xl', 'border', 'border-border/60', 'bg-surface']) {
    expect(content).not.toContain(token);
  }
  expect(slotTokens(html, 'app-shell-sidebar')).toEqual(
    expect.arrayContaining(['border-e', 'border-sidebar-border']),
  );
  expect(slotTokens(html, 'app-shell-header')).not.toContain(
    'in-data-[slot=app-shell-content]:bg-surface',
  );
});

test('AppShellPage enters with the page-enter motion, and only fades with reduced motion', () => {
  const html = renderToStaticMarkup(<AppShellPage className="flex">Page</AppShellPage>);
  const tokens = (html.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/);

  expect(html).toContain('data-slot="app-shell-page"');
  expect(tokens).toEqual(
    expect.arrayContaining(['animate-page-enter', 'motion-reduce:animate-page-fade', 'flex']),
  );
  expect(pageEnterClassName).toBe('animate-page-enter motion-reduce:animate-page-fade');
});

test('Only the page moves: main, the header and the content region carry no enter motion', () => {
  const html = renderToStaticMarkup(
    <AppShell>
      <AppShellContent>
        <AppShellHeader>Header</AppShellHeader>
        <AppShellMain>
          <AppShellPage>Page</AppShellPage>
        </AppShellMain>
      </AppShellContent>
    </AppShell>,
  );

  expect(html.match(/animate-page-enter/g)).toHaveLength(1);
  expect(html).toMatch(/<main[^>]*><div data-slot="app-shell-page"/);
});

test('AppShellPage is the page frame: centred, 1480px of content, the gutter on every side', () => {
  const html = renderToStaticMarkup(<AppShellPage>Page</AppShellPage>);
  const tokens = (html.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/);

  expect(tokens).toEqual(expect.arrayContaining(pageFrameClassName.split(' ')));
  expect(pageFrameClassName.split(' ')).toEqual(
    expect.arrayContaining([
      '[--app-shell-page-width:1480px]',
      '[--app-shell-page-gutter:--spacing(4)]',
      'mx-auto',
      'w-full',
      // The gutter sits outside the 1480px: the frame adds two gutters to the cap.
      'max-w-[calc(var(--app-shell-page-width)+2*var(--app-shell-page-gutter))]',
      // The same gutter on every side, the top included.
      'p-(--app-shell-page-gutter)',
    ]),
  );
  // One gutter at every width: no breakpoint sets another value.
  expect(
    pageFrameClassName.split(' ').filter((name) => name.includes('--app-shell-page-gutter:')),
  ).toEqual(['[--app-shell-page-gutter:--spacing(4)]']);
});
