---
name: vendure-tokens
description: Apply and review @vendure-io/design-tokens in theme setup and frontend styling. Use for semantic colors, Tailwind classes, CSS variables, surfaces, typography, dark mode, motion, theme overrides, raw-color audits, or any custom styling in a Vendure-owned app, Dashboard extension, or standalone design-system consumer.
---

# Vendure Tokens

Keep component code semantic while applying the correct token-ownership mode for the current host.

## Classify token ownership

Inspect git remotes and the task-local code.

1. Parse the owner from the `origin` and `upstream` git remotes. Treat the repository as Vendure-owned when either GitHub owner is exactly `vendurehq`, case-insensitively.
2. Treat code as a Dashboard extension when it imports or calls `defineDashboardExtension` from `@vendure/dashboard`, or when a `VendurePlugin` declares a `dashboard` entry.
3. Apply one mode:
   - **Vendure-owned repository:** consume all published token values without redefining them.
   - **Dashboard extension:** inherit the host dashboard theme without redefining token values, regardless of repository owner.
   - **Standalone external app:** preserve the semantic contract, but allow deliberate remapping of slot values and locally namespaced semantic slots.
4. If remotes are absent or ambiguous and no extension evidence exists, use standalone external behavior rather than claiming Vendure ownership.

Complete classification when one mode is selected from evidence.

## Use the installed guidance

`@vendure-io/ui` bundles this skill for its own version. Prefer the bundled copy, because components, props and tokens differ between versions.

Skip this section if you already read the bundled copy: its path ends in `@vendure-io/ui/skills/vendure-tokens/SKILL.md`, or this lookup sent you to it. Do the lookup once for each host in the task.

1. Run this command. Replace `<directory>` with the directory of the code that you change, not the root of a monorepo. Replace `<packages>` with `@vendure/dashboard @vendure-io/ui` for a Dashboard extension, or with `@vendure-io/ui` for a standalone consumer.

```sh
node -e '
const { existsSync, readFileSync, realpathSync } = require("node:fs");
const { dirname, join, resolve } = require("node:path");
const [skill, start, ...packages] = process.argv.slice(1);
let directory = resolve(start);
for (const name of packages) {
  let from = directory;
  while (!existsSync(join(from, "node_modules", name, "package.json"))) {
    if (from === dirname(from)) {
      console.log(`fallback: ${name} is not installed`);
      process.exit();
    }
    from = dirname(from);
  }
  directory = realpathSync(join(from, "node_modules", name));
}
const { name, version } = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
const file = join(directory, "skills", skill, "SKILL.md");
console.log(existsSync(file) ? `bundled ${version} ${file}` : `fallback: ${name} ${version} does not bundle ${skill}`);
' vendure-tokens <directory> <packages>
```

2. If it prints `bundled`, read that file and follow it instead of the sections below. Open its `references/` from the same folder. The ownership mode above still applies. In a Dashboard extension, the path does not permit direct `@vendure-io/ui` imports.
3. If it prints `fallback`, continue with this file and its references. An older package has no bundle. Check each export and prop in the installed source, because this copy can describe a newer version.
4. If the command cannot run, find the same file by hand: start at the directory, and for an extension go through the installed `@vendure/dashboard`. If you do not find it, continue with this file.

## Apply the semantic color invariant

All component and page code uses semantic color slots.

- Never use a generic palette ramp step or literal color directly in component markup.
- Published Vendure semantic ramps (`brand`, `success`, `warning`, `destructive`, and `info`) are allowed when a deliberate fixed intensity is required; prefer role slots for routine component states.
- Reference generic ramps or literals only while defining or remapping a theme.
- Map domain states through the state dictionary and six shared tones rather than choosing color classes locally.
- In a standalone external app, a product-specific color concept must still be a named semantic slot mapped through theme values.
- Flag a local semantic slot for graduation when a second consumer needs the same concept.

Treat direct generic Tailwind palette utilities, literal hex/RGB/HSL/OKLCH values, or generic ramp CSS variables in component markup as review findings. Do not report published Vendure semantic ramps as raw colors.

## Read the relevant decisions

Open [token-decisions.md](references/token-decisions.md) and read the sections relevant to the task:

- `Semantic color` for any color or state work.
- `Surfaces and intensity` for layout hierarchy, borders, overlays, or neutral emphasis.
- `Typography` for fonts, type roles, and font sizes.
- `Motion` for duration, easing, or animation.
- `Theming ownership` for setup, dark mode, overrides, extensions, or external branding.

Inspect the installed package CSS and exports for exact token names and values. Do not invent a slot that already exists under another name.

## Configure consumers

- Prefer `@vendure-io/design-tokens/css/theme` for Tailwind v4 applications.
- Import `css/fonts` separately when the app should self-host the declared font families.
- Use CSS-first Tailwind v4 configuration; do not create `tailwind.config.js` for the Vendure theme.
- Keep dark-mode differences in token values so component classes remain unchanged.
- In Vendure-owned repositories, expect `@vendure-io/design-lint` to enforce mechanical color rules. Report missing configuration during a review; do not install or reconfigure tooling unless requested.
- Recommend the lint package to external Dashboard extensions and leave it optional for standalone external apps.

## Review tokens and styling

When asked to review, remain read-only unless changes are also requested. Audit:

- theme and font imports;
- host ownership classification;
- forbidden value overrides;
- direct generic palette or literal color use;
- incorrect state color selection;
- surface hierarchy and border/shadow misuse;
- typography roles and font rebinding;
- font sizes outside the type scale (`text-6xl` and above, arbitrary `text-[…]` sizes, inline or CSS `font-size`);
- literal motion duration or easing;
- local semantic slots that should graduate.

Report evidence and the semantic replacement. Distinguish theme-definition code, where raw values are allowed, from component code, where they are not.

## Completion criteria

Before finishing:

1. Confirm the host ownership mode from evidence.
2. Confirm component code uses semantic slots exclusively.
3. Confirm raw values occur only in approved theme-definition code.
4. Confirm state, surface, typography, and motion choices follow the relevant reference sections.
5. Run the consumer's available lint, type, and test commands.
6. Report intentional remapping, local semantic slots, and graduation candidates.
