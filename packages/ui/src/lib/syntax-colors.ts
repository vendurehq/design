/**
 * Colours CodeBlock swaps in Shiki's github-light theme, each for a darker one
 * of the same hue. They apply to all light code, not only to tinted lines. The
 * originals fall below 4.5:1 on a highlighted, added or removed line, whose
 * tint sits on the white card; the orange also does on the card itself. The
 * replacements hold 4.5:1 on those lines and on every light surface tier. The
 * contrast test in @vendure-io/design-tokens checks them. This file imports
 * nothing, so the token test can load it.
 */
export const githubLightReplacements: Record<string, string> = {
  // Comments
  '#6a737d': '#5f6771',
  // Tags, CSS selectors and regex escapes
  '#22863a': '#1d7532',
  // Keywords and operators
  '#d73a49': '#be323f',
  // Parameters, GraphQL fields and similar
  '#e36209': '#a35200',
};
