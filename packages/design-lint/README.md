# @vendure-io/design-lint

Mechanical lint rules for consumers of the Vendure design system. The package ships equivalent ESLint and Biome rules that reject raw colors, and font sizes, radii and shadows outside the design-system scales, in component code:

- `no-raw-colors`: semantic color slots only.
- `no-raw-font-sizes`: font sizes from the type scale only.
- `no-raw-radius`: corner radii from the radius scale only.
- `no-raw-shadow`: the named shadows only.

## ESLint

```js
import vendureDesign from '@vendure-io/design-lint/eslint';

export default [
  ...vendureDesign.configs.recommended,
  {
    ignores: ['src/theme/**'],
  },
];
```

## Biome

Add the GritQL plugins to `biome.json`:

```json
{
  "plugins": [
    "./node_modules/@vendure-io/design-lint/biome/no-raw-colors.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-raw-font-sizes.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-raw-radius.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-raw-shadow.grit"
  ]
}
```

The default plugin reports violations as errors. For gradual adoption, use the warning-level variant instead:

```json
{
  "plugins": [
    "./node_modules/@vendure-io/design-lint/biome/no-raw-colors-warn.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-raw-font-sizes-warn.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-raw-radius-warn.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-raw-shadow-warn.grit"
  ]
}
```

Biome does not expose per-plugin diagnostic severity in configuration, so choose the error or warning plugin explicitly. The variants enforce the same rule.

The string form works with Biome 2.0 and later. Biome 2.5+ consumers may use the object form with `path` and `includes` to exclude JavaScript or TypeScript theme-definition files while keeping other lint rules active there.

### Monorepos

Declare the plugin in the root `biome.json`. A nested Biome configuration must extend the root with Biome's root shorthand:

```json
{
  "root": false,
  "extends": ["//"]
}
```

Do not use a relative path such as `"../../biome.json"`: inherited plugin paths are re-resolved from the nested configuration's directory and Biome will fail with `Cannot read file`. Inherited exclusion globs also match relative to the nested workspace, not the repository root, so verify exclusions from each workspace that owns a nested configuration.

### no-raw-colors

The rule rejects generic Tailwind palette utilities, literal colors, and direct generic ramp CSS variables in JavaScript and TypeScript component code. In JSX it checks the `className`, `style`, `fill`, `stroke` and `stopColor` attributes; other attributes such as `title` or `href` hold prose and are exempt. Inside Tailwind arbitrary values, `_` counts as a separator, so `shadow-[0_1px_rgba(0,0,0,0.1)]` is rejected. Vendure's published `brand`, `success`, `warning`, `destructive`, and `info` ramps are allowed because they carry semantic meaning. The rule does not suggest a replacement because choosing the correct semantic slot requires domain context.

A `#` followed by a purely decimal 3- or 4-digit run (for example a GitHub issue reference like `(#2608)` in a test title) is not treated as a `#RGB`/`#RGBA` color, so such references are not flagged. This is a deliberate tradeoff: numeric shorthand colors such as `#000` or `#333` are also not flagged, because a decimal 3/4-digit run is far more likely to be an issue reference than a color. Short hex colors that contain at least one `a`-`f` digit (`#abc`, `#f00`) are still rejected, as are 6- and 8-digit hex colors even when fully decimal (`#112233`). The one exception is a fully decimal 6- or 8-digit run after a letter and a space, such as `Order #100234`: the rule reads it as a reference. The cost is that a CSS shorthand such as `2px #000000` is not flagged.

### no-raw-font-sizes

The rule enforces the type-scale guidance in `@vendure-io/design-tokens`: a font size comes from a type role or a scale step, `text-2xs` to `text-5xl`. It rejects an arbitrary size (`text-[13px]`, `text-[0.8rem]`, `text-[13vw]`, `text-[clamp(…)]`, `text-[length:…]`, `text-(length:…)`), with or without a line-height modifier, and Tailwind's `text-6xl` to `text-9xl`, which are not design-system sizes. The display sizes are reached through their roles (`text-style-display-xl` and the others), which the rule allows. A bare `text-[var(--x)]` or `text-(--x)` is a colour to Tailwind and is allowed. It checks the same strings and JSX attributes as `no-raw-colors`. It does not check an inline `fontSize` in a `style` object or a `font-size` rule in CSS; the guidance still forbids both.

### no-raw-radius

The rule enforces the radius scale in `@vendure-io/design-tokens`: `rounded-none`, `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl` and `rounded-full`, on every side and corner (`rounded-t-`, `rounded-tl-`, `rounded-s-`, `rounded-ee-` and the others). The theme resets Tailwind's own radius steps, so `rounded-xs` and `rounded-4xl` compile to nothing; the rule rejects them. It also rejects an arbitrary radius: a length (`rounded-[3px]`, `rounded-[50%]`), a variable (`rounded-[var(--x)]`, `rounded-(--x)`), a length hint or a size function. Two arbitrary values are allowed: `rounded-[inherit]`, and a nested corner derived from a radius token, `rounded-[calc(var(--radius-xl)-5px)]` (the outer radius minus the gap to the parent's edge). It rejects an inline `borderRadius` key, and the per-corner keys such as `borderTopLeftRadius`, in an object literal. Reading `style.borderRadius` or destructuring it is allowed. It checks the same strings and JSX attributes as `no-raw-colors`. A bare `rounded` or `rounded-t` also compiles to nothing, but the rule does not check it: the bare word is common in prose.

### no-raw-shadow

The rule enforces the shadow tokens in `@vendure-io/design-tokens`: `shadow-overlay`, `shadow-control`, `shadow-scrolled` and `shadow-none`. The theme resets Tailwind's own shadow steps, so `shadow-2xs` to `shadow-2xl` and `shadow-inner` compile to nothing; the rule rejects them. It also rejects an arbitrary shadow (`shadow-[0_1px_2px_…]`, `shadow-[inset_…]`, `shadow-[var(--x)]`, `shadow-(--x)`) and an inline `boxShadow` key in an object literal. Shadow colours are left to `no-raw-colors`: `shadow-foreground/10`, `shadow-[#fff]` and `shadow-(color:--x)` are not checked here. An arbitrary shadow with a raw colour, such as `shadow-[0_1px_rgba(0,0,0,0.1)]`, breaks both rules. `inset-shadow-*`, `drop-shadow-*`, `text-shadow-*` and `ring-*` keep Tailwind's theme and are allowed. A bare `shadow` compiles to nothing, but the rule does not check it: the bare word is common in prose.
