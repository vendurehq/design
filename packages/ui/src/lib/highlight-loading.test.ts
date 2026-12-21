import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

type HighlightModule = typeof import('./highlight.ts');

const RUNTIME = ['shiki/dist/core.mjs', 'shiki/dist/engine-javascript.mjs', 'transformers/dist'];
const THEMES = ['themes/dist/github-light.mjs', 'themes/dist/github-dark-default.mjs'];

const LANGUAGES = [
  'bash',
  'css',
  'dotenv',
  'graphql',
  'html',
  'ini',
  'javascript',
  'json',
  'jsonc',
  'jsx',
  'markdown',
  'mdx',
  'python',
  'shellscript',
  'sql',
  'tsx',
  'typescript',
  'yaml',
] as const;

/**
 * Runs `body` in a new process, because modules stay loaded for the rest of a
 * test run. `body` can use `highlight` (the module), `loads` (the Shiki files
 * loaded so far), `failOnce` (add a part of a path to fail its next load) and
 * `gate` (set a promise to hold all loads). It returns a JSON value.
 */
async function inNewProcess<T>(body: string): Promise<T> {
  const script = `
    const loads = [];
    const failOnce = new Set();
    let gate;
    Bun.plugin({
      name: 'shiki-loads',
      setup(build) {
        build.onLoad({ filter: /(shiki|highlight-runtime)[^?]*\\.m?[jt]s$/ }, async ({ path }) => {
          loads.push(path);
          await gate;
          for (const part of failOnce) {
            if (path.includes(part)) {
              failOnce.delete(part);
              throw new Error('load failed');
            }
          }
          return { contents: await Bun.file(path).text(), loader: path.endsWith('ts') ? 'ts' : 'js' };
        });
      },
    });
    const highlight = await import(${JSON.stringify(join(import.meta.dir, 'highlight.ts'))});
    const result = await (async () => { ${body} })();
    console.log(JSON.stringify(result));
  `;
  const child = Bun.spawn([process.execPath, '-e', script], { stdout: 'pipe', stderr: 'pipe' });
  const [output, errors] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  if ((await child.exited) !== 0) throw new Error(errors);
  return JSON.parse(output);
}

function grammarsIn(loads: string[]): string[] {
  return loads
    .flatMap((path) => path.match(/langs\/dist\/(.+)\.mjs$/)?.[1] ?? [])
    .sort((a, b) => a.localeCompare(b));
}

describe('what a highlight loads', () => {
  test('the synchronous exports load no part of Shiki', async () => {
    const loads = await inNewProcess<string[]>(`
      highlight.normalizeLanguage('ts');
      highlight.supportsNotationComments('ts');
      highlight.NOTATION_TRANSFORMER_LANGUAGES.has('typescript');
      return loads;
    `);
    expect(loads).toEqual([]);
  });

  test('the first highlight loads the runtime, both themes and one grammar', async () => {
    const loads = await inNewProcess<string[]>(`
      await highlight.highlightCode('a = 1', 'python');
      return loads;
    `);
    for (const part of [...RUNTIME, ...THEMES]) {
      expect(loads.some((path) => path.includes(part))).toBe(true);
    }
    expect(grammarsIn(loads)).toEqual(['python']);
  });

  test('the runtime, the themes and the grammars start to load together', async () => {
    const loads = await inNewProcess<string[]>(`
      let open;
      gate = new Promise((resolve) => { open = resolve; });
      const highlighted = highlight.highlightCode('# Title', 'markdown');
      await Bun.sleep(100);
      const started = [...loads];
      open();
      await highlighted;
      return started;
    `);
    for (const part of ['highlight-runtime', ...THEMES]) {
      expect(loads.some((path) => path.includes(part))).toBe(true);
    }
    expect(grammarsIn(loads)).toEqual(expect.arrayContaining(['markdown', 'typescript', 'yaml']));
  });

  test('concurrent highlights share one load', async () => {
    const loads = await inNewProcess<string[]>(`
      await Promise.all(['a: 1', 'b: 2'].map((code) => highlight.highlightCode(code, 'yaml')));
      return loads;
    `);
    expect(grammarsIn(loads)).toEqual(['yaml']);
    expect(new Set(loads).size).toBe(loads.length);
  });

  test.each([
    ['the runtime', 'highlight-runtime'],
    ['a theme', 'github-light.mjs'],
    ['a grammar', 'langs/dist/markdown.mjs'],
    ['an embedded grammar', 'langs/dist/yaml.mjs'],
  ])('a highlight works again after %s failed to load', async (_, part) => {
    const result = await inNewProcess<{ first: string; second: string }>(`
      failOnce.add(${JSON.stringify(part)});
      const run = () => highlight.highlightCode('# Title', 'markdown');
      return { first: await run().catch((error) => error.message), second: await run() };
    `);
    expect(result.first).toBe('load failed');
    expect(result.second).toContain('class="shiki');
  });
});

describe('getHighlighter', () => {
  test('resolves to one highlighter with every supported grammar', async () => {
    const { getHighlighter } = await import('./highlight.ts');
    const highlighter = await getHighlighter();
    expect(await getHighlighter()).toBe(highlighter);
    expect(highlighter.getLoadedLanguages()).toEqual(expect.arrayContaining(LANGUAGES));
  });
});

const FENCES = LANGUAGES.map(
  (language) =>
    `\`\`\`${language}\nconst a = "b" # c\nkey: 1\nSELECT 1; { id }\n<b>x</b>\n\`\`\`\n`,
).join('\n');

const SAMPLES: Partial<Record<(typeof LANGUAGES)[number], string>> = {
  graphql: 'query Q($id: ID!) {\n  product(id: $id) { id }\n}',
  html: '<style>.a { color: red }</style>\n<script>const a = 1</script>\n<p style="color: red">x</p>',
  markdown: `---\ntitle: x\n---\n# Title\n\n<script>const a = 1</script>\n\n${FENCES}`,
  mdx: `---\ntitle: x\n---\nimport A from "a"\n\n<A x={1} />\n\n${FENCES}`,
};
const NOTATIONS =
  'const a = "b" // [!code highlight]\nfoo(a) # [!code ++]\nkey: 1 # [!code word:key]';

let instances = 0;

/** A module instance that shares no highlighter with the others. */
function newInstance(): Promise<HighlightModule> {
  return import(`./highlight.ts?instance=${instances++}`);
}

describe('highlighted HTML', () => {
  test.each([...LANGUAGES])('%s matches a highlighter with every grammar', async (language) => {
    const code = SAMPLES[language] ?? NOTATIONS;
    const [onDemand, complete] = await Promise.all([newInstance(), newInstance()]);
    await complete.getHighlighter();
    // Shiki stops a line after 500 ms. The first highlights compile the grammar and
    // can reach that limit on a busy machine, so their results are not compared.
    for (const suffix of ['\n', '\n\n', '\n\n\n']) {
      await onDemand.highlightCode(code + suffix, language);
      await complete.highlightCode(code + suffix, language);
    }
    expect(await onDemand.highlightCode(code, language)).toBe(
      await complete.highlightCode(code, language),
    );
  });
});
