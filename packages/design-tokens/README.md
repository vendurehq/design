# @vendure-io/design-tokens

Design tokens and Tailwind v4 CSS theme for the Vendure design system.

## Install

```bash
npm install @vendure-io/design-tokens
```

## Exports

| Export | Description |
|--------|-------------|
| `@vendure-io/design-tokens` | TypeScript token definitions (colors, typography, radii, shadows, motion) |
| `@vendure-io/design-tokens/css/variables` | Raw CSS custom properties |
| `@vendure-io/design-tokens/css/theme` | Full Tailwind v4 theme CSS (recommended for apps) |
| `@vendure-io/design-tokens/css/shadcn` | shadcn variants and keyframes, plus the colour ramps, radius scale and `--radius`, for an app that builds its own theme |
| `@vendure-io/design-tokens/css/fonts` | Self-hosted font files (Inter, Public Sans, JetBrains Mono) |

## Usage

Import the theme CSS in your app's global stylesheet, along with the fonts CSS to load the type families the theme references:

```css
@import "@vendure-io/design-tokens/css/theme";
@import "@vendure-io/design-tokens/css/fonts";
```

Or use the TypeScript tokens directly:

```ts
import { brand, fontFamily, lightTheme } from "@vendure-io/design-tokens";
```

## License

See [LICENSE.md](../../LICENSE.md) for details.
