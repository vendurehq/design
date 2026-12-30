# @vendure-io/design-lint

Mechanical lint rules for consumers of the Vendure design system. The package ships equivalent ESLint and Biome rules that reject raw colors, and font sizes, radii, shadows, spacing and type values outside the design-system scales, in component code:

- `no-raw-colors`: semantic color slots only.
- `no-raw-font-sizes`: font sizes from the type scale only.
- `no-raw-radius`: corner radii from the radius scale only.
- `no-raw-shadow`: the named shadows only.
- `no-raw-spacing`: padding, margin and gap from the spacing scale or a variable.
- `no-raw-font`: font family, weight, line height and letter spacing from the type tokens or a variable.

It also ships rules that reject a design-system part built by hand:

- `no-hand-built-description-list`: `DescriptionList`, not `dl`, `dt` and `dd`.
- `no-hand-drawn-timeline-marker`: `TimelineMarker` or `StatusBadge`, not a small round tone element. A warning.
- `no-hand-drawn-spinner-or-kbd`: `Spinner` and `Kbd`, not `animate-spin` and a raw `kbd`.
- `no-hand-rounded-avatar`: the `Avatar` shape, not a `rounded-*` class.
- `no-command-in-popover`: `Combobox`, not a `Command` list in a `PopoverContent`.
- `no-native-title`: `Tooltip`, not a native `title`.
- `no-dialog-width-class`: the `size` prop of a dialog or sheet, not a width class.

It also ships rules that reject a native control that has a design-system component:

- `no-native-select`: `Select`, `Combobox`, `MultiSelect` or `NativeSelect`, not `select`.
- `no-native-datalist`: `ComboboxFreeText` or `Combobox`, not `datalist`.
- `no-native-date-input`: `DatePicker`, `DateTimePicker` or `Input type="time"`, not a native date input.
- `no-native-checkbox`: `Checkbox` or `Switch`, not `type="checkbox"`.
- `no-native-radio`: `RadioGroup`, not `type="radio"`.
- `no-native-range`: `Slider`, not `type="range"`.
- `no-native-disclosure`: `Collapsible` or `Accordion`, not `details` and `summary`.
- `no-native-dialog`: `Dialog` or `AlertDialog`, not `dialog`.
- `no-native-progress`: `Progress`, not `progress`.

It also ships rules that suggest a layout primitive for a `div` that only sets a layout. They are warnings:

- `prefer-inline`: `Inline`, not a `div` that is only a flex row.
- `prefer-stack`: `Stack`, not a `div` that is only a flex column.
- `prefer-inset`: `Inset`, not a `div` that is only uniform padding.

