import type { HighlighterCore } from 'shiki/core';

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

const highlightedCodeCache = new Map<string, Promise<string>>();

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
  const cacheKey = `${language}:${code}`;
  const cached = highlightedCodeCache.get(cacheKey);
  if (cached) return cached;

  const highlighted = loadLanguage(language)
    .then(({ highlighter, runtime }) =>
      highlighter.codeToHtml(code, {
        lang: language,
        themes: {
          light: 'github-light',
          dark: 'github-dark-default',
        },
        // github-light's orange (#e36209, used for GraphQL fields, CSS properties
        // and similar) is 3.5:1 on a white card. #a35200 is 5.6:1 and keeps the hue.
        colorReplacements: { 'github-light': { '#e36209': '#a35200' } },
        transformers: [
          runtime.transformerNotationDiff({ matchAlgorithm: 'v3' }),
          runtime.transformerNotationHighlight({ matchAlgorithm: 'v3' }),
          runtime.transformerNotationWordHighlight({ matchAlgorithm: 'v3' }),
          runtime.transformerNotationFocus({ matchAlgorithm: 'v3' }),
          runtime.transformerNotationErrorLevel({ matchAlgorithm: 'v3' }),
        ],
      }),
    )
    .catch((error) => {
      highlightedCodeCache.delete(cacheKey);
      throw error;
    });
  highlightedCodeCache.set(cacheKey, highlighted);
  return highlighted;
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
  getHighlighter,
  highlightCode,
  normalizeLanguage,
  supportsNotationComments,
};
export type { SupportedLanguage };
