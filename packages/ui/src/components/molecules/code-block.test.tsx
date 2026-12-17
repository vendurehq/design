import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { highlightCode } from '../../lib/highlight.ts';
import { matchFileTypeIcon } from './code-block/file-type-icons.tsx';
import {
  choosePackageManager,
  getStoredPackageManager,
  packageManagerSource,
  STORAGE_EVENT,
  STORAGE_KEY,
  setStoredPackageManager,
  subscribeToPackageManager,
} from './code-block/package-manager-storage.ts';
import { processCode } from './code-block/process-code.ts';
import { transformCommand } from './code-block/transform-command.tsx';
import * as codeBlock from './code-block.tsx';
import { FormatProvider } from './format-provider.tsx';

describe('transformCommand', () => {
  describe('npx → dlx / bunx', () => {
    test('pnpm rewrites npx to pnpm dlx', () => {
      expect(transformCommand('npx create-vendure-app my-shop', 'pnpm')).toBe(
        'pnpm dlx create-vendure-app my-shop',
      );
    });
    test('yarn rewrites npx to yarn dlx', () => {
      expect(transformCommand('npx create-vendure-app my-shop', 'yarn')).toBe(
        'yarn dlx create-vendure-app my-shop',
      );
    });
    test('bun rewrites npx to bunx', () => {
      expect(transformCommand('npx create-vendure-app my-shop', 'bun')).toBe(
        'bunx create-vendure-app my-shop',
      );
    });
  });

  describe('npm create | npm init → <pm> create', () => {
    test('pnpm', () => {
      expect(transformCommand('npm create vite', 'pnpm')).toBe('pnpm create vite');
    });
    test('yarn', () => {
      expect(transformCommand('npm create vite', 'yarn')).toBe('yarn create vite');
    });
    test('bun', () => {
      expect(transformCommand('npm create vite', 'bun')).toBe('bun create vite');
    });
    test('npm init maps to create as well', () => {
      expect(transformCommand('npm init vite', 'pnpm')).toBe('pnpm create vite');
      expect(transformCommand('npm init vite', 'yarn')).toBe('yarn create vite');
      expect(transformCommand('npm init vite', 'bun')).toBe('bun create vite');
    });
  });

  describe('npm install|i|add <pkgs> → <pm> add <pkgs>', () => {
    for (const verb of ['install', 'i', 'add'] as const) {
      test(`pnpm rewrites "npm ${verb} <pkg>" to "pnpm add <pkg>"`, () => {
        expect(transformCommand(`npm ${verb} @vendure/core`, 'pnpm')).toBe(
          'pnpm add @vendure/core',
        );
      });
      test(`yarn rewrites "npm ${verb} <pkg>" to "yarn add <pkg>"`, () => {
        expect(transformCommand(`npm ${verb} @vendure/core`, 'yarn')).toBe(
          'yarn add @vendure/core',
        );
      });
      test(`bun rewrites "npm ${verb} <pkg>" to "bun add <pkg>"`, () => {
        expect(transformCommand(`npm ${verb} @vendure/core`, 'bun')).toBe('bun add @vendure/core');
      });
    }

    test('preserves multiple packages', () => {
      expect(transformCommand('npm install @vendure/core @vendure/email-plugin', 'pnpm')).toBe(
        'pnpm add @vendure/core @vendure/email-plugin',
      );
    });
  });

  describe('dev-flag handling on add', () => {
    test('pnpm keeps -D', () => {
      expect(transformCommand('npm install -D typescript', 'pnpm')).toBe('pnpm add -D typescript');
    });
    test('yarn keeps -D', () => {
      expect(transformCommand('npm install -D typescript', 'yarn')).toBe('yarn add -D typescript');
    });
    test('bun lowercases the flag to -d', () => {
      expect(transformCommand('npm install -D typescript', 'bun')).toBe('bun add -d typescript');
    });
    test('--save-dev normalizes the same as -D', () => {
      expect(transformCommand('npm install --save-dev typescript', 'pnpm')).toBe(
        'pnpm add -D typescript',
      );
      expect(transformCommand('npm install --save-dev typescript', 'bun')).toBe(
        'bun add -d typescript',
      );
    });

    test('a package name containing "-D" is not treated as the dev flag', () => {
      expect(transformCommand('npm install my-Dashboard-widget', 'pnpm')).toBe(
        'pnpm add my-Dashboard-widget',
      );
    });
  });

  describe('bare npm install | i | ci → install', () => {
    for (const verb of ['install', 'i', 'ci'] as const) {
      test(`pnpm rewrites bare "npm ${verb}" to "pnpm install"`, () => {
        expect(transformCommand(`npm ${verb}`, 'pnpm')).toBe('pnpm install');
      });
      test(`yarn rewrites bare "npm ${verb}" to "yarn"`, () => {
        expect(transformCommand(`npm ${verb}`, 'yarn')).toBe('yarn');
      });
      test(`bun rewrites bare "npm ${verb}" to "bun install"`, () => {
        expect(transformCommand(`npm ${verb}`, 'bun')).toBe('bun install');
      });
    }
  });

  describe('npm run <script>', () => {
    test('pnpm keeps run', () => {
      expect(transformCommand('npm run build', 'pnpm')).toBe('pnpm run build');
    });
    test('yarn drops run', () => {
      expect(transformCommand('npm run build', 'yarn')).toBe('yarn build');
    });
    test('bun keeps run', () => {
      expect(transformCommand('npm run build', 'bun')).toBe('bun run build');
    });
  });

  describe('npm remove | uninstall | rm → <pm> remove', () => {
    for (const verb of ['remove', 'uninstall', 'rm'] as const) {
      test(`pnpm rewrites "npm ${verb} <pkg>" to "pnpm remove <pkg>"`, () => {
        expect(transformCommand(`npm ${verb} @vendure/core`, 'pnpm')).toBe(
          'pnpm remove @vendure/core',
        );
      });
      test(`yarn rewrites "npm ${verb} <pkg>" to "yarn remove <pkg>"`, () => {
        expect(transformCommand(`npm ${verb} @vendure/core`, 'yarn')).toBe(
          'yarn remove @vendure/core',
        );
      });
      test(`bun rewrites "npm ${verb} <pkg>" to "bun remove <pkg>"`, () => {
        expect(transformCommand(`npm ${verb} @vendure/core`, 'bun')).toBe(
          'bun remove @vendure/core',
        );
      });
    }
  });

  describe('npm exec → <pm> exec / bun x', () => {
    test('pnpm', () => {
      expect(transformCommand('npm exec cowsay', 'pnpm')).toBe('pnpm exec cowsay');
    });
    test('yarn', () => {
      expect(transformCommand('npm exec cowsay', 'yarn')).toBe('yarn exec cowsay');
    });
    test('bun uses bun x', () => {
      expect(transformCommand('npm exec cowsay', 'bun')).toBe('bun x cowsay');
    });
  });

  describe('multi-line and non-npm content', () => {
    test('rewrites npm lines and leaves other lines untouched', () => {
      const input = 'cd my-shop\nnpm install\necho done';
      expect(transformCommand(input, 'pnpm')).toBe('cd my-shop\npnpm install\necho done');
    });

    test('rewrites each npm line independently in a mixed block', () => {
      const input = 'npm install @vendure/core\nnpm run build';
      expect(transformCommand(input, 'yarn')).toBe('yarn add @vendure/core\nyarn build');
    });

    test('leaves a block with no npm/npx lines unchanged', () => {
      const input = 'cd my-shop\ngit init\ncode .';
      expect(transformCommand(input, 'bun')).toBe(input);
    });

    test('preserves the leading whitespace of indented command lines', () => {
      const input = 'if [ -d my-shop ]; then\n  npx create-vendure-app my-shop\nfi';
      expect(transformCommand(input, 'bun')).toBe(
        'if [ -d my-shop ]; then\n  bunx create-vendure-app my-shop\nfi',
      );
      expect(transformCommand('\tnpm install @vendure/core', 'pnpm')).toBe(
        '\tpnpm add @vendure/core',
      );
    });
  });

  describe('npm target is the identity transform', () => {
    for (const input of [
      'npm install @vendure/core',
      'npm run build',
      'npx create-vendure-app',
      'npm install -D typescript',
    ]) {
      test(`returns "${input}" unchanged`, () => {
        expect(transformCommand(input, 'npm')).toBe(input);
      });
    }
  });
});