The recommended ESLint config turns every rule on as an error, except `no-hand-drawn-timeline-marker`, `prefer-inline`, `prefer-stack` and `prefer-inset`, which it turns on as warnings. The rules take no options: keep file ignore lists in your own configuration. See [Exceptions](#exceptions) for the files that need one.

## ESLint

The rules read JSX, so they need a parser with JSX enabled, and a TypeScript parser for `.ts` and `.tsx` files.

```js
import vendureDesign from '@vendure-io/design-lint/eslint';

export default [
  ...vendureDesign.configs.recommended,
  {
    ignores: ['src/theme/**'],
  },
];
```

To report a layout rule as an error, set its severity after the recommended config. The other rules keep their severity:

```js
export default [
  ...vendureDesign.configs.recommended,
  {
    rules: {
      '@vendure-io/design/prefer-inline': 'error',
      '@vendure-io/design/prefer-stack': 'error',
      '@vendure-io/design/prefer-inset': 'error',
    },
  },
];
```

`eslint --max-warnings 0` fails on a warning. If you use it, set the layout rules to `off` until the code is migrated.

## Oxlint

Oxlint loads the ESLint plugin as a JS plugin. The recommended config is an ESLint config, so list each rule with its severity in `.oxlintrc.json`:

```json
{
  "jsPlugins": [
    { "name": "@vendure-io/design", "specifier": "@vendure-io/design-lint/eslint" }
  ],
  "rules": {
    "@vendure-io/design/no-raw-colors": "error",
    "@vendure-io/design/prefer-inline": "warn",
    "@vendure-io/design/prefer-stack": "warn",
    "@vendure-io/design/prefer-inset": "warn"
  }
}
```

## Biome

Add the GritQL plugins to `biome.json`:

```json
{
  "plugins": [
    "./node_modules/@vendure-io/design-lint/biome/no-raw-colors.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-raw-font-sizes.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-raw-radius.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-raw-shadow.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-raw-spacing.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-raw-font.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-hand-built-description-list.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-hand-drawn-timeline-marker-warn.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-hand-drawn-spinner-or-kbd.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-hand-rounded-avatar.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-command-in-popover.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-native-title.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-dialog-width-class.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-native-select.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-native-datalist.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-native-date-input.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-native-checkbox.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-native-radio.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-native-range.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-native-disclosure.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-native-dialog.grit",
    "./node_modules/@vendure-io/design-lint/biome/no-native-progress.grit",
    "./node_modules/@vendure-io/design-lint/biome/prefer-inline-warn.grit",
    "./node_modules/@vendure-io/design-lint/biome/prefer-stack-warn.grit",
    "./node_modules/@vendure-io/design-lint/biome/prefer-inset-warn.grit"
  ]
}
```

Take `no-hand-drawn-timeline-marker` in its warning variant: it is a heuristic with the odd false positive. Take the layout rules in their warning variant too: they are suggestions. To report a layout rule as an error, load the plugin without `-warn`, such as `prefer-inline.grit`.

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

Every rule has both variants. Biome does not expose per-plugin diagnostic severity in configuration, so choose the error or warning plugin explicitly. The variants enforce the same rule.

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

## Exceptions

Some files cannot use the design-system scales. Exclude them by path in your lint configuration, and only for the rules that they cannot meet:

| File | Why it needs literal values | Rules to turn off |
| --- | --- | --- |
| Theme definition | It defines the raw values. | `no-raw-colors` |
| Email template | Mail clients do not support CSS variables reliably, and the theme stylesheet is not loaded. Styles are literal and inline. | `no-raw-colors`, `no-raw-font-sizes`, `no-raw-radius`, `no-raw-shadow`, `no-raw-spacing`, `no-raw-font`. Add `no-native-title`, `no-hand-built-description-list` or another `no-native-*` rule only when a template needs the raw element. |
| Generated image, such as an Open Graph image or a badge | The renderer draws outside the page, without the theme stylesheet. | `no-raw-colors`, `no-raw-font-sizes`, `no-raw-radius`, `no-raw-shadow`, `no-raw-spacing`, `no-raw-font` |
| Artwork, such as a brand logo or an illustration with fixed colors | The colors are part of the picture and do not follow the theme. | `no-raw-colors` |
| Page that must work without client JavaScript, such as a static error page | The design-system controls need JavaScript. | The `no-native-*` rule of each native control on the page |
| Wrapper that builds a control on the native element, such as a design-system package | It renders the element that the rules reject in other files. | The `no-native-*` rule of that element |

The preview of an email in an application screen is component code. The rules apply to it, except in the part that draws the message.

With ESLint, add an entry after the recommended config:

```js
export default [
  ...vendureDesign.configs.recommended,
  {
    files: ['src/emails/**', 'src/**/opengraph-image.tsx'],
    rules: {
      '@vendure-io/design/no-raw-colors': 'off',
      '@vendure-io/design/no-raw-font-sizes': 'off',
      '@vendure-io/design/no-raw-radius': 'off',
      '@vendure-io/design/no-raw-shadow': 'off',
      '@vendure-io/design/no-raw-spacing': 'off',
      '@vendure-io/design/no-raw-font': 'off',
    },
  },
];
```

With Biome 2.5 or later, exclude the files in the `includes` of each plugin:

```json
{
  "plugins": [
    {
      "path": "./node_modules/@vendure-io/design-lint/biome/no-raw-colors.grit",
      "includes": ["**", "!src/emails/**", "!src/**/opengraph-image.tsx"]
    }
  ]
}
```

With an earlier Biome 2 version, load the plugins from `overrides` with the same `includes`.

For one value in a component file, suppress the line and give the reason. Do not exclude the file:

```tsx
// eslint-disable-next-line @vendure-io/design/no-raw-colors -- gift card artwork, fixed colors
const ribbon = '#c81e4a';
```

```tsx
// biome-ignore lint/plugin/no-raw-colors: gift card artwork, fixed colors
const ribbon = '#c81e4a';
```

In JSX children, put the comment in braces. Put it directly above the line that the linter reports. For an `input`, that is the line of the `type` or `list` attribute:

```tsx
<form>
  {/* biome-ignore lint/plugin/no-native-disclosure: works before the page loads its JavaScript */}
  <details>{children}</details>
</form>
```

Biome takes the rule name from the plugin file, so the suppression of a warning variant is `lint/plugin/no-raw-colors-warn`.

## Rules

### no-raw-colors

The rule rejects generic Tailwind palette utilities, literal colors, and direct generic ramp CSS variables in JavaScript and TypeScript component code. In JSX it checks the `className`, `style`, `fill`, `stroke` and `stopColor` attributes; other attributes such as `title` or `href` hold prose and are exempt. Inside Tailwind arbitrary values, `_` counts as a separator, so `shadow-[0_1px_rgba(0,0,0,0.1)]` is rejected. Vendure's published `brand`, `success`, `warning`, `destructive`, and `info` ramps are allowed because they carry semantic meaning. The rule does not suggest a replacement because choosing the correct semantic slot requires domain context.

A `#` followed by a purely decimal 3- or 4-digit run (for example a GitHub issue reference like `(#2608)` in a test title) is not treated as a `#RGB`/`#RGBA` color, so such references are not flagged. This is a deliberate tradeoff: numeric shorthand colors such as `#000` or `#333` are also not flagged, because a decimal 3/4-digit run is far more likely to be an issue reference than a color. Short hex colors that contain at least one `a`-`f` digit (`#abc`, `#f00`) are still rejected, as are 6- and 8-digit hex colors even when fully decimal (`#112233`). The one exception is a fully decimal 6- or 8-digit run after a letter and a space, such as `Order #100234`: the rule reads it as a reference. The cost is that a CSS shorthand such as `2px #000000` is not flagged. The hash of a URL (`/docs/#feed`), a longer word after a `#` (`#feedback`, `#face-id`), a utility name inside a path or slug (`/to-white-label`) and the path of a static import are not colors.

### no-raw-font-sizes

The rule enforces the type-scale guidance in `@vendure-io/design-tokens`: a font size comes from a type role or a scale step, `text-2xs` to `text-5xl`. It rejects an arbitrary size (`text-[13px]`, `text-[0.8rem]`, `text-[13vw]`, `text-[clamp(…)]`, `text-[length:…]`, `text-(length:…)`), with or without a line-height modifier, and Tailwind's `text-6xl` to `text-9xl`, which are not design-system sizes. The display sizes are reached through their roles (`text-style-display-xl` and the others), which the rule allows. A bare `text-[var(--x)]` or `text-(--x)` is a colour to Tailwind and is allowed. It checks the same strings and JSX attributes as `no-raw-colors`. It does not check an inline `fontSize` in a `style` object or a `font-size` rule in CSS; the guidance still forbids both.

### no-raw-radius

The rule enforces the radius scale in `@vendure-io/design-tokens`: `rounded-none`, `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl` and `rounded-full`, on every side and corner (`rounded-t-`, `rounded-tl-`, `rounded-s-`, `rounded-ee-` and the others). The theme resets Tailwind's own radius steps, so `rounded-xs` and `rounded-4xl` compile to nothing; the rule rejects them. It also rejects an arbitrary radius: a length (`rounded-[3px]`, `rounded-[50%]`), a variable (`rounded-[var(--x)]`, `rounded-(--x)`), a length hint or a size function. Two arbitrary values are allowed: `rounded-[inherit]`, and a nested corner derived from a radius token, `rounded-[calc(var(--radius-xl)-5px)]` (the outer radius minus the gap to the parent's edge). It rejects an inline `borderRadius` key, and the per-corner keys such as `borderTopLeftRadius`, in an object literal. Reading `style.borderRadius` or destructuring it is allowed. It checks the same strings and JSX attributes as `no-raw-colors`. A bare `rounded` or `rounded-t` also compiles to nothing, but the rule does not check it: the bare word is common in prose.

