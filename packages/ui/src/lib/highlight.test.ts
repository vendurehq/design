import { describe, expect, spyOn, test } from 'bun:test';

import {
  copyTextOf,
  getHighlighter,
  highlightCode,
  NOTATION_TRANSFORMER_LANGUAGES,
  normalizeLanguage,
  supportsNotationComments,
} from './highlight.ts';

describe('NOTATION_TRANSFORMER_LANGUAGES', () => {
  test('every language in the set has its own grammar loader', () => {
    for (const language of NOTATION_TRANSFORMER_LANGUAGES) {
      // normalizeLanguage falls back to 'ini' when no grammar is bundled, so a
      // drifted entry would not round-trip to itself.
      expect(normalizeLanguage(language)).toBe(language);
    }
  });

  test("the 'ini' fallback grammar never claims notation support", () => {
    expect(NOTATION_TRANSFORMER_LANGUAGES.has('ini')).toBe(false);
  });
});

describe('supportsNotationComments', () => {
  test('aliases qualify through their canonical grammar', () => {
    for (const alias of ['js', 'ts', 'py', 'sh', 'shell', 'yml']) {
      expect(supportsNotationComments(alias)).toBe(true);
    }
  });

  test('languages without a bundled grammar do not qualify', () => {
    // These previously claimed transformer support but fall back to the 'ini'
    // grammar, which would render `// [!code ...]` comments as literal text.
    const unsupported = [
      'java',
      'c',
      'cpp',
      'csharp',
      'go',
      'rust',
      'swift',
      'kotlin',
      'scala',
      'php',
      'ruby',
      'zsh',
    ];
    for (const language of unsupported) {
      expect(supportsNotationComments(language)).toBe(false);
    }
  });

  test('grammars without notation-comment syntax do not qualify', () => {
    for (const language of ['json', 'html', 'css', 'text', undefined]) {
      expect(supportsNotationComments(language)).toBe(false);
    }
  });
});

