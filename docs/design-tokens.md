# Design Tokens

`@vendure-io/design-tokens` is the single source of truth for the Vendure design system's visual language: colors, typography, radii, shadows, and motion. It has no spacing tokens; use Tailwind's default spacing scale.

## Exports

The package provides four entry points:

### `@vendure-io/design-tokens/css/theme` (recommended)

The full Tailwind v4 theme. This is what you should import in your app's CSS. It includes:

- Tailwind CSS v4
- `tw-animate-css` animations
- All CSS custom properties (variables)
- shadcn Tailwind integration required by `@vendure-io/ui`
- Tailwind theme mapping (`@theme inline`)

```css
@import "@vendure-io/design-tokens/css/theme";
```

If you need the **typography plugin** (`prose` classes), add it separately:

```css
@import "@vendure-io/design-tokens/css/theme";
@plugin "@tailwindcss/typography";
```

### `@vendure-io/design-tokens/css/variables`

Raw CSS custom properties only, without Tailwind or any theme config. Use this if you need the design tokens in a non-Tailwind context.

```css
@import "@vendure-io/design-tokens/css/variables";
```

### `@vendure-io/design-tokens/css/shadcn`

For an app that builds its own `:root` and `.dark` theme instead of importing `css/theme` (the Vendure Dashboard does this). It holds the shadcn `@custom-variant` selectors and accordion keyframes that `@vendure-io/ui` relies on, and declares the theme-independent tokens the components read in arbitrary values: the colour ramps (`--brand-500`, `--destructive-900`, …), the radius scale (`--radius-md`, …) and `--radius`. It also sets the default stroke of Lucide icons to 1.75, in the `base` layer. Your theme supplies the semantic colours and shadows.

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "@vendure-io/design-tokens/css/shadcn";
```

### `@vendure-io/design-tokens/css/fonts`

Self-hosted `@font-face` rules (via [Fontsource](https://fontsource.org/)) for Inter, Public Sans, and JetBrains Mono. Product screens use Inter and JetBrains Mono. Website display headings use Public Sans. `css/theme` only declares the `--font-*` family tokens — it doesn't load the font files, so import this alongside it (or `css/variables`) or the theme falls back to system fonts:

```css
@import "@vendure-io/design-tokens/css/theme";
@import "@vendure-io/design-tokens/css/fonts";
```

Until Inter arrives, text shows in `"Inter Fallback"`: an installed Arial, Liberation Sans, Arimo or Nimbus Sans, scaled to the widths and the line height of Inter, or the system font when none of them is installed. Medium (500) text skips Arial, which has no medium cut: it takes Liberation Sans, Arimo or Nimbus Sans, and with only Arial installed Chrome draws it in the system font. An app that loads Inter without `css/fonts` gets no scaled fallback, and an app that sets its own `--font-*` stack leaves `"Inter Fallback"` out, because the scaling fits Inter only.

It also sets grayscale font smoothing on `html` and `body` (`-webkit-font-smoothing: antialiased`, `-moz-osx-font-smoothing: grayscale`), as the v3 look renders all text. The rule is in the `base` layer, so the `subpixel-antialiased` utility still overrides it. An app that loads the fonts another way sets the rule itself.

### `@vendure-io/design-tokens` (TypeScript)

Token values as TypeScript objects for programmatic access:

```ts
import { brand, fontFamily, radii, shadows, duration } from "@vendure-io/design-tokens";
```

## Available Tokens

### Colors

All colors use the OKLCH color space for perceptual uniformity.

**Ramps** (raw material, the same in both modes): `brand-*`, `neutral-*`, `success-*`, `warning-*`, `destructive-*`, `info-*` (50 to 950), and `viz-1` to `viz-5`. Theme mapping uses ramps. Components use slots.

**Surface steps.** The surface tiers sit between neutral steps (light above `neutral-50`, dark between `neutral-900` and `neutral-800`), so they have a small scale of their own, `surfaces` in `colors.ts`, keyed by lightness × 1000: 1000 (white), 986 and 972 in light mode, 238 and 222 in dark mode. `background`, `surface` and `surface-raised` reference it. It is not emitted as CSS; components use the slots.

**Neutral chroma.** Every semantic neutral, surfaces and text, takes the chroma of the `neutral` step nearest in lightness: 0.004 from `neutral-300` up, 0.005 for `neutral-400` to `neutral-600`, 0.007 from `neutral-700` down. Pure white has no chroma. The neutrals keep their own lightness where no step fits; only the chroma is shared, so text and surfaces carry the same faint cool bias as the ramp. `semantic-sources.test.ts` checks the rule.

**Hand-typed values.** A semantic colour is a token reference, a ramp step or a mix of those. The exceptions are listed in `semantic-sources.test.ts`, each with its reason. Most are contrast-tuned: the nearest step fails a named test in `contrast.test.ts` (light `muted-foreground`, `destructive-text`, `info-text` and `control-border`; dark `muted-foreground` and `destructive-text`). Light `warning-text` and `warning-indicator` sit on hues with no ramp. Dark `success-text` and `warning-text` pass at their nearest step but read visibly duller there. Light `foreground-secondary` and dark `foreground` sit close to a step and have not moved yet.

**Semantic colors** (slots, light/dark mode aware via CSS variables):

- `background`, `foreground` — Page background and primary text
- `website-background` — The website page, behind its sections, header bar and footer (`bg-website-background`). Website only: product screens sit on `background`. Near-black in dark mode; the website ships dark only, and in light mode it is `background`
- `foreground-secondary` — Secondary text on any surface tier: descriptions, table values, inactive navigation (`text-foreground-secondary`). It sits between `foreground` and `muted-foreground`. It is not the text on a `secondary` fill; that is `secondary-foreground`
- `surface`, `surface-raised`, `overlay` — The surface ramp: content plane, lifted elements, floating layer. Contrast between tiers separates content; borders divide siblings within a tier. `overlay` points at `surface-raised` in both themes; the `shadow-overlay` edge and drop separate floating content
- `inset` — Sunken wells (tab tracks, skeletons) that read below their host surface
- `scrim` — Backdrop behind modal overlays (dialog, alert dialog, sheet, drawer): `bg-scrim`
- `scrim-subtle` — Lighter backdrop for a transient overlay that keeps the page in view, such as the command palette: `bg-scrim-subtle`
- `card`, `card-foreground` — Card surfaces (alias of `surface-raised`)
- `popover`, `popover-foreground` — Popover/dropdown surfaces (alias of `overlay`)
- `primary`, `primary-foreground` — Primary actions. Neutral, not Vendure blue
- `brand`, `brand-foreground` — Vendure blue, for deliberate identity moments only (`bg-brand text-brand-foreground`). Components opt in; nothing uses it by default
- `brand-indicator` — Vendure blue as a non-text mark: the active navigation icon, the selected-item marker, a link underline (`text-brand-indicator` on an icon, `bg-brand-indicator`). It is a brand scale step: `brand-600` in light mode, `brand-500` in dark mode. In light mode it measures about 2.8:1 on `background` and 2.9:1 on `surface`, and 3:1 on the raised tiers. Do not use it for body text or as a fill behind text
- `brand-text` — Vendure blue as text: a link name on hover or focus (`text-brand-text`). It is a brand scale step: `brand-800` in light mode, the lightest step that reads at 4.5:1 on `background`, a card, a hovered row and a selected row (`brand-700` is 4.1:1 on a selected row), and `brand-500` in dark mode. Use `brand-indicator` for marks and `brand-text` for text; `info-text` is for information status only
- `secondary`, `secondary-foreground` — Secondary actions
- `muted`, `muted-foreground` — Muted/disabled elements
- `field` — The fill of a text field: Input, Textarea, Select, Combobox, NativeSelect, InputGroup, InputOTP and the date pickers (`bg-field`). In light mode it is lighter than `muted` (the foreground at 3%, against 5.5%), so an enabled field on a white card does not read as disabled. In dark mode it is the `muted` value. A disabled field is the same fill at half opacity
- `faint-foreground` — Placeholder text in a field: a native `::placeholder` (`placeholder:text-faint-foreground`), and the placeholder that Select, Combobox and the date pickers show as text. It is fainter than `muted-foreground` and below 4.5:1, so never use it for text a user must read. Mark placeholder text with `data-placeholder`; the Storybook a11y scan skips it for contrast
- `accent`, `accent-foreground` — The hover step for a control that already rests on `muted`, such as an IdChip
- `destructive`, `destructive-foreground` — Destructive/error states
- `success`, `success-foreground` — Success states
- `warning`, `warning-foreground` — Warning states
- `info`, `info-foreground` — Informational states
- `{tone}-text` — Text-safe tone colour on a surface tier (`success`, `warning`, `destructive`, `info`): status words, deltas, field errors (`text-success-text`)
- `warning-indicator` — Warning as a mark beside a label: the StatusBadge outline and fill, the warning Alert tint, a highlight (`border-warning-indicator`, `bg-warning-indicator`). Lighter than `warning-text` in light mode, so a mix of it does not read beige. The StatusBadge status dot fills with it too (its label stays as screen-reader text). Not for text. It is about 2:1 on light surfaces. In dark mode it is `warning-text`
- `neutral-text` — The neutral tone of a state (Stopped, Asleep): the StatusBadge outline, fill, icon and dot (`text-neutral-text`). The same grey as `muted-foreground` in light mode, and brighter in dark mode, so a neutral chip does not read dim beside the other tones. Holds 4.5:1 on every surface tier
- `{tone}-subtle`, `{tone}-subtle-foreground`, `{tone}-border` — The subtle tier for each tone (`success`, `warning`, `destructive`, `info`, `neutral`): tinted background, readable foreground, and matching border for soft status treatments in consumers (e.g. `bg-success-subtle text-success-subtle-foreground border-success-border`). Alert and StatusBadge are not subtle: they mix the tone into the surface. No ui component draws a status surface from this tier; ui uses only the subtle fills as Progress tracks, the neutral set in Badge, and `destructive-subtle-foreground` for field errors
- `border`, `input`, `ring` — The hairline divider between peers (also the edge of text fields and of outline buttons, toggles and button groups), the stronger hover edge of those outline controls, and the brand focus ring. `border` and `input` are translucent in both modes (a foreground mix in light, a white mix in dark), so an edge stays one step darker than whatever surface it sits on. Two of them stacked read darker, and a `color-mix` with them yields a translucent colour
- `control-border` — The boundary of controls that have no other visible edge: unchecked checkbox, radio, switch track, slider and progress tracks (`border-control-border`, `bg-control-border`). Text fields keep `border`
- `code-highlight`, `code-diff-add`, `code-diff-remove` and their `-accent` slots — Code annotations (line/word highlight, diff add/remove)
- `code-inline`, `code-inline-border` — Inline code chip: `bg-code-inline border-code-inline-border text-foreground`
- `chart-1` through `chart-5` — Data visualization (map to `viz-1` to `viz-5`)
- `sidebar-*` — Sidebar-specific variants

**Intensity.** `muted`, `secondary` and `accent` are translucent foreground mixes, ordered by strength: `muted` < `secondary` < `accent`. Use a lower intensity to de-emphasize. Hover and selected fills on rows, items and ghost controls use `muted`. A control that already rests on `muted` steps up to `accent` on hover.

**Tones.** The tone vocabulary is `neutral`, `info`, `success`, `warning`, `critical` and `progress`. Two tones have no slots of their own:

- `critical` renders with the `destructive-*` slots.
- `progress` renders with the `info` slots plus a spinner.

**Tone text.** Use `{tone}-text` for tone-colored text set directly on a surface, for example a status word, a delta, a field error or a destructive menu item (`text-destructive-text`). The `{tone}-text` slots are saturated values chosen to sit beside the brand blue, not steps of the tone ramps. `info-text` is on the brand hue. Each passes 4.5:1 on `background`, `surface`, `surface-raised` and `overlay`, and on the `muted`, `secondary` and `accent` fills over each tier. Use `{tone}-subtle-foreground` for text on the matching `{tone}-subtle` fill; it also passes 4.5:1 on every surface tier, but it is darker in light mode. The solid slots (`destructive`, `success`, `warning`, `info`) are fills for `{tone}-foreground` text and are not safe as text: dark `destructive` is 3.07:1 on `overlay`, dark `success` is 2.69:1 on a card, and light `warning` is 3.25:1 on white.

**Contrast contract.** `src/contrast.test.ts` holds these minimums in both modes:

- 4.5:1 for every foreground on its fill; for `foreground`, `foreground-secondary`, `muted-foreground`, `brand-text`, `{tone}-text` and `{tone}-subtle-foreground` on every surface tier; for `brand-text` on a hovered row (half `muted`) and a selected row (`muted`) over a card; for `muted-foreground`, `brand-text` and `{tone}-text` on the `muted` and `secondary` fills and the `accent` hover fill over every surface tier; for the subtle tier over `surface`, `surface-raised` and `overlay`; for the StatusBadge label on its chip fill, for all six tones on every surface tier; and for the Alert title (`foreground`) and description (`foreground-secondary`) on the `destructive`, `warning` and `info` Alert tint over every surface tier. The StatusBadge and Alert recipes are copied into `contrast.test.ts`: change the component and the test together.
- 3:1 (WCAG 1.4.11 non-text) for `primary`, `ring`, `sidebar-ring`, `destructive`, `control-border` and `brand-indicator` on every surface tier, except light `brand-indicator`, `ring` and `sidebar-ring` on `background` (2.8:1) and `surface` (2.91:1), where the test floor is the chosen brand step's measured ratio, and for the StatusBadge icon on its chip fill and the Alert icon on its tint. `border` and `input` are exempt. `warning-indicator` is exempt in light mode (about 2:1; never the only cue) and holds 3:1 in dark mode.

### Typography

- **Font families**: `--font-sans` (Inter), `--font-heading` (Inter), `--font-body` (Inter), `--font-mono` (JetBrains Mono), `--font-display` (Public Sans, website headings only)
- **Inter features**: `--font-sans--font-feature-settings`, `--font-heading--font-feature-settings` and `--font-body--font-feature-settings` turn on `cv11`, `ss01` and `ss03`. Tailwind applies the sans value to the page and each value to its `font-*` utility
- **Mono features** — `--font-mono--font-feature-settings` enables JetBrains Mono’s programming ligatures (`liga` and `calt`) for `text-style-code`, `font-mono`, `code`, `pre`, `kbd` and `samp`. Operators such as `=>` and `!=` join visually while keeping their original width and characters when copied.
- **Type scale**: `--text-2xs` through `--text-5xl` — Tailwind `text-*` utilities. `text-sm` (14px, 20px line) is the body and UI size; `text-xs` (12px) is small text and keyboard hints; `text-2xs` (11px) is micro text
- **Font weights**: `--font-weight-normal`, `--font-weight-medium`, `--font-weight-semibold`, `--font-weight-bold` — Tailwind `font-*` utilities
- **Letter spacing**: `--tracking-tighter`, `--tracking-tight`, `--tracking-normal`, `--tracking-wide` — Tailwind `tracking-*` utilities
- **Text styles**: named type compositions (font, size, weight, tracking, leading, line breaking — no color), applied as a single utility class:
  - `text-style-page-title` (22px on a 26px line), `text-style-section-title` (16px, section, sheet and empty-state titles), `text-style-dialog-title` (16px on a 24px line, dialog titles), `text-style-card-title` (14px, popover and compact state titles; `CardTitle` sets its title at 14px in `foreground-secondary`) — heading font
  - `text-style-body` — body font
  - `text-style-caption` — small print
  - `text-style-code` — mono font
  - `text-style-display-xl` (60px on a 60px line, flagship hero), `text-style-display-lg` (48px on a 50px line, page hero), `text-style-display-md` (36px on a 38px line, small-screen hero, large stat or price), `text-style-display-sm` (30px on a 36px line, section heading) — display font (Public Sans), semibold, tight tracking. Use them for website headings only, never in product screens: a product page title is `text-style-page-title`. `css/fonts` self-hosts Public Sans; a consumer that loads fonts another way must load Public Sans itself

Font sizes come from this scale only. Tailwind still generates `text-6xl` to `text-9xl` from its own default theme; they are not design-system sizes, so do not use them. The only size above `text-5xl` is `text-style-display-xl`. Do not write an arbitrary size (`text-[15px]`, `text-[13vw]`), a `clamp()` or viewport size, an inline `fontSize`, or a `font-size` rule in app CSS. If a size is missing, add a step or a text style to this package.

The theme deliberately does not restyle raw `h1`–`h6` elements. Apply the heading font with the `font-heading` utility (Inter) — don't rebind `--font-heading` in app CSS. The `@vendure-io/ui` title components (`DialogTitle`, `AlertDialogTitle`, `SheetTitle`, `DrawerTitle`, `PopoverTitle`, `CardTitle`, `EmptyTitle`) apply it out of the box.

### Radii

- `--radius` — Base radius value
- Scaled variants: `--radius-sm` (2px), `--radius-md` (4px), `--radius-lg` (6px), `--radius-xl` (8px), `--radius-2xl` (12px), `--radius-3xl` (16px), `--radius-full`. The names are one step smaller than Tailwind's. The theme resets Tailwind's own radius steps, so `rounded-xs` and `rounded-4xl` do not exist
- Roles, for a shape that stands on its own: control `rounded-xl` (buttons, toggles, fields), surface `rounded-2xl` (cards, toasts, dialogs, popups), palette `rounded-3xl` (command palette), pill `rounded-full` (badges, avatars, switches)
- Nested corners: a shape inside another with a small gap takes the outer radius minus the gap, where the gap is the parent's padding plus its border width: `rounded-[calc(var(--radius-<outer>)-<gap>)]`, for example `rounded-[calc(var(--radius-2xl)-5px)]` (7px) for a menu item in a 12px popup with 5px padding. A flush shape takes the outer radius. When the gap is as big as the outer radius or bigger (the padded content of a dialog or a card), the inner shape keeps its own role radius

### Shadows

The theme resets Tailwind's own shadow steps, so `shadow-2xs` to `shadow-2xl` do not exist. These three are the only shadows:

- `--shadow-overlay` — The themed shadow for floating content (menus, popovers, dialogs): a clear 1px edge and a soft drop. It is the popup's border, so a popup takes no border or ring class. Light and dark have different values. Use `shadow-overlay`
- `--shadow-control` — The themed shadow for a resting control on a surface (default, brand, destructive, destructive-outline and outline buttons, button groups, cards, the sidebar's sliding pill): a 1px bottom edge. Light and dark have different values. Use `shadow-control`
- `--shadow-scrolled` — A 1px rule in the `input` colour under a sticky header while content sits scrolled under it. Use `in-data-scrolled:shadow-scrolled` on the header, and `useScrolled` from `@vendure-io/ui/hooks/use-scrolled` on its scroll container

### Motion

- **Easing**: `--ease-default`, `--ease-in`, `--ease-out` (a strong ease-out for entrances), `--ease-in-out`, `--ease-spring`, `--ease-drawer` (drawers and sheets that slide in from an edge), `--ease-height` (a height that opens or closes: an accordion panel, a collapsible section, a new list row), `--ease-press` (the press scale of a control), `--ease-soft` (the CSS `ease` curve, for small colour, opacity and blur changes and quick exits), `--ease-flash` (the CSS `ease-out` curve, the match flash's fade only), `--ease-fold` (a quick ease-out for the fold of an `ActionNeeded` list: its badges and its closing rows; only `ActionNeeded` uses it) — Tailwind `ease-*` utilities
- **Duration**: `--transition-duration-instant` (0ms), `-fast` (100ms), `-quick` (120ms, colour changes on controls), `-moderate` (150ms), `-normal` (200ms), `-slow` (300ms), `-slower` (500ms) — Tailwind `duration-*` utilities (`duration-fast`, `duration-moderate`, …)
- **Palette durations** remain available for custom palettes (`palette-enter` 160ms, `palette-move` 180ms, `palette-exit` 110ms). `CommandDialog` opens, updates and closes immediately.
- **Tooltip duration**: `--transition-duration-tooltip-enter` (125ms) — the tooltip's entrance, with the fade on `ease-soft` and the scale on `ease-out`; its exit uses the same pair. Only `TooltipContent` uses it; it leaves in `fast`. `tooltip-label-fade` (180ms), `tooltip-label-move` (260ms) and `tooltip-resize` (260ms) time `TooltipLabelSwap`, a label that changes in place. `tooltip-delay` (350ms) is the open delay of `TooltipProvider`: the first tooltip waits for it, the next ones open at once with no animation
- **Progress fill duration**: `--transition-duration-progress-fill` (240ms) — a Progress fill that grows from 0 or eases to a new value, on `ease-out`. Only `Progress` uses it
- **Popup durations**: `--transition-duration-popup-fade` (160ms) — a popup's fade in; `--transition-duration-popup-resize` (200ms) — an open `NavigationMenu` moving and resizing to the next item, on `ease-out`
- **Sidebar pill duration**: `--transition-duration-sidebar-pill` (280ms) — the sliding pill of the sidebar, on `ease-drawer`. Only the Sidebar menu indicator uses it
- **Toast durations**: `--transition-duration-toast-move` (260ms), `-toast-fade` (220ms), `-toast-exit-move` (180ms), `-toast-exit-fade` (160ms) — the Toaster's stack. Only the Toaster uses them
- **Check mark delay**: `--transition-duration-check-mark-delay` (15ms) — how long a `Checkbox` check mark used to wait after the fill started to grow before it drew. No component uses it now: the fill reveals the mark. It stays for consumers that read it
- **Dialog durations**: `--transition-duration-dialog-scrim` (180ms) — the scrim of a `Dialog` or `AlertDialog` fading in; `-dialog-enter` (240ms) — the popup's scale and move in, on `ease-out` (its opacity uses `normal`); `-dialog-exit` (140ms) — the scrim fading out on `ease-soft`, and the popup's scale out on `ease-out` (its opacity uses `quick` on `ease-soft`). Only `Dialog` and `AlertDialog` use them
- **Drawer durations**: `--transition-duration-drawer-slide` (280ms) — a `Drawer` sliding and its scrim fading, on `ease-drawer`; `-drawer-swipe` (240ms) — a released swipe at full strength, which the `Drawer` scales by the swipe strength. `--ease-drawer-content` is the curve of the content's fade while a nested drawer opens. Only `Drawer` uses them
- **Alert duration**: `--transition-duration-alert-enter` (240ms) — an `Alert` that appears, on `ease-out`. Only `Alert` uses it
- **Fold durations**: `--transition-duration-fold-open` (240ms) and `--transition-duration-fold-close` (160ms) — the height of an `ActionNeeded` row opening on `ease-height` and closing on `ease-fold`; `--transition-duration-fold-row-in` (220ms) and `--transition-duration-fold-row-out` (140ms) — the row's fade and 4px move; `--transition-duration-fold-badge-in` (180ms) — the count badges coming back; `--transition-duration-fold-hand-off` (110ms) — the wait between the badges and the rows; `--transition-duration-fold-stagger` (50ms) and `--transition-duration-fold-step` (30ms) — the gap between rows opening and folding. Only `ActionNeeded` uses them
- **Button icon duration**: `--transition-duration-button-icon-turn` (220ms) — the icon of a `Button` turning (a chevron on an expanded trigger), on `ease-out`. Only `Button` uses it
- **Refresh turn duration**: `--transition-duration-refresh-turn` (700ms) — one turn of a refresh control's icon while its reload runs, linear. Only `RefreshIcon` uses it
- **External arrow duration**: `--transition-duration-external-arrow` (220ms) — the diagonal arrow of a link that opens another site (`ArrowLink` with `direction="external"`, `PageHeaderFactLink`) moving out, on `ease-out`. Only those two use it
- **The rule**: every duration and easing is a token, written in the short class form (`duration-quick`, `ease-soft`). When the scale lacks a value, add a token named for its owner instead of a literal
- **Page enter durations**: `--transition-duration-page-fade` (220ms) and `-page-rise` (260ms) — a page that opens fades in and rises into place, on `ease-out`. The `page-enter` animation uses them
- **Page switch durations**: `--transition-duration-page-switch` (280ms) — the run of the 2px brand line under the top bar when a page switches its content in place (the environment switch), on `ease-out`. The `page-switch-line` animation uses it; `-page-reload-fade` (240ms) and `-page-reload-settle` (280ms) — the new content comes back from 35% opacity, and out of a 3px blur and a 3px drop, on `ease-out`. The `page-reload` animation uses them
- **Animation run durations**: `--transition-duration-live-pulse` (2.4s) — one run of the `LiveIndicator` ring, which `animate-live-pulse` repeats; `-match-flash` (1.4s) — the hold and fade of `animate-match-flash`. `--ease-flash` is the CSS `ease-out` curve (`cubic-bezier(0, 0, 0.58, 1)`), the match flash's fade: weaker than `ease-out` on purpose, so the flash does not drop away at once. Only the match flash uses it
- **Row entrance duration**: `--transition-duration-row-enter` (240ms) — a new `ListRow` that opens its height, on `ease-height`. Only `ListRow` uses it
- **Row swap durations**: `--transition-duration-row-swap-out` (80ms) — the value or action of a `ListRowSwap` fading out, on `ease-soft`; `-row-swap-delay` (60ms) — how long the incoming one waits before it fades in `quick`, so the two never show at once. Only `ListRow` uses them
- **Animations**: `--animate-shimmer` — the `animate-shimmer` utility, for loading-state gradient sweeps (e.g. `Skeleton`); `--animate-spin-slow` — the `animate-spin-slow` utility, a 1.6s linear rotation for small in-progress marks (e.g. the `StatusBadge` spinner); `--animate-progress-sweep` — the `animate-progress-sweep` utility, a 2.2s linear band across an indeterminate `Progress` bar; `--animate-live-pulse` — the `animate-live-pulse` utility, a soft ring that grows out of a dot and fades every 2.4s on the `out` curve (the `LiveIndicator` ring); `--animate-page-enter` — the `animate-page-enter` utility, a page that opens: it fades in over 220ms and rises 6px into place over 260ms, on the `out` curve, once when the element mounts (`AppShellPage`); `--animate-page-fade` — the `animate-page-fade` utility, the same page enter with reduced motion: the fade only. Write them as `animate-page-enter motion-reduce:animate-page-fade`; `--animate-page-reload` — the `animate-page-reload` utility, content that comes back after a page switch: it fades up from 35% opacity over 240ms and comes out of a 3px blur and a 3px drop over 280ms, on the `out` curve, once when the element mounts; `--animate-page-reload-fade` — the same reload with reduced motion: the fade only. Write them as `animate-page-reload motion-reduce:animate-page-reload-fade`; `--animate-page-switch-line` — the `animate-page-switch-line` utility, the 2px brand line of a page switch: it grows from the start edge to full width by 60% of 280ms, then fades, and stays gone. Fill the line with a gradient from transparent to brand that turns in right-to-left (`bg-linear-to-r rtl:bg-linear-to-l`). Give the line `origin-left rtl:origin-right` and hide it with `motion-reduce:hidden`; `--animate-match-flash` — the `animate-match-flash` utility, one 1.4s flash that marks a new search match: a 2px bar and a 22% fill in `--match-flash-color` (default `--brand-indicator`) hold, then fade out. It moves nothing, so it also runs with reduced motion

## Dark Mode

The design tokens use CSS custom properties with two scopes:

- `:root` — Light mode values (default)
- `.dark` — Dark mode overrides

When the `dark` class is present on an ancestor element (typically `<html>`), all token values automatically switch to their dark variants. No additional configuration needed — just toggle the class.

`:root` sets `color-scheme: light` and `.dark` sets `color-scheme: dark`, so native scrollbars, date inputs, autofill and `<select>` popups follow the theme.

The theme uses `@custom-variant dark (&:is(.dark *))` so Tailwind's `dark:` modifier works with class-based dark mode.

## Using Tokens in Tailwind

Once you import the theme CSS, all tokens are available as Tailwind utilities:

```html
<div class="bg-background text-foreground">
  <button class="bg-primary text-primary-foreground rounded-lg">
    Click me
  </button>
</div>
```

## Using Tokens in TypeScript

```ts
import { brand, duration, lightTheme } from "@vendure-io/design-tokens";

// Access token values programmatically
const brandColor = brand[500];
const primaryColor = lightTheme.primary;
const fastDuration = duration.fast;
```