### no-raw-shadow

The rule enforces the shadow tokens in `@vendure-io/design-tokens`: `shadow-overlay`, `shadow-control`, `shadow-scrolled` and `shadow-none`. The theme resets Tailwind's own shadow steps, so `shadow-2xs` to `shadow-2xl` and `shadow-inner` compile to nothing; the rule rejects them. It also rejects an arbitrary shadow (`shadow-[0_1px_2px_…]`, `shadow-[inset_…]`, `shadow-[var(--x)]`, `shadow-(--x)`) and an inline `boxShadow` key in an object literal. Shadow colours are left to `no-raw-colors`: `shadow-foreground/10`, `shadow-[#fff]` and `shadow-(color:--x)` are not checked here. An arbitrary shadow with a raw colour, such as `shadow-[0_1px_rgba(0,0,0,0.1)]`, breaks both rules. `inset-shadow-*`, `drop-shadow-*`, `text-shadow-*` and `ring-*` keep Tailwind's theme and are allowed. A bare `shadow` compiles to nothing, but the rule does not check it: the bare word is common in prose.

### no-raw-spacing

The rule rejects a padding, margin, gap or space utility with a raw arbitrary value, on any side (the logical `ps-`, `me-`, `pbs-` and `mbe-` included), negative or not, with any variant: `p-[13px]`, `-mx-[7px]`, `gap-[0.3rem]`, `space-y-[5px]`, `ms-[-0.275rem]`, `p-[length:13px]`, and a size function with no variable in it, `pe-[calc(4px+1px)]`. A value built from a variable or a token is allowed: `p-(--card-px)`, `gap-[var(--x)]`, `ps-[calc(var(--spacing)*2)]`, `gap-[--spacing(2)]`, and so is a keyword such as `gap-[inherit]`. In an object literal it rejects a literal `padding*`, `margin*`, `gap`, `rowGap` or `columnGap` value: a number, a string or a template without an expression. A zero (`0`, `-0`, `'0px'`, `'0rem'`, `'0em'`, `'0%'`), a keyword (`auto`, `inherit`, `initial`, `unset`, `revert`, `revert-layer`, `normal`), a computed value (an identifier, a call, a template with an expression) and a string that holds a variable (`'var(--card-gap)'`) are allowed. A string that does not read as a CSS value is data and is allowed: `{ margin: 'floor' }`, `{ margin: '20 USD' }`. So are the options of an `IntersectionObserver`: a `viewport` prop or a `useInView()` call, whose `margin` cannot take a variable. A number or a percentage under a spacing key (`{ margin: 12 }`, `{ margin: '10%' }`) looks the same as a style and is rejected: rename the key (`marginPercent`) or suppress the line. An arbitrary zero class such as `p-[0px]` is still rejected, as `no-raw-radius` rejects `rounded-[0px]`: use `p-0`. Sizes (`w-[…]`, `h-[…]`, `size-[…]`, `min-*`, `max-*`), insets, translations and grid templates are not checked. It checks the same strings and JSX attributes as `no-raw-colors`.