describe('processCode', () => {
  describe('filename directive extraction', () => {
    test('pulls a `// filename:` first line into extractedFilename and removes it', () => {
      const result = processCode('// filename: src/foo.ts\nconst x = 1;', 'typescript');
      expect(result.extractedFilename).toBe('src/foo.ts');
      expect(result.cleanCode).toBe('const x = 1;');
    });

    test('leaves cleanCode free of the directive', () => {
      const result = processCode(
        '// filename: src/plugins/loyalty/loyalty.plugin.ts\nexport class LoyaltyPlugin {}',
        'typescript',
      );
      expect(result.cleanCode).not.toContain('filename:');
      expect(result.cleanCode).toContain('export class LoyaltyPlugin {}');
    });

    test('no directive → cleanCode is the input, extractedFilename undefined', () => {
      const result = processCode('const x = 1;', 'typescript');
      expect(result.cleanCode).toBe('const x = 1;');
      expect(result.extractedFilename).toBeUndefined();
    });
  });

  describe('notation handling for unsupported languages', () => {
    test('strips a trailing `// [!code highlight]` from a json line', () => {
      const result = processCode('{\n  "port": 3000 // [!code highlight]\n}', 'json');
      expect(result.cleanCode).not.toContain('[!code');
      expect(result.cleanCode).toContain('"port": 3000');
    });

    test('drops a notation-only line entirely', () => {
      const result = processCode('{\n  // [!code focus]\n  "port": 3000\n}', 'json');
      expect(result.cleanCode).not.toContain('[!code');
      expect(result.cleanCode).not.toContain('focus');
      expect(result.cleanCode).toContain('"port": 3000');
    });

    test('strips a `# [!code ++]` notation for text-like languages', () => {
      const result = processCode('plain value # [!code ++]', 'text');
      expect(result.cleanCode).not.toContain('[!code');
      expect(result.cleanCode).toContain('plain value');
    });

    test('strips notations for languages without a bundled grammar (e.g. java)', () => {
      // java falls back to the 'ini' grammar, where the notation comment would
      // render as literal text instead of being consumed by the transformer.
      const result = processCode('int port = 3000; // [!code highlight]', 'java');
      expect(result.cleanCode).toBe('int port = 3000;');
    });

    test('keeps CRLF line endings', () => {
      const result = processCode(
        'int a; // [!code ++] \r\n// [!code focus]\r\nint b; # [!code --]\r\nint c;',
        'java',
      );
      expect(result.cleanCode).toBe('int a;\r\nint b;\r\nint c;');
    });
  });

  describe('notation preservation for supported languages', () => {
    test('leaves `// [!code highlight]` intact for typescript', () => {
      const input = 'const port = 3000; // [!code highlight]';
      const result = processCode(input, 'typescript');
      expect(result.cleanCode).toContain('[!code highlight]');
    });

    test('leaves `# [!code ++]` intact for bash', () => {
      const input = 'npm install @vendure/core # [!code ++]';
      const result = processCode(input, 'bash');
      expect(result.cleanCode).toContain('[!code ++]');
    });
  });
});

