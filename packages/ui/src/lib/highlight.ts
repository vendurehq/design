import type { HighlighterCore, ShikiTransformer } from 'shiki/core';
import type { ClipboardSource } from './clipboard.ts';
import { githubLightReplacements } from './syntax-colors.ts';

/**
 * The design system's Shiki setup: a lazy shared highlighter with the DS themes
 * (github-light / github-dark-default), a fixed grammar set, and the `[!code ...]`
 * notation transformers. Exported so consumers rendering highlighted HTML outside
 * of `CodeBlock` (e.g. custom docs pipelines) reuse the exact same setup instead
 * of duplicating it — and get the lazy per-language chunks instead of the full
 * Shiki bundle. Importing this module loads no part of Shiki: the first
 * highlight loads the runtime, the themes and the grammar it needs.
 */

const languageLoaders = {
  bash: () => import('@shikijs/langs/bash').then((module) => module.default),
  css: () => import('@shikijs/langs/css').then((module) => module.default),
  dotenv: () => import('@shikijs/langs/dotenv').then((module) => module.default),
  graphql: () => import('@shikijs/langs/graphql').then((module) => module.default),
  html: () => import('@shikijs/langs/html').then((module) => module.default),
  ini: () => import('@shikijs/langs/ini').then((module) => module.default),
  javascript: () => import('@shikijs/langs/javascript').then((module) => module.default),
  json: () => import('@shikijs/langs/json').then((module) => module.default),
  jsonc: () => import('@shikijs/langs/jsonc').then((module) => module.default),
  jsx: () => import('@shikijs/langs/jsx').then((module) => module.default),
  markdown: () => import('@shikijs/langs/markdown').then((module) => module.default),
  mdx: () => import('@shikijs/langs/mdx').then((module) => module.default),
  python: () => import('@shikijs/langs/python').then((module) => module.default),
  shellscript: () => import('@shikijs/langs/shellscript').then((module) => module.default),
  sql: () => import('@shikijs/langs/sql').then((module) => module.default),
  tsx: () => import('@shikijs/langs/tsx').then((module) => module.default),
  typescript: () => import('@shikijs/langs/typescript').then((module) => module.default),
  yaml: () => import('@shikijs/langs/yaml').then((module) => module.default),
} as const;

type SupportedLanguage = keyof typeof languageLoaders;

const themeLoaders = [
  () => import('@shikijs/themes/github-light').then((module) => module.default),
  () => import('@shikijs/themes/github-dark-default').then((module) => module.default),
] as const;

/**
 * The bundled grammars that a grammar uses for fenced code and front matter but
 * does not import itself (`embeddedLangsLazy` in `@shikijs/langs`). Without them
 * that code renders in one color. Grammars such as `html` import the ones they
 * embed, so they are not listed here.
 */
const lazyEmbeds: Partial<Record<SupportedLanguage, readonly SupportedLanguage[]>> = {
  markdown: [
    'css',
    'html',
    'ini',
    'javascript',
    'json',
    'jsonc',
    'python',
    'shellscript',
    'sql',
    'tsx',
    'typescript',
    'yaml',
  ],
  mdx: [
    'css',
    'graphql',
    'html',
    'ini',
    'javascript',
    'json',
    'markdown',
    'python',
    'shellscript',
    'sql',
    'tsx',
    'typescript',
    'yaml',
  ],
};

interface Shiki {
  highlighter: HighlighterCore;
  runtime: typeof import('./highlight-runtime.ts');
}

let shikiPromise: Promise<Shiki> | null = null;

/** The runtime and the shared highlighter with both themes. A failed load is forgotten. */
function loadShiki(): Promise<Shiki> {
  shikiPromise ??= Promise.all([
    import('./highlight-runtime.ts'),
    Promise.all(themeLoaders.map((loadTheme) => loadTheme())),
  ])
    .then(async ([runtime, themes]) => ({
      runtime,
      highlighter: await runtime.createHighlighterCore({
        themes,
        langs: [],
        engine: runtime.createJavaScriptRegexEngine(),
      }),
    }))
    .catch((error) => {
      shikiPromise = null;
      throw error;
    });

  return shikiPromise;
}