### no-raw-font

The rule rejects an arbitrary font family or weight, `font-[450]`, `font-['Inter']`, `font-[Inter_Variable]`, `font-[family-name:Inter]`, unless the value is a variable (`font-[var(--x)]`, `font-[family-name:var(--x)]`, `font-(--x)`) or a keyword (`font-[inherit]`). It rejects a raw arbitrary line height or letter spacing, `leading-[1.1]`, `leading-[17px]`, `tracking-[0.01em]`, under the same terms as `no-raw-spacing`. In an object literal it rejects a literal `fontFamily`, `fontWeight`, `lineHeight` or `letterSpacing` value, under the same terms as `no-raw-spacing`. `fontWeight: 'bold'`, `'bolder'` and `'lighter'` are rejected: `bold` is a weight like `700` (use `font-bold`), and `bolder` and `lighter` are relative weights off the scale. Font sizes belong to `no-raw-font-sizes`. A line height set with a font-size modifier (`text-sm/[17px]`) is not checked: the same syntax sets a colour opacity.

### no-hand-built-description-list

The rule rejects a `dl`, `dt` or `dd` element. Use `DescriptionList`, `DescriptionItem` or `DescriptionListItem` from `@vendure-io/ui/components/molecules/description-list`.

### no-hand-drawn-timeline-marker

The rule warns on a `className` that holds `rounded-full`, a `size-` or `h-` from 2 to 7, and a `bg-` or `border-` class in a tone (`success`, `warning`, `destructive`, `info`), in one string or across the strings of a `cn()` call. Use `TimelineMarker` from `@vendure-io/ui/components/molecules/timeline` or `StatusBadge` from `@vendure-io/ui/components/molecules/status-badge`, with a state-dictionary tone. It is a heuristic with known false positives, such as a small round tone dot that is not a status, so the recommended config runs it as a warning and Biome consumers should take the `-warn` plugin.

### no-hand-drawn-spinner-or-kbd

The rule rejects `animate-spin` in a `className`, with or without a variant (`motion-safe:animate-spin`), and a raw `kbd` element. A hand-drawn spinner keeps turning under reduced motion and has no role or name. Use `Spinner` from `@vendure-io/ui/components/atoms/spinner`, `LoadingState` from `@vendure-io/ui/components/molecules/state-views/loading-state` for a loading region, and `Kbd` or `KbdGroup` from `@vendure-io/ui/components/atoms/kbd`.