describe('matchFileTypeIcon', () => {
  test('matches by extension', () => {
    expect(matchFileTypeIcon('vendure-config.ts')?.title).toBe('TypeScript');
    expect(matchFileTypeIcon('ProductList.tsx')?.title).toBe('React');
    expect(matchFileTypeIcon('package.json')?.title).toBe('JSON');
    expect(matchFileTypeIcon('docker-compose.yml')?.title).toBe('YAML');
    expect(matchFileTypeIcon('order.graphql')?.title).toBe('GraphQL');
    expect(matchFileTypeIcon('deploy.sh')?.title).toBe('Bash');
  });

  test('matches on the basename of a path with dots in it', () => {
    expect(matchFileTypeIcon('src/plugins/reviews/reviews.plugin.spec.ts')?.title).toBe(
      'TypeScript',
    );
  });

  test('is case-insensitive', () => {
    expect(matchFileTypeIcon('README.MD')?.title).toBe('Markdown');
  });

  test('matches Dockerfile by basename, with or without a directory', () => {
    expect(matchFileTypeIcon('Dockerfile')?.title).toBe('Docker');
    expect(matchFileTypeIcon('docker/Dockerfile')?.title).toBe('Docker');
  });

  test('returns undefined for unknown extensions, dotfiles and extensionless names', () => {
    expect(matchFileTypeIcon('main.rs')).toBeUndefined();
    expect(matchFileTypeIcon('.env')).toBeUndefined();
    expect(matchFileTypeIcon('LICENSE')).toBeUndefined();
  });
});

