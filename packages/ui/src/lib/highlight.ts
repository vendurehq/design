import {
  transformerNotationDiff,
  transformerNotationErrorLevel,
  transformerNotationFocus,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from '@shikijs/transformers';
import { createHighlighterCore, type ShikiTransformer } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import type { ClipboardSource } from './clipboard.ts';
import { githubLightReplacements } from './syntax-colors.ts';

/**
 * The design system's Shiki setup: a lazy shared highlighter with the DS themes
 * (github-light / github-dark-default), a fixed grammar set, and the `[!code ...]`
 * notation transformers. Exported so consumers rendering highlighted HTML outside
 * of `CodeBlock` (e.g. custom docs pipelines) reuse the exact same setup instead
 * of duplicating it — and get the lazy per-language chunks instead of the full
 * Shiki bundle.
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

let highlighterPromise: ReturnType<typeof createHighlighterCore> | null = null;

function getHighlighter(): ReturnType<typeof createHighlighterCore> {
  highlighterPromise ??= Promise.all([
    Promise.all(themeLoaders.map((loadTheme) => loadTheme())),
    Promise.all(Object.values(languageLoaders).map((loadLanguage) => loadLanguage())),
  ]).then(([themes, languages]) =>
    createHighlighterCore({
      themes,
      langs: languages.flat(),
      engine: createJavaScriptRegexEngine(),
    }),
  );

  return highlighterPromise;
}

/** Text that may hold a `[!code ...]` notation. Shiki matches its name in any case. */
const NOTATION = /\[!code/i;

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

type Highlighter = Awaited<ReturnType<typeof getHighlighter>>;

/**
 * Tells whether the text at a place in the source is a comment. Shiki also reads
 * a string that ends a line (`echo "# [!code ++]"`) or a line of a template
 * literal as a notation, and hides it. That text is code, so the copy keeps it.
 * `ini` also stands in for languages without a grammar, so there only a string
 * is known not to be a comment.
 */
function commentFinder(highlighter: Highlighter, code: string, language: SupportedLanguage) {
  const lines = highlighter.codeToTokensBase(code, {
    lang: language,
    theme: 'github-light',
    includeExplanation: 'scopeName',
    // Shiki throws here when a line reaches its time limit, which the first run can.
    tokenizeTimeLimit: 0,
  });
  return (line: number, column: number) => {
    let end = 0;
    const part = lines[line]
      ?.flatMap((token) => token.explanation ?? [])
      .find(({ content }) => {
        end += content.length;
        return end > column;
      });
    const isIn = (kind: string) =>
      part?.scopes.some(({ scopeName }) => scopeName.split('.')[0] === kind) ?? false;
    return language === 'ini' ? !isIn('string') : isIn('comment');
  };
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
}

/**
 * The source without the comments that the highlighter hid. Lines without a
 * notation, and all line endings, stay as they are.
 */
function withoutHiddenNotations(
  source: string,
  shownLines: HighlightedCode['shownLines'],
  isComment: ReturnType<typeof commentFinder>,
): string {
  // Line texts at the even indexes, the line endings between them at the odd ones.
  const parts = source.split(/(\r?\n)/);
  let text: string | undefined;
  shownLines.forEach((shown, index) => {
    let line = parts[index * 2] ?? '';
    // Shiki reads notations at the end of a line only, so the last one decides.
    const notation = line.toLowerCase().lastIndexOf('[!code');
    if (notation !== -1 && isComment(index, notation)) {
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

  const highlighted = getHighlighter().then(async (highlighter) => {
    let shownLines: HighlightedCode['shownLines'] = [];
    const html = await highlighter.codeToHtml(code, {
      lang: language,
      themes: {
        light: 'github-light',
        dark: 'github-dark-default',
      },
      // github-light's orange is too faint on a card; see syntax-colors.ts.
      colorReplacements: { 'github-light': githubLightReplacements },
      transformers: [
        transformerNotationDiff({ matchAlgorithm: 'v3' }),
        transformerNotationHighlight({ matchAlgorithm: 'v3' }),
        transformerNotationWordHighlight({ matchAlgorithm: 'v3' }),
        transformerNotationFocus({ matchAlgorithm: 'v3' }),
        transformerNotationErrorLevel({ matchAlgorithm: 'v3' }),
        // Last: it reads what the others removed.
        transformerShownLines((lines) => {
          shownLines = lines;
        }),
      ],
    });
    return { html, shownLines };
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
      const [highlighter, { shownLines }] = await Promise.all([
        getHighlighter(),
        highlight(code, language),
      ]);
      return withoutHiddenNotations(code, shownLines, commentFinder(highlighter, code, language));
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