### no-hand-rounded-avatar

The rule rejects any `rounded` class (`rounded`, `rounded-lg`, `rounded-t-lg`, `after:rounded-lg`, `rounded-[3px]`) on `Avatar`, `AvatarImage` or `AvatarFallback`, and on a wrapper with a name that ends in one of them, such as `UserAvatar`. It checks `className` and the class props that a wrapper passes on, such as `fallbackClassName`. `Avatar` from `@vendure-io/ui/components/atoms/avatar` is round for a person; use `shape="square"` for an account or a channel.

### no-command-in-popover

The rule rejects a `Command` or `CommandList` inside a `PopoverContent`, once per popover, at any depth: in a condition, a `map()` callback or a fragment too. A search picker is `Combobox` from `@vendure-io/ui/components/atoms/combobox`. A `Command` palette in a dialog and a `Command` list outside a popover are allowed.

### no-native-title

The rule rejects a `title` attribute on a lower-case element, which passes it to the DOM, on `Button`, which passes it to the native button, and on `Link`, which a router passes to its anchor. Other components take `title` as a prop. `iframe` and `abbr` keep `title`, where it names the frame or expands the abbreviation. Use `Tooltip` from `@vendure-io/ui/components/atoms/tooltip`, `RelativeTime` from `@vendure-io/ui/components/molecules/relative-time` for a time, and `aria-label` plus `Tooltip` on an icon-only control.

### no-dialog-width-class

The rule rejects a `w-*`, `min-w-*` or `max-w-*` class, with any variant, in the `className` of `DialogContent` or `SheetContent`. Set the width with the `size` prop: `default`, `lg`, `xl` or `full` on `DialogContent` (`@vendure-io/ui/components/atoms/dialog`), `default` or `xl` on `SheetContent` (`@vendure-io/ui/components/atoms/sheet`). Height and layout classes are allowed.

### Native control rules

The nine rules below reject a native control in JSX. They share these limits:

- They match the lower-case element. The `input` rules also match `Input`, which passes `type` and `list` to the native element. They do not match other components, such as `InputGroupInput`, or a member name, such as `Form.Input`.
- They read a static `type` in any letter case: `type="date"`, `type={'date'}` or a template without an expression. They do not report a dynamic `type`, such as `type={type}` or `type={wide ? 'date' : 'text'}`, or a `type` in a spread object.
- They do not read `role` or `aria-*` attributes. `<div role="dialog">` is not reported.
- They do not change the code. The replacement depends on the task of the user, and its props differ from the native attributes.