describe('CodeBlock blank lines', () => {
  const { CodeBlock } = codeBlock;
  const lines = (code: string) =>
    [
      ...renderToStaticMarkup(<CodeBlock language="typescript">{code}</CodeBlock>).matchAll(
        /<span class="line[^"]*">(.*?)<\/span>/gs,
      ),
    ].map(([, content]) => content);

  // Before Shiki loads. The BlankLines story checks the highlighted code.
  test('every blank line holds a line break, so it keeps its height and its place in a selection', () => {
    expect(lines('\na\n\n\nb\n')).toEqual(['<br/>', 'a', '<br/>', '<br/>', 'b', '<br/>']);
  });

  test('a line of spaces and a line of code stay as they are', () => {
    expect(lines('a\n  \nb')).toEqual(['a', '  ', 'b']);
  });
});

describe('CodeBlock', () => {
  test('the module exports only the component API', () => {
    expect(Object.keys(codeBlock).sort()).toEqual(['CodeBlock', 'CodeBlockAction']);
  });

  test('the root sets no outer margin', () => {
    const html = renderToStaticMarkup(
      <codeBlock.CodeBlock language="bash">npm install</codeBlock.CodeBlock>,
    );
    const root = html.match(/<div[^>]*data-slot="code-block"[^>]*>/)?.[0] ?? '';
    expect(root).not.toBe('');
    expect(root).not.toMatch(/\bm[trblxy]?-\d/);
  });
});