describe('highlightCode', () => {
  test('light theme tokens meet 4.5:1 on a white card', async () => {
    // github-light colors GraphQL fields e36209 (3.5:1 on white).
    const html = await highlightCode('query Q {\n  activeOrder {\n    id\n  }\n}', 'graphql');
    expect(html).not.toMatch(/color:#e36209/i);
    expect(html).toMatch(/color:#a35200/i);
  });
});

describe('copyTextOf', () => {
  async function copied(language: string, code: string) {
    const source = copyTextOf(code, normalizeLanguage(language));
    return typeof source === 'string' ? source : source();
  }
  const shown = async (language: string, code: string) =>
    (await highlightCode(code, normalizeLanguage(language)))
      .replace(/<[^>]*>/g, '')
      .replace(/&#x3C;/g, '<')
      .replace(/&#x26;/g, '&');

  test('code without a notation is returned as is, with nothing to load', () => {
    const code = '  a();  \r\n\r\n\tb(); // keep\n';
    expect(copyTextOf(code, 'typescript')).toBe(code);
  });

  // [name, language, code, copied text]. Every result also matches the block.
  const consumed: [string, string, string, string][] = [
    ['highlight', 'ts', 'a(); // [!code highlight]\nb();', 'a();\nb();'],
    ['hl with a range', 'ts', 'a(); // [!code hl:2]\nb();', 'a();\nb();'],
    ['any case', 'ts', 'a(); // [!CODE Highlight]', 'a();'],
    ['added and removed', 'js', 'a(); // [!code --]\nb(); // [!code ++]', 'a();\nb();'],
    ['focus', 'ts', 'a(); // [!code focus]', 'a();'],
    [
      'error, warning and info',
      'ts',
      'a(); // [!code error]\nb(); // [!code warning]\nc(); // [!code info]',
      'a();\nb();\nc();',
    ],
    ['two on one line', 'ts', 'a(); // [!code ++] [!code focus]', 'a();'],
    ['word on its own line', 'ts', '// [!code word:a]\n\na();', '\na();'],
    ['word with a range and an escape', 'ts', '// [!code word:a\\:b:1]\n"a:b"', '"a:b"'],
    [
      'only the first word',
      'ts',
      'a(); // [!code word:a] [!code word:b]',
      'a(); // [!code word:b]',
    ],
    ['the rest of a comment', 'ts', 'a(); // [!code highlight] why', 'a(); // why'],
    ['a block comment', 'ts', 'a(); /* [!code highlight] */', 'a();'],
    ['a JSX comment', 'tsx', '<b>\n  <p>a</p> {/* [!code ++] */}\n</b>', '<b>\n  <p>a</p>\n</b>'],
    [
      'a JSX comment line',
      'jsx',
      '<p>\n  {/* [!code hl] */}\n  a &lt; b\n</p>',
      '<p>\n  a &lt; b\n</p>',
    ],
    ['shell', 'sh', 'npm i # [!code ++]\nls', 'npm i\nls'],
    ['shellscript', 'shellscript', 'npm i # [!code ++]', 'npm i'],
    ['python', 'py', 'x = 1 # [!code --]', 'x = 1'],
    ['yaml', 'yml', 'a:\n  b: 1 # [!code hl]', 'a:\n  b: 1'],
    ['css', 'css', 'a { } /* [!code hl] */', 'a { }'],
    ['html', 'html', '<a></a> <!-- [!code hl] -->', '<a></a>'],
    ['sql', 'sql', 'select 1 -- [!code hl]', 'select 1'],
    ['graphql', 'graphql', '{ id } # [!code hl]', '{ id }'],
    ['plain text', 'text', 'a=1 ; [!code hl]', 'a=1'],
    ['the last line', 'ts', 'a();\n// [!code hl]', 'a();'],
    ['only notations', 'ts', '// [!code hl]', ''],
    [
      'escaped characters',
      'ts',
      'if (a < b && c) "&lt;"; // [!code hl]',
      'if (a < b && c) "&lt;";',
    ],
  ];
  test.each(consumed)('leaves out %s', async (_, language, code, expected) => {
    expect(await copied(language, code)).toBe(expected);
    const lines = (text: string) => text.trimEnd().replace(/[ \t]+$/gm, '');
    expect(lines(await shown(language, code))).toBe(lines(expected));
  });

  const kept: [string, string, string][] = [
    ['an unknown notation', 'ts', 'a(); // [!code later]\n// [!code ]\n// [!code highlight'],
    ['trailing spaces after an unknown notation', 'ts', 'a(); // [!code later]  '],
    ['a string in the middle of a line', 'ts', "f('// [!code highlight]');"],
    ['a comment that another comment follows', 'ts', 'a(); // [!code ++] // note'],
  ];
  test.each(kept)('keeps %s', async (_, language, code) => {
    expect(await copied(language, code)).toBe(code);
    expect(await shown(language, code)).toBe(code);
  });

  // Shiki hides these markers on screen, but they are not comments. The copied
  // code must still run.
  const literals: [string, string, string][] = [
    ['a double-quoted string', 'sh', 'echo "# [!code ++]"'],
    ['a single-quoted string', 'sh', "echo '[!code highlight]'"],
    ['a JSON string', 'json', '[\n  "# [!code hl]"\n]'],
    ['a YAML string', 'yaml', 'a: "[!code focus] b"'],
    ['a plain YAML value', 'yaml', 'a:\n  - // [!code hl]'],
    ['a quoted plain-text value', 'text', 'a="[!code hl]"\n"# [!code hl]"'],
    ['an unquoted shell word', 'sh', 'echo // [!code hl]'],
    ['escaped quotes', 'ts', String.raw`'it\'s // [!code hl]'`],
    ['escaped double quotes', 'sh', String.raw`echo "a \"b\" // [!code hl]"`],
    ['interpolation', 'sh', 'echo "$HOME // [!code hl]"'],
    ['a template literal line', 'ts', 'const t = `\n// [!code highlight]\n  # [!code ++]\n`;'],
    ['template interpolation', 'ts', 'const t = `\n$' + '{a} // [!code hl]\n// [!code hl]\n`;'],
    ['JSX text', 'tsx', '<p>\n  // [!code hl]\n</p>'],
    ['a Python docstring', 'py', '"""\n# [!code hl]\n"""'],
    ['a heredoc', 'sh', 'cat <<EOF\n# [!code hl]\nEOF'],
  ];
  test.each(literals)('keeps a marker in %s', async (_, language, code) => {
    expect(await copied(language, code)).toBe(code);
  });

  test('leaves out an annotation after a quoted marker', async () => {
    expect(await copied('sh', `echo "# [!code ++]" '[!code hl]' # [!code hl]`)).toBe(
      `echo "# [!code ++]" '[!code hl]'`,
    );
    expect(await copied('ts', 'f(`a // [!code hl]`); // [!code ++]')).toBe('f(`a // [!code hl]`);');
  });

  test('keeps indentation, blank lines and each line ending', async () => {
    expect(
      await copied(
        'ts',
        '\ta(); // [!code ++]\r\n\r\n\t\t// [!code hl] note\r\n// [!code focus]\r\n\tb();  \n\n',
      ),
    ).toBe('\ta();\r\n\r\n\t\t// note\r\n\tb();  \n\n');
  });

  test('the comment check runs without a time limit, and only on copy', async () => {
    const highlighter = await getHighlighter();
    const tokens = spyOn(highlighter, 'codeToTokensBase');
    try {
      const code = 'slow(); // [!code hl]';
      await highlightCode(code, 'typescript');
      expect(tokens).not.toHaveBeenCalled();
      expect(await copied('ts', code)).toBe('slow();');
      expect(tokens.mock.calls[0]?.[1]).toMatchObject({ tokenizeTimeLimit: 0 });
    } finally {
      tokens.mockRestore();
    }
  });

  test('copies the code as given when the highlighter fails', async () => {
    const highlighter = await getHighlighter();
    const highlight = spyOn(highlighter, 'codeToHtml').mockImplementation(() => {
      throw new Error('Highlight unavailable');
    });
    try {
      expect(await copied('ts', 'fails(); // [!code hl]')).toBe('fails(); // [!code hl]');
    } finally {
      highlight.mockRestore();
    }
  });
});