Other input types, such as `file`, `hidden`, `number`, `color`, `month` and `week`, are allowed. See [Exceptions](#exceptions) for a file that needs the native element.

### no-native-select

The rule rejects a `select` element. Choose the component by the list:

- `Select` from `@vendure-io/ui/components/atoms/select`: one value from a short list.
- `Combobox` from `@vendure-io/ui/components/atoms/combobox`: a list that the user must search.
- `MultiSelect` from `@vendure-io/ui/components/molecules/multi-select`: more than one value.
- `NativeSelect` from `@vendure-io/ui/components/atoms/native-select`: the browser picker is intentional, such as a list of countries on a phone.

### no-native-datalist

The rule rejects a `datalist` element, and a `list` attribute with any value on `input` or `Input`. A `list` prop on another component is allowed. Use `ComboboxFreeText` from `@vendure-io/ui/components/molecules/combobox-free-text` when the user can enter any text and the list only suggests values. Use `Combobox` from `@vendure-io/ui/components/atoms/combobox` when the value must come from the list. An `input` with its `datalist` gets two reports, one on each part.

### no-native-date-input

The rule rejects `type="date"` and `type="datetime-local"` on `input` and `Input`, and `type="time"` on a raw `input`.

| Native type | Use | Value |
| --- | --- | --- |
| `date` | `DatePicker` from `@vendure-io/ui/components/molecules/date-picker` | A calendar date, `YYYY-MM-DD` |
| `datetime-local` | `DateTimePicker` from `@vendure-io/ui/components/molecules/date-time-picker` | An ISO 8601 instant. The native input gives a local date and time without a zone, so convert stored values. |
| `time` | `Input type="time"` from `@vendure-io/ui/components/atoms/input` | A local time, as in the native input |

`Input type="time"` is allowed. The design system has no separate time picker.

### no-native-checkbox

The rule rejects `type="checkbox"` on `input` and `Input`. Use `Checkbox` from `@vendure-io/ui/components/atoms/checkbox` to select items or to set a value that a form submits. Use `Switch` from `@vendure-io/ui/components/atoms/switch` to turn a setting on or off with immediate effect.

### no-native-radio

The rule rejects `type="radio"` on `input` and `Input`. Use `RadioGroup` with `RadioGroupItem` from `@vendure-io/ui/components/atoms/radio-group` for one choice from a few visible options.

### no-native-range

The rule rejects `type="range"` on `input` and `Input`. Use `Slider` from `@vendure-io/ui/components/atoms/slider` to choose a number or a span of numbers on a track.

### no-native-disclosure

The rule rejects a `details` or `summary` element. Use `Collapsible` from `@vendure-io/ui/components/atoms/collapsible` for one section that opens and closes. Use `Accordion` from `@vendure-io/ui/components/atoms/accordion` for a set of related sections. A `details` with its `summary` gets two reports, one on each element.

### no-native-dialog

The rule rejects a `dialog` element. Use `Dialog` from `@vendure-io/ui/components/atoms/dialog` for a task or content over the page. Use `AlertDialog` from `@vendure-io/ui/components/atoms/alert-dialog` when the user must confirm or cancel before the page continues.

### no-native-progress

The rule rejects a `progress` element. Use `Progress` from `@vendure-io/ui/components/atoms/progress` for the progress of a task. Set `value` to `null` when the amount is unknown. The `meter` element is not checked.

### Layout rules

`prefer-inline`, `prefer-stack` and `prefer-inset` suggest a layout primitive of `@vendure-io/ui` 3.0. Turn them off if your version of `@vendure-io/ui` does not have the primitives. They share these limits:

- They match a `div` with children whose only attribute is `className`. They do not report another element, a self-closing `div`, or a `div` with a second attribute, such as `id`, `key`, `role`, `style` or a spread object.
- They read a static `className`: a string, or an expression that holds only a string or a template without an expression. They do not report a `cn()` call, a condition, a variable or an expression with a comment or parentheses.
- Each class must have an equal in the props of the primitive. The order of the classes does not matter. One other class ends the match: a color or a size, a variant such as `md:flex-row`, an `!important` class, `justify-*`, `space-x-*`, `space-y-*`, `grid`, `gap-x-*`, `gap-y-*` or `items-baseline`.
- The step must be on the layout scale: `0`, `1`, `2`, `3`, `4`, `6` or `8`. They do not report `gap-1.5`, `gap-5` or `p-[16px]`.
- Two classes of one kind, such as `gap-2 gap-4`, are not reported.
- They do not change the code. The primitives take no `className` or `style`.

The three rules report the same code with the same message in ESLint, Oxlint and Biome. The Biome plugins need Biome 2.3.9 or later.

The message names the component and its props, but no import path, because the path depends on the code:

| Code | Import |
| --- | --- |
| App or package that uses `@vendure-io/ui` directly | `@vendure-io/ui/components/molecules/inline`, `/stack` or `/inset` |
| Dashboard extension | The public exports of `@vendure/dashboard`. Do not import from `@vendure-io/ui`. If the installed version does not export the primitive, turn the rule off. |

### prefer-inline

The rule suggests `Inline` for `flex`, with or without `flex-row`, a `gap-*`, an `items-*` and `flex-wrap`. The message prints the props that keep the layout:

| Classes | Replacement |
| --- | --- |
| `flex items-center gap-2` | `<Inline gap='control' align='center'>` |
| `flex gap-2` | `<Inline gap='control' align='stretch'>` |
| `flex flex-wrap items-start gap-4` | `<Inline gap='field' align='start' wrap>` |
| `flex` | `<Inline gap='none' align='stretch'>` |

A flex row without an `items-*` class stretches its children, but the default of `Inline` is `center`. A flex row without a `gap-*` class has no gap, but the default of `Inline` is `control`. Thus the message always prints `gap` and `align`. You can omit a prop that has the default value.

### prefer-stack

The rule suggests `Stack` for `flex flex-col`, with or without a `gap-*` and an `items-*`. `flex flex-col gap-4` becomes `<Stack gap='field' align='stretch'>`, and `flex flex-col` becomes `<Stack gap='none' align='stretch'>`. `Stack` does not wrap, so a column with `flex-wrap` is not reported.

### prefer-inset

The rule suggests `Inset` for one `p-*` class. `p-4` becomes `<Inset padding='field'>`. Padding that is not the same on all sides, such as `px-4 py-2` or `p-4 pt-0`, is not reported.