describe('CodeBlock compact and wrap', () => {
  const { CodeBlock, CodeBlockAction } = codeBlock;
  const command = 'npx @vendure/create my-shop';
  const html = (props: codeBlock.CodeBlockProps) =>
    renderToStaticMarkup(
      <CodeBlock language="bash" {...props}>
        {props.children ?? command}
      </CodeBlock>,
    );
  const HEADER = 'data-slot="code-block-header"';
  const COPY = 'aria-label="Copy code"';
  const WRAPS = 'whitespace-pre-wrap';

  test('the default has the header, no compact toolbar and no wrapping', () => {
    const markup = html({});
    expect(markup).toContain(HEADER);
    expect(markup).not.toContain('data-slot="code-block-toolbar"');
    expect(markup).not.toContain(WRAPS);
  });

  test('hideHeader alone still hides the copy button', () => {
    const markup = html({ hideHeader: true });
    expect(markup).not.toContain(HEADER);
    expect(markup).not.toContain(COPY);
  });

  test('compact has no header and keeps one copy button after the code', () => {
    const markup = html({ compact: true });
    expect(markup).not.toContain(HEADER);
    expect(markup.match(/aria-label="Copy code"/g)).toHaveLength(1);
    expect(markup.indexOf(COPY)).toBeGreaterThan(markup.indexOf(command));
    expect(markup).not.toContain(WRAPS);
  });

  test('compact with hideHeader is the same as compact', () => {
    const controls = {
      packageManagerSwitcher: true,
      actions: <CodeBlockAction icon={null} label="Explain" onClick={() => {}} />,
    };
    const markup = html({ compact: true, hideHeader: true, ...controls });
    expect(markup).toBe(html({ compact: true, ...controls }));
    expect(markup).toContain('aria-label="Explain"');
    expect(markup.match(/data-slot="code-block-copy-option"/g)).toHaveLength(4);
  });

  test('compact shows no filename, from the prop or the first line', () => {
    expect(html({ compact: true, filename: 'create.sh' })).not.toContain('create.sh');
    const markup = html({ compact: true, children: `// filename: create.sh\n${command}` });
    expect(markup).not.toContain('create.sh');
    expect(markup).toContain(command);
  });

  test('compact reads the labels', () => {
    expect(html({ compact: true, labels: { copyCode: 'Copy command' } })).toContain(
      'aria-label="Copy command"',
    );
  });

  test('compact keeps the expander of a long block', () => {
    const long = Array.from({ length: 60 }, (_, i) => `line ${i}`).join('\n');
    expect(html({ compact: true, children: long })).toContain('Show 48 more lines');
  });

  test('wrap keeps the header and the text', () => {
    const markup = html({ wrap: true });
    expect(markup).toContain(HEADER);
    expect(markup).toContain(WRAPS);
    expect(markup).toContain(command);
  });

  test('neither prop reaches the DOM', () => {
    const root = html({ compact: true, wrap: true }).match(/<div[^>]*data-slot="code-block"[^>]*>/);
    expect(root?.[0]).not.toMatch(/ (compact|wrap)=/);
  });
});

describe('CodeBlock texts', () => {
  const { CodeBlock } = codeBlock;
  const html = (node: React.ReactElement) => renderToStaticMarkup(node);
  const long = Array.from({ length: 60 }, (_, i) => `line ${i}`).join('\n');
  const de = {
    codeBlock: {
      copyCode: 'Code kopieren',
      code: 'Quelltext',
      showMore: '{count} weitere Zeilen zeigen',
    },
  };

  test('shows the English defaults', () => {
    const markup = html(<CodeBlock>{long}</CodeBlock>);

    expect(markup).toContain('aria-label="Copy code"');
    expect(markup).toContain('<span>Code</span>');
    // 60 lines, 12 of them visible when collapsed.
    expect(markup).toContain('Show 48 more lines');
  });

  test('reads the texts from FormatProvider messages', () => {
    const markup = html(
      <FormatProvider messages={de}>
        <CodeBlock>{long}</CodeBlock>
      </FormatProvider>,
    );

    expect(markup).toContain('aria-label="Code kopieren"');
    expect(markup).toContain('<span>Quelltext</span>');
    expect(markup).toContain('48 weitere Zeilen zeigen');
  });

  test('the labels prop wins over FormatProvider messages', () => {
    const markup = html(
      <FormatProvider messages={de}>
        <CodeBlock
          labels={{
            copyCode: 'Copier',
            code: 'Texte',
            showMore: 'Afficher {count} lignes de plus',
          }}
        >
          {long}
        </CodeBlock>
      </FormatProvider>,
    );

    expect(markup).toContain('aria-label="Copier"');
    expect(markup).toContain('<span>Texte</span>');
    expect(markup).toContain('Afficher 48 lignes de plus');
    expect(markup).not.toContain('Code kopieren');
  });

  test('formats the hidden line count with the FormatProvider locale', () => {
    const markup = html(
      <FormatProvider locale="ar-EG">
        <CodeBlock>{Array.from({ length: 1500 }, (_, i) => `line ${i}`).join('\n')}</CodeBlock>
      </FormatProvider>,
    );

    expect(markup).toContain('Show ١٬٤٨٨ more lines');
  });
});

