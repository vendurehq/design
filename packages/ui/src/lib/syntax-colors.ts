/**
 * Colours CodeBlock swaps in Shiki's github-light theme, each for a darker one
 * of the same hue. The replacements hold 4.5:1 on every light surface tier, and
 * on highlighted and diff lines, whose tint sits on the card. The contrast test
 * in @vendure-io/design-tokens checks them. This file imports nothing, so the
 * token test can load it.
 *
 * - `#d73a49`, the red of keywords, is 4.57:1 on a white card but 3.99:1 on a
 *   highlighted line.
 * - `#e36209`, the orange of GraphQL fields, CSS properties and similar, is
 *   3.5:1 on a white card.
 */
export const githubLightReplacements: Record<string, string> = {
  '#d73a49': '#be323f',
  '#e36209': '#a35200',
};