const languagePromises = new Map<SupportedLanguage, Promise<Shiki>>();

/**
 * Shiki with the grammar of `language` and the grammars it embeds. All parts
 * load in parallel, and concurrent calls share one load. A failed load is
 * forgotten, so the next call tries again.
 */
function loadLanguage(language: SupportedLanguage): Promise<Shiki> {
  const loading = languagePromises.get(language);
  if (loading) return loading;

  const loaded = Promise.all([
    loadShiki(),
    languageLoaders[language](),
    ...(lazyEmbeds[language] ?? []).map(loadLanguage),
  ])
    .then(async ([shiki, grammar]) => {
      await shiki.highlighter.loadLanguage(grammar);
      return shiki;
    })
    .catch((error) => {
      languagePromises.delete(language);
      throw error;
    });
  languagePromises.set(language, loaded);
  return loaded;
}

/** The shared highlighter with every supported grammar. `highlightCode` loads only what it needs. */
async function getHighlighter(): Promise<HighlighterCore> {
  const languages = Object.keys(languageLoaders) as SupportedLanguage[];
  await Promise.all(languages.map(loadLanguage));
  return (await loadShiki()).highlighter;
}

/** Text that may hold a `[!code ...]` notation. Shiki matches its name in any case. */
const NOTATION = /\[!code/i;
const NOTATIONS = /\[!code/gi;

type LineNode = Parameters<NonNullable<ShikiTransformer['line']>>[0];

function textOf(node: LineNode['children'][number]): string {
  if (node.type === 'text') return node.value;
  return node.type === 'element' ? node.children.map(textOf).join('') : '';
}

/**
 * The source line without the notations that are missing from its highlighted
 * text. Shiki rewrites a tab before a comment to a space, so the part the two
 * have in common comes from the source.
 */
function withoutNotations(source: string, shown: string): string {
  if (shown === source) return source;
  let end = 0;
  while (
    end < shown.length &&
    (source[end] === shown[end] || `${source[end]}${shown[end]}`.trim() === '')
  ) {
    end++;
  }
  return (source.slice(0, end) + shown.slice(end)).trimEnd();
}

/**
 * Tells, for each source line, whether its last `[!code` is in a comment:
 * `true` when it is, `false` when it is code, `undefined` without one. Shiki
 * reads notations at the end of a line only, so the last one decides. Shiki
 * also reads a string that ends a line (`echo "# [!code ++]"`) or a line of a
 * template literal as a notation. That text is code, so the block shows it and
 * the copy keeps it. `ini` also stands in for languages without a grammar, so
 * there only a string is known not to be a comment.
 */
function notationFinder(highlighter: HighlighterCore, code: string, language: SupportedLanguage) {
  const grammar = highlighter.getLanguage(language);
  const lines = code.split(/\r?\n/);
  let last = lines.length - 1;
  while (last >= 0 && !NOTATION.test(lines[last] ?? '')) last--;
  // Only the answers are kept, so the cached result holds no tokens. The lines
  // after the last notation need no scopes.
  const endsInComment = new Map<number, boolean>();
  let state: Parameters<typeof grammar.tokenizeLine>[1] = null;
  for (let line = 0; line <= last; line++) {
    const text = lines[line] ?? '';
    // Shiki skips empty lines and keeps the state, so this does too.
    if (text === '') continue;
    // No time limit: a line that reaches it loses its scopes.
    const { tokens, ruleStack } = grammar.tokenizeLine(text, state, 0);
    state = ruleStack;
    // Matched in the source itself: lowercasing can change the length.
    let column = -1;
    for (const match of text.matchAll(NOTATIONS)) column = match.index;
    if (column === -1) continue;
    const token = tokens.find(
      ({ startIndex, endIndex }) => startIndex <= column && column < endIndex,
    );
    const isIn = (kind: string) =>
      token?.scopes.some((scope) => scope.split('.')[0] === kind) ?? false;
    endsInComment.set(line, language === 'ini' ? !isIn('string') : isIn('comment'));
  }
  return (line: number) => endsInComment.get(line);
}

type EndsInComment = ReturnType<typeof notationFinder>;

/**
 * Keeps the notation transformers away from a line whose last `[!code` is
 * code. They read a notation from the last token of a line only (the last two
 * in JSX). The first transformer adds two empty tokens to such a line, and the
 * second removes them after the others ran. The text never changes, so word
 * highlights see the code as written.
 */
function transformersKeepingLiterals(
  endsInComment: EndsInComment,
): [ShikiTransformer, ShikiTransformer] {
  const padded = new Map<LineNode, Set<unknown>>();
  const empty = (): LineNode => ({
    type: 'element',
    tagName: 'span',
    properties: {},
    children: [{ type: 'text', value: '' }],
  });
  return [
    {
      name: 'vendure:pad-literal-notations',
      code(code) {
        code.children
          .filter((node): node is LineNode => node.type === 'element')
          .forEach((line, index) => {
            if (endsInComment(index) !== false) return;
            const padding = [empty(), empty()];
            line.children.push(...padding);
            padded.set(line, new Set(padding));
          });
      },
    },
    {
      name: 'vendure:unpad-literal-notations',
      code() {
        padded.forEach((padding, line) => {
          line.children = line.children.filter((node) => !padding.has(node));
        });
      },
    },
  ];
}

/**
 * Passes on the text of each source line after the transformers before it, or
 * `undefined` for a line they removed.
 */
function transformerShownLines(onLines: (lines: (string | undefined)[]) => void): ShikiTransformer {
  const nodes: LineNode[] = [];
  return {
    name: 'vendure:shown-lines',
    line(node) {
      nodes.push(node);
    },
    code(code) {
      const shown = new Set<unknown>(code.children);
      onLines(
        nodes.map((node) => (shown.has(node) ? node.children.map(textOf).join('') : undefined)),
      );
    },
  };
}

interface HighlightedCode {
  html: string;
  shownLines: (string | undefined)[];
  /** Set when the code may hold notations. */
  endsInComment?: EndsInComment;
}

/**
 * The source without the comments that the highlighter hid. Lines without a
 * notation, and all line endings, stay as they are.
 */
function withoutHiddenNotations(
  source: string,
  shownLines: HighlightedCode['shownLines'],
  endsInComment: EndsInComment,
): string {
  // Line texts at the even indexes, the line endings between them at the odd ones.
  const parts = source.split(/(\r?\n)/);
  let text: string | undefined;
  shownLines.forEach((shown, index) => {
    let line = parts[index * 2] ?? '';
    if (endsInComment(index)) {
      if (shown === undefined) return;
      line = withoutNotations(line, shown);
    }
    text = text === undefined ? line : text + parts[index * 2 - 1] + line;
  });
  return text ?? '';
}

const highlightedCodeCache = new Map<string, Promise<HighlightedCode>>();

function highlight(code: string, language: SupportedLanguage): Promise<HighlightedCode> {
  const cacheKey = `${language}:${code}`;
  const cached = highlightedCodeCache.get(cacheKey);
  if (cached) return cached;

  const highlighted = loadLanguage(language)
    .then(async ({ highlighter, runtime }) => {
      let shownLines: HighlightedCode['shownLines'] = [];
      // Code without a notation skips the scope pass and renders as before. If the
      // pass fails, the block renders as before and Copy gives the code as written.
      let endsInComment: EndsInComment | undefined;
      try {
        if (NOTATION.test(code)) endsInComment = notationFinder(highlighter, code, language);
      } catch {}
      const [pad, unpad] = endsInComment ? transformersKeepingLiterals(endsInComment) : [];
      const html = await highlighter.codeToHtml(code, {
        lang: language,
        themes: {
          light: 'github-light',
          dark: 'github-dark-default',
        },
        // github-light's orange is too faint on a card; see syntax-colors.ts.
        colorReplacements: { 'github-light': githubLightReplacements },
        transformers: [
          ...(pad ? [pad] : []),
          runtime.transformerNotationDiff({ matchAlgorithm: 'v3' }),
          runtime.transformerNotationHighlight({ matchAlgorithm: 'v3' }),
          runtime.transformerNotationWordHighlight({ matchAlgorithm: 'v3' }),
          runtime.transformerNotationFocus({ matchAlgorithm: 'v3' }),
          runtime.transformerNotationErrorLevel({ matchAlgorithm: 'v3' }),
          ...(unpad ? [unpad] : []),
          // Last: it reads what the others removed.
          transformerShownLines((lines) => {
            shownLines = lines;
          }),
        ],
      });
      return { html, shownLines, endsInComment };
    })
    .catch((error) => {
      highlightedCodeCache.delete(cacheKey);
      throw error;
    });
  highlightedCodeCache.set(cacheKey, highlighted);
  return highlighted;
}

/**
 * Highlight code using Shiki with all transformers.
 * Uses Shiki's native notation for highlighting:
 * - // [!code highlight] - highlight a line (use language-appropriate comment)
 * - // [!code ++] / // [!code --] - diff highlighting
 * - // [!code focus] - focus mode (blur other lines)
 * - // [!code word:myVar] - highlight specific word
 * - // [!code error] / // [!code warning] - error levels
 */
async function highlightCode(code: string, language: SupportedLanguage): Promise<string> {
  return (await highlight(code, language)).html;
}

/**
 * What to copy for `code`: a string, or a loader when the code may hold
 * notations. Only the highlighter knows which ones it removes. When it fails,
 * the block shows the code as given, and so does the copy.
 */
function copyTextOf(code: string, language: SupportedLanguage): ClipboardSource {
  if (!NOTATION.test(code)) return code;
  return async () => {
    try {
      const { shownLines, endsInComment } = await highlight(code, language);
      return endsInComment ? withoutHiddenNotations(code, shownLines, endsInComment) : code;
    } catch {
      return code;
    }
  };
}

/**
 * Language aliases that map to Shiki's bundled language names
 */
const LANGUAGE_ALIASES: Record<string, SupportedLanguage> = {
  env: 'dotenv',
  js: 'javascript',
  ts: 'typescript',
  sh: 'bash',
  shell: 'bash',
  yml: 'yaml',
  py: 'python',
  md: 'markdown',
  plaintext: 'ini',
  text: 'ini',
  chroma: 'ini',
};

/**
 * Normalize language identifier for Shiki/BundledLanguage.
 * Falls back to 'ini' for unsupported languages (minimal highlighting).
 */
function normalizeLanguage(lang?: string): SupportedLanguage {
  const normalized = lang?.toLowerCase() || 'ini';

  // Check for aliases first
  const alias = LANGUAGE_ALIASES[normalized];
  if (alias) {
    return alias;
  }

  // Check if the language is one of the explicitly bundled grammars.
  if (normalized in languageLoaders) {
    return normalized as SupportedLanguage;
  }

  // Fallback to 'ini' for unsupported languages (has minimal highlighting)
  return 'ini';
}

/**
 * Bundled grammars whose `//` / `#` comment syntax lets the `[!code ...]`
 * notation transformers match. Only languages with a loader above can qualify:
 * anything else falls back to the `ini` grammar, which renders the notation
 * comment as literal text instead of consuming it.
 */
const NOTATION_TRANSFORMER_LANGUAGES = new Set<SupportedLanguage>([
  'javascript',
  'typescript',
  'jsx',
  'tsx',
  'python',
  'bash',
  'shellscript',
  'yaml',
]);

/**
 * Whether `[!code ...]` notations in `lang` survive highlighting. Alias-aware:
 * the check runs on the normalized language, so `ts`, `py`, `sh`, … qualify
 * through their canonical grammar. Callers should strip notations when this
 * returns false, or they render as literal text.
 */
function supportsNotationComments(lang?: string): boolean {
  return NOTATION_TRANSFORMER_LANGUAGES.has(normalizeLanguage(lang));
}

export {
  NOTATION_TRANSFORMER_LANGUAGES,
  copyTextOf,
  getHighlighter,
  highlightCode,
  normalizeLanguage,
  supportsNotationComments,
};
export type { SupportedLanguage };
