import { describe, expect, mock, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { duration } from '@vendure-io/design-tokens';
import * as motionReact from 'motion/react';
import type { ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// `useReducedMotion` reads a media query the server render cannot see. The
// tests below switch it.
let reduceMotion = false;
mock.module('motion/react', () => ({ ...motionReact, useReducedMotion: () => reduceMotion }));

const { CodeBlock } = await import('../code-block.tsx');
const { hiddenCopyOptions, shownCopyOptionLabel } = await import('./copy-options.tsx');
const { FormatProvider } = await import('../format-provider.tsx');

const source = readFileSync(join(import.meta.dir, 'copy-options.tsx'), 'utf8');

const NPM = { label: 'npm', value: 'npx @vendure/create my-shop' };
const PNPM = { label: 'pnpm', value: 'pnpm dlx @vendure/create my-shop' };
const BUN = { label: 'bun', value: 'bunx @vendure/create my-shop' };

const render = (copyOptions?: { label: string; value: string }[]) =>
  renderToStaticMarkup(
    <CodeBlock language="bash" copyOptions={copyOptions}>
      {NPM.value}
    </CodeBlock>,
  );

describe('CodeBlock copy options', () => {
  test('no option and one option render the plain copy button', () => {
    const plain = render();
    expect(plain).toContain('aria-label="Copy code"');
    expect(plain).not.toContain('data-slot="code-block-copy-options"');
    // It carries the icon swap of `CopyButton`.
    expect(plain.match(/data-slot="copy-state-icon"/g)).toHaveLength(1);
    expect(render([])).toBe(plain);
    expect(render([NPM])).toBe(plain);
    expect(render([PNPM])).toBe(plain);
  });

  test('package managers render the copy group with every version, the shown one marked', () => {
    const html = render([NPM, PNPM, BUN]);
    expect(html).toContain('role="group" aria-label="Copy options"');
    expect(html).toContain('aria-label="Copy for pnpm"');
    expect(html).toContain('aria-label="Copy for bun"');
    // The copy button and the marked option.
    expect(html.match(/aria-label="Copy for npm"/g)).toHaveLength(2);
    expect(html.match(/data-slot="code-block-copy-option"/g)).toHaveLength(3);
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).toContain('Terminal');
    // Every button carries the icon swap of `CopyButton`.
    expect(html.match(/data-slot="copy-state-icon"/g)).toHaveLength(4);
    // At rest no version shows an icon. The highlight is behind the shown one's name.
    expect(html).not.toMatch(/data-slot="code-block-copy-option-icon"[^>]*data-shown="true"/);
    expect(
      html.match(/data-slot="code-block-copy-option-highlight"[^>]*data-shown="true"/g),
    ).toHaveLength(1);
    // Closed, the options can be neither focused nor clicked.
    expect(html).toMatch(/data-slot="code-block-copy-options-surface"[^>]*inert/);
  });

  test('the versions of packageManagerSwitcher are the same strip', () => {
    const html = renderToStaticMarkup(
      <CodeBlock language="bash" packageManagerSwitcher>
        {NPM.value}
      </CodeBlock>,
    );
    expect(html.match(/data-slot="code-block-copy-option"/g)).toHaveLength(4);
    expect(html).toContain('Terminal');
  });

  test('a command that is the same for every package manager has the plain copy button', () => {
    const html = renderToStaticMarkup(
      <CodeBlock language="bash" packageManagerSwitcher>
        npm install
      </CodeBlock>,
    );
    const same = renderToStaticMarkup(
      <CodeBlock language="bash" packageManagerSwitcher>
        npm init
      </CodeBlock>,
    );
    expect(html).toContain('data-slot="code-block-copy-options"');
    expect(same).not.toContain('data-slot="code-block-copy-options"');
  });

  test('options that are not package managers leave out the shown one', () => {
    const html = render([
      { label: 'macOS', value: NPM.value },
      { label: 'Windows', value: 'x' },
    ]);
    expect(html.match(/data-slot="code-block-copy-option"/g)).toHaveLength(1);
    expect(html).not.toContain('aria-current');
    expect(html).toContain('aria-label="Copy for macOS"');
  });

  test('options that all match the shown code leave the plain button', () => {
    expect(render([NPM, { label: 'npm again', value: NPM.value }])).toBe(render());
  });

  test('the copy button keeps the plain name when no option is the shown code', () => {
    const html = render([PNPM, BUN]);
    expect(html).toContain('aria-label="Copy code"');
  });

  test('the options are every option whose text the block does not show', () => {
    expect(hiddenCopyOptions([NPM, PNPM, BUN], NPM.value)).toEqual([PNPM, BUN]);
    expect(hiddenCopyOptions([NPM, PNPM], 'something else')).toEqual([NPM, PNPM]);
    expect(shownCopyOptionLabel([NPM, PNPM], PNPM.value)).toBe('pnpm');
    expect(shownCopyOptionLabel([NPM, PNPM], 'something else')).toBeUndefined();
  });

  test('FormatProvider messages translate the option texts', () => {
    const html = renderToStaticMarkup(
      <FormatProvider messages={{ codeBlock: { copyFor: '{option} kopieren' } }}>
        <CodeBlock language="bash" copyOptions={[NPM, PNPM]}>
          {NPM.value}
        </CodeBlock>
      </FormatProvider>,
    );
    expect(html).toContain('aria-label="pnpm kopieren"');
  });

  test('labels translate the option texts, over FormatProvider messages', () => {
    const html = renderToStaticMarkup(
      <CodeBlock
        language="bash"
        copyOptions={[NPM, PNPM]}
        labels={{ copyFor: 'Kopieren für {option}', copyOptions: 'Kopieroptionen' }}
      >
        {NPM.value}
      </CodeBlock>,
    );
    const withProvider = renderToStaticMarkup(
      <FormatProvider messages={{ codeBlock: { copyFor: '{option} kopieren' } }}>
        <CodeBlock
          language="bash"
          copyOptions={[NPM, PNPM]}
          labels={{ copyFor: 'Kopieren für {option}' }}
        >
          {NPM.value}
        </CodeBlock>
      </FormatProvider>,
    );
    expect(withProvider).toContain('aria-label="Kopieren für pnpm"');
    expect(html).toContain('aria-label="Kopieren für pnpm"');
    expect(html).toContain('aria-label="Kopieroptionen"');
  });

  test('with full motion the closed surface is clipped to the button and the options sit under it', () => {
    reduceMotion = false;
    const html = render([NPM, PNPM]);
    expect(html).toContain('inset(0px 0px 0px calc(100% - var(--copy-button))');
    expect(html).toContain('translate-x-2');
  });

  test('with reduced motion nothing slides: the surface is unclipped and the options only fade', () => {
    reduceMotion = true;
    try {
      const html = render([NPM, PNPM]);
      expect(html).not.toContain('calc(100% - var(--copy-button))');
      expect(html).toContain('clip-path:inset(0px round var(--radius-xl))');
      expect(html).not.toContain('translate-x-2');
      expect(html).toContain('opacity-0 data-open:opacity-100');
    } finally {
      reduceMotion = false;
    }
  });
});

describe('CodeBlock with a package manager the app controls', () => {
  const OPTIONS = [NPM, PNPM, BUN];
  const html = (props: Partial<ComponentProps<typeof CodeBlock>>, code = NPM.value) =>
    renderToStaticMarkup(
      <CodeBlock language="bash" copyOptions={OPTIONS} {...props}>
        {code}
      </CodeBlock>,
    );
  /** The code the block shows, before the highlighter loads. */
  const shownCode = (markup: string) =>
    markup
      .match(/<pre class="shiki[^"]*"><code[^>]*>(.*?)<\/code><\/pre>/s)?.[1]
      ?.replace(/<[^>]+>/g, '');
  const markedOption = (markup: string) =>
    markup.match(/<button[^>]*aria-label="Copy for (\w+)"[^>]*aria-current="true"/)?.[1];

  test('the block shows the version of packageManager, marks it and names the copy button after it', () => {
    const markup = html({ packageManager: 'bun' });
    expect(shownCode(markup)).toBe(BUN.value);
    expect(markedOption(markup)).toBe('bun');
    expect(markup.match(/aria-label="Copy for bun"/g)).toHaveLength(2);
  });

  test('the versions of packageManagerSwitcher follow packageManager too', () => {
    const markup = renderToStaticMarkup(
      <CodeBlock language="bash" packageManagerSwitcher packageManager="pnpm">
        npm install @vendure/core
      </CodeBlock>,
    );
    expect(shownCode(markup)).toBe('pnpm add @vendure/core');
    expect(markedOption(markup)).toBe('pnpm');
  });

  test('a packageManager the block has no version for shows the block’s own code', () => {
    expect(shownCode(html({ packageManager: 'yarn' }))).toBe(NPM.value);
    const pnpmCode = html({ packageManager: 'yarn' }, PNPM.value);
    expect(shownCode(pnpmCode)).toBe(PNPM.value);
    expect(markedOption(pnpmCode)).toBe('pnpm');
  });

  test('without packageManager, a server render still starts with npm, whatever the code', () => {
    const markup = html({}, BUN.value);
    expect(shownCode(markup)).toBe(NPM.value);
    expect(markedOption(markup)).toBe('npm');
  });

  test('blocks that are not package-manager blocks ignore packageManager', () => {
    const copyOnly = [
      { label: 'macOS', value: NPM.value },
      { label: 'Windows', value: 'x' },
    ];
    expect(html({ copyOptions: copyOnly, packageManager: 'bun' })).toBe(
      html({ copyOptions: copyOnly }),
    );
    expect(html({ copyOptions: undefined, packageManager: 'bun' })).toBe(
      html({ copyOptions: undefined }),
    );
  });

  test('compact and wrap keep the controlled version, beside the copy options', () => {
    const markup = html({ packageManager: 'bun', compact: true, wrap: true });
    expect(shownCode(markup)).toBe(BUN.value);
    expect(markup).not.toContain('data-slot="code-block-header"');
    expect(markup).toContain('data-slot="code-block-toolbar"');
    expect(markup).toContain('whitespace-pre-wrap');
    expect(markup.indexOf('data-slot="code-block-copy-options"')).toBeGreaterThan(
      markup.indexOf(BUN.value),
    );
  });

  test('neither prop reaches the DOM', () => {
    const markup = html({ packageManager: 'bun', onPackageManagerChange: () => {} });
    const root = markup.match(/<div[^>]*data-slot="code-block"[^>]*>/)?.[0];
    expect(root).toBeDefined();
    expect(root).not.toMatch(/packagemanager/i);
  });
});

describe('CodeBlock copy options in a narrow block', () => {
  // The browser measures the room; the CopyOptionsNarrowWithActions story checks it.
  test('tight options take the same room from both sides of the name, so the highlight keeps its clip', () => {
    const html = render([NPM, PNPM]);
    const spacing = (name: string) => Number(html.match(new RegExp(`[" ]${name}-([\\d.]+)`))?.[1]);
    const tight = (name: string) => spacing(`group-data-tight/surface:${name}`);
    expect(tight('ps')).toBeLessThan(spacing('ps'));
    expect(spacing('ps') - tight('ps')).toBe(spacing('pe') - tight('pe'));
  });

  test('names without icons have even room around them, and the highlight has no icon to clip', () => {
    const html = render([NPM, PNPM]);
    const spacing = (name: string) =>
      Number(html.match(new RegExp(`group-data-names-only/surface:${name}-([\\d.]+)`))?.[1]);
    // The highlight ends 2px (0.5) before the next option.
    expect(spacing('pe') - 0.5).toBe(spacing('ps'));
    expect(html).toContain('group-data-names-only/surface:hidden');
    expect(html).toContain('data-names-only:[--icon-room:0px]');
  });

  test('the options are at full size before they are measured', () => {
    const html = render([NPM, PNPM]);
    expect(html).not.toContain('data-tight=');
    expect(html).not.toContain('data-names-only=');
  });
});

describe('CodeBlock copy option timing', () => {
  // copy-options.tsx keeps its delays as numbers so the ui source needs no
  // runtime import of the tokens package. They must match the tokens.
  test('the options close the fast token after the pointer leaves', () => {
    const delay = source.match(/const LEAVE_DELAY = (\d+)/)?.[1];
    expect(Number(delay)).toBe(Number.parseFloat(duration.fast));
  });

  test('a keyboard open does not animate', () => {
    expect(source).toContain("const instant = openedBy === 'keyboard'");
    expect(source).toContain("instant && 'transition-none");
  });
});