describe('highlighted words on a tinted line', () => {
  // The browser check of the contrast is in code-block-contrast.stories.tsx.
  const TINTED_WORD = '.line:is(.highlighted,.diff)_.highlighted-word';

  for (const notation of ['highlight', '++', '--']) {
    test(`a word on a [!code ${notation}] line sits in the line it is styled by`, async () => {
      const html = await highlightCode(
        `// [!code word:const]\nconst a = 1;\nconst b = 2; // [!code ${notation}]`,
        'tsx',
      );
      const [plain = '', tinted = ''] = html.match(/<span class="line.*/g) ?? [];
      expect(plain).not.toMatch(/class="line [^"]*(highlighted|diff)/);
      expect(tinted).toMatch(/class="line [^"]*(highlighted|diff)/);
      for (const line of [plain, tinted]) {
        expect(line).toMatch(/class="highlighted-word">const</);
      }
    });
  }

  test('the word takes the card fill and an underline instead of a second tint', () => {
    const html = renderToStaticMarkup(
      <codeBlock.CodeBlock>const a = 1;</codeBlock.CodeBlock>,
    ).replaceAll('&amp;', '&');
    expect(html).toContain(`[&_${TINTED_WORD}]:bg-card`);
    expect(html).toContain(`[&_${TINTED_WORD}]:border-code-highlight-accent`);
  });
});

