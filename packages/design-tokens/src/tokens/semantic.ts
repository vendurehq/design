import { brand, destructive, info, neutral, success, surfaces, viz, warning } from './colors.js';

export const lightTheme = {
  background: surfaces[972],
  // The website's page, behind its sections, header bar and footer. Website
  // only: product screens sit on `background`. The website ships dark only,
  // so light mode keeps the product canvas.
  'website-background': 'var(--background)',
  foreground: neutral[900],
  // Secondary text: descriptions, table values, inactive navigation. Sits
  // between `foreground` and `muted-foreground`. Not the text on a
  // `secondary` fill; that is `secondary-foreground`.
  'foreground-secondary': 'oklch(0.38 0.007 231)',
  // Surface ramp. Light mode holds an even near-white ramp (canvas to surface
  // to pure white) so nested tiers stay distinct: a light-gray canvas, an
  // off-white content pane, and white raised cards. Overlays share the
  // raised fill and separate by the overlay shadow, not lightness.
  surface: surfaces[986],
  'surface-raised': surfaces[1000],
  overlay: 'var(--surface-raised)',
  inset: 'color-mix(in oklab, black 5%, transparent)',
  // Backdrop behind modal overlays (dialog, alert dialog, sheet, drawer).
  scrim: 'color-mix(in oklab, black 45%, transparent)',
  // Lighter backdrop for a transient overlay that keeps the page in view,
  // such as the command palette.
  'scrim-subtle': 'color-mix(in oklab, black 18%, transparent)',
  card: 'var(--surface-raised)', // raised tier: lifts cards off a --surface content pane
  'card-foreground': 'var(--foreground)',
  popover: 'var(--overlay)',
  'popover-foreground': 'var(--foreground)',
  primary: neutral[900],
  'primary-foreground': neutral[50],
  brand: brand[500],
  'brand-foreground': neutral[950],
  // Brand as a non-text accent: active navigation icons, the selected-item
  // marker, link underlines. A chosen brand step: about 2.8:1 on the canvas
  // and 3:1 on raised tiers. Not for body text and not a fill for text.
  'brand-indicator': brand[600],
  // Brand as text: a link name on hover or focus. The lightest brand step that
  // reads as text (4.5:1) on the page, a card, a hovered row and a selected
  // row; brand[700] drops to 4.1:1 on a selected row.
  'brand-text': brand[800],
  // Intensity slots are foreground mixes so they hold on any ramp tier; the
  // percentages reproduce the previous absolute values on the default surface.
  secondary: 'color-mix(in oklab, var(--foreground) 7%, transparent)',
  'secondary-foreground': neutral[900],
  // The v3 look's light tints: 5.5% at rest, 8.5% on hover.
  muted: 'color-mix(in oklab, var(--foreground) 5.5%, transparent)',
  // The fill of a text field (Input, Select, Combobox, the date pickers).
  // Lighter than `muted` in light mode: at 5.5% an enabled field on a white
  // card reads as disabled. A disabled field is this fill at half opacity.
  field: 'color-mix(in oklab, var(--foreground) 3%, transparent)',
  // The fill of a read-only text field: a step above `field`, so a field
  // that takes no typing reads as filled in, not as editable or disabled.
  'field-readonly': 'var(--secondary)',
  // Darker than the plain surface needs: muted text also sits on the `muted`
  // and `secondary` fills (kbd, avatar fallback, chips) and on the `accent`
  // hover fill (menu and list rows), and holds 4.5:1 there.
  'muted-foreground': 'oklch(0.505 0.005 231)',
  // Placeholder text: fainter than `muted-foreground`, a hint and not content.
  // Below 4.5:1, so never for text a user must read.
  'faint-foreground': neutral[400],
  accent: 'color-mix(in oklab, var(--foreground) 8.5%, transparent)',
  'accent-foreground': neutral[900],
  destructive: destructive[500],
  'destructive-foreground': destructive[50],
  // The subtle tier: `{tone}-subtle` fills, `{tone}-subtle-foreground` text
  // and `{tone}-border` outlines. Alert and StatusBadge are not subtle (they
  // mix their tone into the surface), so no ui component draws a status
  // surface from this tier any more. ui still uses the subtle fills as
  // Progress tracks, the neutral set in Badge, and `-subtle-foreground` for
  // field errors. The rest is for consumers.
  'destructive-subtle': destructive[100],
  'destructive-subtle-foreground': destructive[900],
  'destructive-border': destructive[200],
  success: success[600],
  'success-foreground': success[50],
  'success-subtle': success[100],
  'success-subtle-foreground': success[900],
  'success-border': success[200],
  warning: warning[500],
  'warning-foreground': warning[950],
  'warning-subtle': warning[100],
  'warning-subtle-foreground': warning[900],
  'warning-border': warning[200],
  info: info[600],
  'info-foreground': info[50],
  'info-subtle': info[100],
  'info-subtle-foreground': info[900],
  'info-border': info[200],
  'neutral-subtle': neutral[100],
  'neutral-subtle-foreground': neutral[900],
  'neutral-border': neutral[200],
  // Tone text: the text-safe tone colours for status words, deltas and field
  // errors set directly on a surface tier. Saturated literals, not ramp
  // steps, so the tones sit beside the neon brand instead of reading pastel
  // or olive: green, a burnt amber, red, and an info blue on the brand hue.
  // Each holds 4.5:1 on every surface tier and on the `muted`, `secondary`
  // and `accent` fills over each tier: a status word in a hovered row stays
  // legible. Brighter than the `{tone}-subtle-foreground` slots, which are
  // tuned for the subtle fills.
  'success-text': success[600],
  'warning-text': 'oklch(0.519 0.146 49)',
  'destructive-text': 'oklch(0.53 0.193 24)',
  'info-text': 'oklch(0.501 0.112 236)',
  // Warning as a mark beside a label: the StatusBadge outline and fill, the
  // warning Alert tint, a highlight. `warning-text` is dark enough for text,
  // so mixed into an outline or fill it reads beige. Not text, and never the
  // only cue: on a light surface it is about 2:1, below the 3:1 non-text bar.
  // A standalone status dot uses it too, as in the v3 look; its label stays
  // in the DOM as screen-reader text.
  'warning-indicator': 'oklch(0.767 0.157 72)',
  // The neutral tone of a state (Stopped, Asleep): the StatusBadge outline,
  // fill and label mix, its icon and its dot. The same grey as
  // `muted-foreground` in light mode; dark mode lifts it, so a neutral chip
  // does not read dim beside the other tones.
  'neutral-text': 'var(--muted-foreground)',
  // Code annotation slots (Shiki notation: line/word highlight, diff add/remove).
  // Backgrounds are 10% alpha mixes so they read on any surface tier and keep
  // the syntax-highlighted text legible; accents draw the solid gutter bar.
  'code-highlight': `color-mix(in oklab, ${info[500]} 10%, transparent)`,
  'code-highlight-accent': info[500],
  'code-diff-add': `color-mix(in oklab, ${success[500]} 10%, transparent)`,
  'code-diff-add-accent': success[500],
  'code-diff-remove': `color-mix(in oklab, ${destructive[500]} 10%, transparent)`,
  'code-diff-remove-accent': destructive[500],
  // Inline code chip: the secondary intensity fill with the standard border.
  'code-inline': 'var(--secondary)',
  'code-inline-border': 'var(--border)',
  // Hairline divider between peers, and the edge of text fields and outline
  // controls. `input` is the stronger edge an outline control steps up to on
  // hover. Foreground mixes,
  // like dark mode's white mixes: on white they render as neutral[100] and
  // neutral[200], and on a grey surface (a hovered row, `sidebar-accent`)
  // the edge stays the same step darker instead of disappearing.
  border: 'color-mix(in oklab, var(--foreground) 9.75%, transparent)',
  input: 'color-mix(in oklab, var(--foreground) 18%, transparent)',
  // Boundary of controls that have no other visible edge: unchecked
  // checkbox, radio and switch track, slider and progress tracks. Holds 3:1
  // (WCAG 1.4.11) on every surface tier. Text fields keep `border`.
  'control-border': 'oklch(0.62 0.005 231)',
  // Brand focus ring: the brand indicator blue, the v3 look's ring. It follows
  // `brand-indicator`, so it has the same ratios (the contrast test checks both slots).
  ring: 'var(--brand-indicator)',
  'chart-1': viz[1],
  'chart-2': viz[2],
  'chart-3': viz[3],
  'chart-4': viz[4],
  'chart-5': viz[5],
  sidebar: 'var(--background)',
  // The v3 look: items rest on the secondary text and the active one takes
  // the full foreground.
  'sidebar-foreground': 'var(--foreground-secondary)',
  'sidebar-primary': neutral[900],
  'sidebar-primary-foreground': neutral[50],
  'sidebar-accent': neutral[100],
  'sidebar-accent-foreground': 'var(--foreground)',
  'sidebar-border': 'var(--border)',
  'sidebar-ring': 'var(--brand-indicator)',
} as const;

