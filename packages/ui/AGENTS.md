# @vendure-io/ui

React component library for Vendure. Built on shadcn/ui (base-vega style) + Tailwind v4.

## IMPORTANT: this package is the source of truth

Components in `src/components/atoms/` were originally generated from the shadcn registry (base-vega style), but **this package owns them now**. shadcn is an upstream we cherry-pick from, not something we sync with. When a file differs from the registry, treat the difference as an intentional design decision unless git history says otherwise.

The shadcn CLI is used for exactly two things:

```sh
bunx shadcn@latest add <component>    # scaffold a NEW component into src/components/atoms/
bunx shadcn@latest diff <component>   # review what changed upstream, for cherry-picking
```

Config: `components.json` (base-vega style, lucide icons, RSC-compatible).

### Pulling upstream changes

Never run `add --overwrite` on an existing component — it discards our design decisions. Instead:

1. Run `bunx shadcn@latest diff <component>` to see what changed upstream.
2. Judge each hunk: bug fixes and a11y improvements are usually worth taking; styling that conflicts with our system is not.
3. Apply the changes you want surgically, leave the rest as is.

### Known system-wide divergences from upstream

- **Flat look**: `shadow-xs`/`shadow-2xs` classes are removed from primitives (buttons, inputs, cards, toggles, …). Overlay shadows (`shadow-md` and up) are kept. Don't reintroduce xs-tier shadows when cherry-picking. The one exception is the themed `shadow-control` on default, brand, destructive, destructive-outline and outline buttons, button groups and cards (the v3 look). Ghost and link buttons stay flat.
- **Dead Radix selectors removed**: the base-vega registry still carries leftover Radix-era `data-[state=...]` selectors in places; Base UI never emits `data-state` (it emits `data-open`, `data-pressed`, etc.), so we've deleted them. Don't reintroduce.
- **Popup sizing**: select/dropdown popups size to their content instead of being pinned to the trigger width (`min-w-(--anchor-width)` / no anchor width, rather than `w-(--anchor-width)`).

Comment non-obvious decisions in component files like you would anywhere else — no special markers needed; the whole file is ours.

The root `biome.json` turns off the formatter, the import organizer and the built-in lint rules for `src/components/atoms/` and `src/hooks/use-mobile.ts`: keeping upstream's formatting in vendored files keeps `shadcn diff` output clean when cherry-picking. Don't reformat those files or turn those tools back on for them. Only the design-lint `no-raw-colors` plugin runs there, as it does on all of `src/` and `stories/`. `atoms/chart.tsx` and `lib/highlight.ts` are exempt from the plugin: the chart selectors target recharts' default colors, and Shiki's `colorReplacements` take hex values.

## Structure

The two tiers split by **provenance**, not composition depth (per an internally-tracked architectural decision on component taxonomy):

- `src/components/atoms/` — shadcn-CLI-managed primitives (button, dialog, etc.); an upstream exists to `diff` against
- `src/components/molecules/` — hand-written composed components with no shadcn upstream. Multi-file molecules get a subfolder (`molecules/data-table/*`) — wildcard exports match across `/`
- `src/lib/` — utilities (cn, pure functions)
- `src/hooks/` — shared React hooks, regardless of which tier consumes them

There is deliberately no `organisms/` — composition depth is not a boundary here. `sidebar.tsx` stays an atom despite being huge (CLI provenance); the DataTable family is molecules.

## Exports (wildcard, no wrapper barrels)

- `./components/atoms/*` → individual atoms
- `./components/molecules/*` → individual molecules
- `./lib/*` → utilities
- `./hooks/*` → hooks

An internal helper (a sub-part, a shared recipe, a hook only the package uses)
is mapped to `null` in `package.json` and listed as internal in
`src/package-exports.test.ts`. Import it by a relative path, never by its
`@vendure-io/ui/...` path: consumers transpile this source, and there the
package path resolves through the exports map.

The "no barrels" rule applies to **wrapper components**: do not aggregate
`components/atoms/*` or `components/molecules/*` behind an index file. The single
exception is `src/lib/base-ui.ts`, which re-exports `@base-ui/react` primitive
namespaces so consumers can override wrapper subcomponents without taking a
direct dependency on `@base-ui/react`. Keep that file pure named re-exports
(no value transforms), so bundlers can tree-shake unused primitives.

