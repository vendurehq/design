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

  // Shiki reads these markers as notations, but they are not comments. The block
  // shows them without a tint, and the copied code must still run.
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
    ['a mixed-case marker', 'sh', 'echo "# [!CODE Focus]"'],
    ['a TSX string', 'tsx', '<p title="// [!code error]" />'],
    ['a word marker', 'ts', 'const s = "// [!code word:s]";'],
    ['an unknown marker', 'sh', 'echo "# [!code later]"'],
  ];
  test.each(literals)('keeps a marker in %s', async (_, language, code) => {
    expect(await copied(language, code)).toBe(code);
    expect(await shown(language, code)).toBe(code);
    const html = await highlightCode(code, normalizeLanguage(language));
    expect(lineClasses(html)).toEqual(code.split('\n').map(() => 'line'));
    expect(html).not.toContain('<span></span>');
  });

  const lineClasses = (html: string) =>
    [...html.matchAll(/<span class="(line[^"]*)"/g)].map(([, name]) => name);

  test('shows the whole quoted argument of `echo "# [!code ++]"` without a tint', async () => {
    const html = await highlightCode('echo "# [!code ++]"', 'bash');
    expect(await shown('sh', 'echo "# [!code ++]"')).toBe('echo "# [!code ++]"');
    expect(html).not.toContain('diff add');
    expect(html).not.toContain('has-diff');
  });

  test('keeps a template literal line that looks like an annotation', async () => {
    const code = 'const t = `\nline\n// [!code highlight]\n`;';
    expect(await shown('ts', code)).toBe(code);
    expect(lineClasses(await highlightCode(code, 'typescript'))).toEqual([
      'line',
      'line',
      'line',
      'line',
    ]);
  });

  // [name, language, code, copied and shown text, line classes]
  const afterLiterals: [string, string, string, string, string[]][] = [
    ['added', 'sh', 'echo done # [!code ++]', 'echo done', ['line diff add']],
    [
      'added after a quoted marker',
      'sh',
      `echo "# [!code ++]" '[!code hl]' # [!code ++]`,
      `echo "# [!code ++]" '[!code hl]'`,
      ['line diff add'],
    ],
    [
      'highlighted after a template literal',
      'ts',
      'f(`a // [!code hl]`); // [!code highlight]',
      'f(`a // [!code hl]`);',
      ['line highlighted'],
    ],
    [
      'an error after a string',
      'ts',
      'f("// [!code ++]"); // [!code error]',
      'f("// [!code ++]");',
      ['line highlighted error'],
    ],
    [
      'focus after an escaped quote',
      'sh',
      String.raw`echo "a \" # [!code ++]" # [!code focus]`,
      String.raw`echo "a \" # [!code ++]"`,
      ['line focused'],
    ],
    [
      'removed in JSX after text',
      'tsx',
      '<p>\n  // [!code hl]\n  <b /> {/* [!code --] */}\n</p>',
      '<p>\n  // [!code hl]\n  <b />\n</p>',
      ['line', 'line', 'line diff remove', 'line'],
    ],
    [
      'added after text that lowercasing makes longer',
      'ts',
      'const city = "\u0130zmir"; // [!code ++]',
      'const city = "\u0130zmir";',
      ['line diff add'],
    ],
    [
      'focused after a quoted marker and text that lowercasing makes longer',
      'sh',
      'echo "\u0130zmir # [!code ++]" # [!code focus]',
      'echo "\u0130zmir # [!code ++]"',
      ['line focused'],
    ],
    [
      'with nothing when a quoted marker follows a block comment',
      'ts',
      'x = /* [!code hl] */"// [!code ++]";\ny = /* [!code hl] */"// [!code ++]"',
      'x = /* [!code hl] */"// [!code ++]";\ny = /* [!code hl] */"// [!code ++]"',
      ['line', 'line'],
    ],
    [
      'a line after a multiline literal',
      'ts',
      'const t = `\n  // [!code ++]\n`;\nrun(t); // [!code ++]',
      'const t = `\n  // [!code ++]\n`;\nrun(t);',
      ['line', 'line', 'line', 'line diff add'],
    ],
  ];
  test.each(afterLiterals)('marks a line %s', async (_, language, code, expected, classes) => {
    expect(await copied(language, code)).toBe(expected);
    expect((await shown(language, code)).replace(/[ \t]+$/gm, '')).toBe(expected);
    expect(lineClasses(await highlightCode(code, normalizeLanguage(language)))).toEqual(classes);
  });

  test('highlights a word inside a string next to a quoted marker', async () => {
    const code = '# [!code word:done]\necho "done # [!code ++]"';
    const html = await highlightCode(code, 'bash');
    expect(await shown('sh', code)).toBe('echo "done # [!code ++]"');
    expect(html).toMatch(/class="highlighted-word">done</);
    expect(await copied('sh', code)).toBe('echo "done # [!code ++]"');
  });

  test('keeps a U+FFFF character, and still protects the next quoted marker', async () => {
    const code = 'echo "[\uFFFF] # [!code hl]"\necho "# [!code ++]"\necho done # [!code focus]';
    const expected = 'echo "[\uFFFF] # [!code hl]"\necho "# [!code ++]"\necho done';
    expect(await shown('sh', code)).toBe(expected);
    expect(lineClasses(await highlightCode(code, 'bash'))).toEqual([
      'line',
      'line',
      'line focused',
    ]);
    expect(await copied('sh', code)).toBe(expected);
  });

  // [word, code, shown text, the text of each highlighted word]
  const literalWords: [string, string, string, string[]][] = [
    [
      '[',
      '# [!code word:[]\necho "# [!code ++]"\necho [x]',
      'echo "# [!code ++]"\necho [x]',
      ['[', '['],
    ],
    [
      '!code',
      '# [!code word:!code]\necho "# [!code ++]"\necho !code',
      'echo "# [!code ++]"\necho !code',
      ['!code', '!code'],
    ],
  ];
  test.each(
    literalWords,
  )('highlights the word %s inside a quoted marker and outside it', async (_, code, expected, words) => {
    const html = await highlightCode(code, 'bash');
    expect(await shown('sh', code)).toBe(expected);
    expect(
      [...html.matchAll(/class="highlighted-word">([^<]*)</g)].map(([, word]) => word),
    ).toEqual(words);
    expect(lineClasses(html)).toEqual(['line', 'line']);
    expect(html).not.toContain('\uFFFF');
    expect(html).not.toContain('<span></span>');
    expect(await copied('sh', code)).toBe(expected);
  });

  test('keeps indentation, blank lines and each line ending', async () => {
    expect(
      await copied(
        'ts',
        '\ta(); // [!code ++]\r\n\r\n\t\t// [!code hl] note\r\n// [!code focus]\r\n\tb();  \n\n',
      ),
    ).toBe('\ta();\r\n\r\n\t\t// note\r\n\tb();  \n\n');
  });

  test('the comment check runs without a time limit, only for notations, up to the last one', async () => {
    const grammar = (await getHighlighter()).getLanguage('typescript');
    const lines = spyOn(grammar, 'tokenizeLine');
    try {
      await highlightCode('plain(); // note', 'typescript');
      expect(lines).not.toHaveBeenCalled();
      const code = 'slow(); // [!code hl]\nafter();\nend();';
      await highlightCode(code, 'typescript');
      expect(await copied('ts', code)).toBe('slow();\nafter();\nend();');
      expect(lines).toHaveBeenCalledTimes(1);
      expect(lines.mock.calls[0]?.[2]).toBe(0);
    } finally {
      lines.mockRestore();
    }
  });

  test('renders as before and copies the code as given when the comment check fails', async () => {
    const grammar = (await getHighlighter()).getLanguage('typescript');
    const lines = spyOn(grammar, 'tokenizeLine').mockImplementation(() => {
      throw new Error('Scopes unavailable');
    });
    try {
      const code = 'scopeless(); // [!code ++]';
      expect(await highlightCode(code, 'typescript')).toContain('diff add');
      expect(await copied('ts', code)).toBe(code);
    } finally {
      lines.mockRestore();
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