export const darkTheme = {
  // The canvas is lifted off black so the raised and overlay tiers can step
  // up in even increments above it.
  background: neutral[900],
  // The website's near-black page. Product windows shown on it keep the
  // lifted `background` and surface tiers.
  'website-background': neutral[950],
  foreground: 'oklch(0.956 0.004 231)',
  'foreground-secondary': neutral[200],
  // Dark mode expresses the page tiers through lightness. `surface` sits
  // halfway between the canvas and the raised tier. `overlay` points at
  // `surface-raised`, as in the v3 look: the overlay shadow's 1px edge and
  // drop separate floating content, not a lighter fill.
  surface: surfaces[222],
  'surface-raised': surfaces[238],
  overlay: 'var(--surface-raised)',
  inset: 'color-mix(in oklab, black 40%, transparent)',
  scrim: 'color-mix(in oklab, black 45%, transparent)',
  'scrim-subtle': 'color-mix(in oklab, black 42%, transparent)',
  card: 'var(--surface-raised)', // raised tier: lifts cards off a --surface content pane
  'card-foreground': 'var(--foreground)',
  popover: 'var(--overlay)',
  'popover-foreground': 'var(--foreground)',
  primary: neutral[100],
  'primary-foreground': neutral[900],
  brand: brand[500],
  'brand-foreground': neutral[950],
  'brand-indicator': brand[500],
  // Brand as text. The brand step itself reads at 6.7:1 or more on every
  // dark tier, a hovered and a selected row included.
  'brand-text': brand[500],
  secondary: 'color-mix(in oklab, var(--foreground) 7%, transparent)',
  'secondary-foreground': neutral[100],
  // Matches the v3 look's dark tints: 6% foreground at rest, 9.5% on hover.
  muted: 'color-mix(in oklab, var(--foreground) 6%, transparent)',
  // Dark fields keep the `muted` fill.
  field: 'var(--muted)',
  // `secondary` is one point above `field` in dark, too close to see, so
  // the read-only fill takes its own, stronger mix.
  'field-readonly': 'color-mix(in oklab, var(--foreground) 12%, transparent)',
  // Holds 4.5:1 on the `accent` hover fill over the overlay tier.
  'muted-foreground': 'oklch(0.715 0.005 231)',
  'faint-foreground': neutral[500],
  accent: 'color-mix(in oklab, var(--foreground) 9.5%, transparent)',
  'accent-foreground': neutral[100],
  // The same step as light mode. It holds 3:1 (non-text) on the raised and
  // overlay tiers by a thin margin; destructive-400 fails 4.5:1 for the
  // light text on the fill.
  destructive: destructive[500],
  'destructive-foreground': destructive[50],
  // Subtle backgrounds are 40% alpha so they sit on any surface tier instead
  // of only matching the canvas.
  'destructive-subtle': `color-mix(in oklab, ${destructive[900]} 40%, transparent)`,
  'destructive-subtle-foreground': destructive[300],
  'destructive-border': destructive[800],
  success: success[600],
  'success-foreground': success[50],
  'success-subtle': `color-mix(in oklab, ${success[900]} 40%, transparent)`,
  'success-subtle-foreground': success[300],
  'success-border': success[800],
  warning: warning[500],
  'warning-foreground': warning[950],
  'warning-subtle': `color-mix(in oklab, ${warning[900]} 40%, transparent)`,
  'warning-subtle-foreground': warning[300],
  'warning-border': warning[800],
  info: info[600],
  'info-foreground': info[50],
  'info-subtle': `color-mix(in oklab, ${info[900]} 40%, transparent)`,
  'info-subtle-foreground': info[300],
  'info-border': info[800],
  'neutral-subtle': `color-mix(in oklab, ${neutral[900]} 40%, transparent)`,
  'neutral-subtle-foreground': neutral[300],
  'neutral-border': neutral[800],
  // The same tones, lifted for the dark canvas: bright, not pastel.
  'success-text': 'oklch(0.794 0.175 156)',
  'warning-text': 'oklch(0.845 0.147 79)',
  'destructive-text': 'oklch(0.713 0.181 20)',
  'info-text': brand[400],
  // Dark `warning-text` is already bright enough for a mark, and holds 3:1.
  'warning-indicator': 'var(--warning-text)',
  // Brighter than dark `muted-foreground` (0.715), so a neutral chip sits
  // level with the other tones. Holds 4.5:1 on every surface tier.
  'neutral-text': neutral[300],
  // Same 10% alpha recipe as light mode: the 500-step hues carry enough chroma
  // to read as tint on the dark surface ramp without drowning the token colors.
  'code-highlight': `color-mix(in oklab, ${info[500]} 10%, transparent)`,
  'code-highlight-accent': info[500],
  'code-diff-add': `color-mix(in oklab, ${success[500]} 10%, transparent)`,
  'code-diff-add-accent': success[500],
  'code-diff-remove': `color-mix(in oklab, ${destructive[500]} 10%, transparent)`,
  'code-diff-remove-accent': destructive[500],
  // Inline code chip: the secondary intensity fill with the standard border.
  'code-inline': 'var(--secondary)',
  'code-inline-border': 'var(--border)',
  // White mixes, so the edge keeps the same strength on every surface tier
  // instead of fading out on the lighter ones.
  border: 'color-mix(in oklab, white 7.5%, transparent)',
  input: 'color-mix(in oklab, white 13%, transparent)',
  // Foreground mix like `border`, strong enough for 3:1 on every tier.
  'control-border': 'color-mix(in oklab, var(--foreground) 40%, transparent)',
  // Brand focus ring. brand-500 holds 3:1 on every dark surface tier.
  ring: brand[500],
  'chart-1': viz[1],
  'chart-2': viz[2],
  'chart-3': viz[3],
  'chart-4': viz[4],
  'chart-5': viz[5],
  sidebar: 'var(--background)',
  // The same aliases as light: items rest on the secondary text and the
  // active one takes the full foreground.
  'sidebar-foreground': 'var(--foreground-secondary)',
  'sidebar-primary': neutral[100],
  'sidebar-primary-foreground': neutral[900],
  'sidebar-accent': neutral[800],
  'sidebar-accent-foreground': 'var(--foreground)',
  'sidebar-border': 'var(--border)',
  'sidebar-ring': brand[500],
} as const;