## Stack

- React 19+, Tailwind v4, lucide-react icons
- Base UI (@base-ui/react), CVA, tailwind-merge, motion, sonner, recharts
- Tokens from `@vendure-io/design-tokens`: a `workspace:^` peer dependency. `bun pm pack` publishes it as `^<tokens version>`

## Rules

- New generic primitives → use shadcn CLI, goes in `atoms/`
- New Vendure-specific components → hand-write in `molecules/`
- **Graduation/layer rule**: a component graduates from a consumer into the DS when a second consumer needs it. The layer question is mechanical — exists in the shadcn registry upstream? → scaffold via CLI into `atoms/` (the donor informs the cherry-picking); otherwise → `molecules/`, based on the chosen donor. No composition-depth debate.
- **Formatters (JSX-or-lib rule)**: renders JSX → `molecules/` (a `<Money>` component is a molecule); pure function → `lib/` (a `formatCurrency()` helper is lib). Same test for anything ambiguous: "does it return JSX?"
- No barrel files. Wildcard exports only.
- Peer deps: `@vendure-io/design-tokens` (`workspace:^`, published as `^<tokens version>`), react, react-dom. next and next-themes are optional peers.

## Guidance pages (molecules)

Every molecule with a decision layer ships a dedicated Guidance story page alongside its regular stories. "Decision layer" means there is a real choice to rule on: this component vs a sibling (Chip vs Badge vs StatusBadge), a usage rule (one primary action per view), or semantics (relative vs absolute time). The PR template enforces this; a molecule without one needs a stated reason (e.g. FormatProvider is infrastructure, PasswordInput has no sibling choice).

Conventions (match the existing pages, e.g. `stories/status-badge-guidance.stories.tsx`):

- File: `stories/<name>-guidance.stories.tsx`, meta is title-only: `Molecules/<Name>/Guidance`.
- File doc comment starts with "Guidance, not props.": the page rules on decisions (when to use it, when not to, do/don'ts); the regular stories page documents the API.
- Content is data-driven const arrays rendered through local `Section`/`Example` (do/don't) helpers copied from an existing guidance page (duplicated per file, no shared import).
- Stories use numbered display names (`name: '1 · …'`), render live DS components in realistic commerce scenarios, and cross-reference sibling guidance pages in prose.
- One page can cover a family when the decision is shared (StateViews covers Empty/Error/Loading; DateTime covers RelativeTime).
- State words only on StatusBadge; color follows accent rationing; terminology follows `CONTEXT.md`.

## Screen recipes

`stories/recipes/<id>.tsx` is the standalone example of the recipe `<id>` in `guidance/recipes.ts`. The `vendure-ui` skill gets the whole file, so:

- Import with the public `@vendure-io/ui/...` paths, as a consumer does.
- Keep fixtures in `stories/recipes/fixtures.ts`, and state variants in the story file.
- Run `bun run skills:generate` from the repo root after a change. `check-types` finds an example that does not match a component, and `check-freshness` finds a reference that is not up to date.
- Dashboard APIs belong to the host. Describe the intent in `dashboardIntent`, without an example.

## How a component reads a text

Every English text a component shows or announces (visible copy, `aria-label`, screen-reader text) comes from `useMessages` in `src/lib/format-messages.ts`. Never hard-code it and never put the English text in a prop default.

1. Add the component's group to `defaultMessages`, keyed by component in camelCase, with the English texts: `dialog: { close: 'Close' }`. The `FormatMessages` type follows.
2. Keep or add a `…Label` prop for each text, without a default value. Its JSDoc reads ``@default `messages.<group>.<key>`, "<English>"``.
3. In the component: `const t = useMessages('dialog', { close: closeLabel });`, then render `t.close`. The order is: the label prop, then `FormatProvider`'s `messages`, then English. Without a provider it returns English, so SSR and tests need no setup.
4. Import the hook by its relative path (`../../lib/format-messages.ts`): it is internal.
5. Test the default, a `FormatProvider` `messages` text and a label prop that wins over it (SSR markup with `renderToStaticMarkup`).
6. List the new group and texts in the FormatProvider "Texts" note in `docs/ui-components.md`.
