/**
 * The Shiki runtime of `highlight.ts`, which loads this module with `import()`
 * on the first highlight. Internal: the package exports close this path. Keep
 * it to named re-exports of what `highlight.ts` uses, so bundlers emit one
 * chunk and drop the other transformers.
 */
export {
  transformerNotationDiff,
  transformerNotationErrorLevel,
  transformerNotationFocus,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from '@shikijs/transformers';
export { createHighlighterCore } from 'shiki/core';
export { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