describe('package manager storage', () => {
  const originalWindow = globalThis.window;
  const originalLocalStorage = globalThis.localStorage;

  const install = () => {
    const store = new Map<string, string>();
    const target = new EventTarget();
    const fakeWindow = Object.assign(target, {
      dispatchEvent: target.dispatchEvent.bind(target),
    });
    Object.defineProperty(globalThis, 'window', { value: fakeWindow, configurable: true });
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
      },
      configurable: true,
    });
    return { store, fakeWindow };
  };

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true });
    Object.defineProperty(globalThis, 'localStorage', {
      value: originalLocalStorage,
      configurable: true,
    });
  });

  test('the stored key and the event name use the vendure-ui:<component>:<what> scheme', () => {
    expect(STORAGE_KEY).toBe('vendure-ui:code-block:package-manager');
    expect(STORAGE_EVENT).toBe('vendure-ui:code-block:package-manager-change');
  });

  test('writes the chosen package manager to the stored key', () => {
    const { store } = install();
    setStoredPackageManager('pnpm');
    expect(store.get('vendure-ui:code-block:package-manager')).toBe('pnpm');
  });

  test('reads the package manager from the stored key', () => {
    const { store } = install();
    store.set('vendure-ui:code-block:package-manager', 'bun');
    expect(getStoredPackageManager()).toBe('bun');
  });

  test('falls back to npm for a missing or unknown stored value', () => {
    const { store } = install();
    expect(getStoredPackageManager()).toBe('npm');
    store.set('vendure-ui:code-block:package-manager', 'deno');
    expect(getStoredPackageManager()).toBe('npm');
  });

  test('dispatches the change event on window with the chosen package manager', () => {
    const { fakeWindow } = install();
    const received: unknown[] = [];
    fakeWindow.addEventListener('vendure-ui:code-block:package-manager-change', (event) =>
      received.push((event as CustomEvent).detail),
    );
    setStoredPackageManager('yarn');
    expect(received).toEqual(['yarn']);
  });

  test('keeps the choice and tells every block when localStorage refuses it', () => {
    const { fakeWindow } = install();
    const setItem = localStorage.setItem;
    localStorage.setItem = () => {
      throw new Error('denied');
    };
    let changes = 0;
    const unsubscribe = subscribeToPackageManager(() => changes++);
    setStoredPackageManager('bun');
    expect(changes).toBe(1);
    expect(getStoredPackageManager()).toBe('bun');
    // Another tab.
    fakeWindow.dispatchEvent(new Event('storage'));
    expect(changes).toBe(2);
    unsubscribe();
    localStorage.setItem = setItem;
    setStoredPackageManager('yarn');
    expect(changes).toBe(2);
    expect(getStoredPackageManager()).toBe('yarn');
  });

  /** Counts every read, write and listener of the stored choice. */
  const watchStore = (fakeWindow: EventTarget) => ({
    reads: spyOn(localStorage, 'getItem'),
    writes: spyOn(localStorage, 'setItem'),
    listeners: spyOn(fakeWindow, 'addEventListener'),
    events: spyOn(fakeWindow, 'dispatchEvent'),
  });

  test('a block with a controlled package manager reads and follows no stored choice', () => {
    const { store, fakeWindow } = install();
    store.set(STORAGE_KEY, 'npm');
    const { reads, listeners } = watchStore(fakeWindow);
    const source = packageManagerSource('bun');
    let changes = 0;
    const unsubscribe = source.subscribe(() => changes++);
    expect(source.getSnapshot()).toBe('bun');
    expect(source.getServerSnapshot()).toBe('bun');
    setStoredPackageManager('pnpm');
    unsubscribe();
    expect(changes).toBe(0);
    expect(reads).not.toHaveBeenCalled();
    expect(listeners).not.toHaveBeenCalled();
  });

  test('a block without one reads and follows the stored choice, and its server render starts with npm', () => {
    const { store } = install();
    store.set(STORAGE_KEY, 'bun');
    const source = packageManagerSource(undefined);
    let changes = 0;
    const unsubscribe = source.subscribe(() => changes++);
    expect(source.getSnapshot()).toBe('bun');
    expect(source.getServerSnapshot()).toBe('npm');
    setStoredPackageManager('pnpm');
    unsubscribe();
    expect(changes).toBe(1);
    expect(source.getSnapshot()).toBe('pnpm');
  });

  test('a choice in a controlled block goes to the app and is not stored', () => {
    const { store, fakeWindow } = install();
    store.set(STORAGE_KEY, 'npm');
    const { reads, writes, events } = watchStore(fakeWindow);
    const onChange = mock();
    choosePackageManager('pnpm', { controlled: 'bun', current: 'bun', onChange });
    expect(onChange.mock.calls).toEqual([['pnpm']]);
    expect(reads).not.toHaveBeenCalled();
    expect(writes).not.toHaveBeenCalled();
    expect(events).not.toHaveBeenCalled();
    expect(store.get(STORAGE_KEY)).toBe('npm');
  });

  test('a choice in a block without one is stored, as before, and the app hears it too', () => {
    const { store } = install();
    const onChange = mock();
    choosePackageManager('pnpm', { controlled: undefined, current: 'npm', onChange });
    expect(store.get(STORAGE_KEY)).toBe('pnpm');
    expect(onChange.mock.calls).toEqual([['pnpm']]);
    choosePackageManager('bun', { controlled: undefined, current: 'pnpm', onChange: undefined });
    expect(store.get(STORAGE_KEY)).toBe('bun');
  });

  test('choosing the current package manager tells the app nothing', () => {
    install();
    const onChange = mock();
    choosePackageManager('bun', { controlled: 'bun', current: 'bun', onChange });
    choosePackageManager('npm', { controlled: undefined, current: 'npm', onChange });
    expect(onChange).not.toHaveBeenCalled();
    // A packageManager the block has no version for: the block shows its own
    // code, and choosing that version is a change.
    choosePackageManager('npm', { controlled: 'yarn', current: 'yarn', onChange });
    expect(onChange.mock.calls).toEqual([['npm']]);
  });
});
