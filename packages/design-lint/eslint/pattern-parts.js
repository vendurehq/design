// Shared regex building blocks. The ESLint rules (eslint/index.js) and the
// Biome plugin generator (scripts/generate-grit.ts) both compose their patterns
// from these parts so the two engines stay behaviorally equivalent. Edit here,
// then run `bun run generate` to refresh the biome/*.grit files. The Biome regex
// flavor has no lookaround, so no part uses it: a boundary is spelled as a
// character class. ESLint tests the string value and Biome the source text with
// its quotes, so a boundary that lists characters lists the quotes too.
const quotes = '\'"`';

// Shared regex building blocks for the no-raw-colors rule, case-insensitive.
const rampNames =
  '(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)';
const rampSteps = '(?:50|100|200|300|400|500|600|700|800|900|950)';
// Longer prefixes precede their shorter stem (border-t before border,
// ring-offset before ring) so a shorter alternative cannot shadow them.
const utilityPrefixes =
  '(?:bg|text|border-t|border-r|border-b|border-l|border-x|border-y|border-s|border-e|border|divide|outline|ring-offset|ring|inset-ring|inset-shadow|shadow|accent|caret|fill|stroke|decoration|placeholder|from|via|to)';
// Tailwind opacity modifiers: bg-blue-500/50, bg-blue-500/[0.06], bg-blue-500/(--x).
const opacitySuffix = '(?:/(?:[0-9.]+|\\[[^\\]\\s]*\\]|\\([^)\\s]*\\)))?';
// A whole utility, so a path or a slug such as `/to-white-label` does not count.
const rampUtility = `(?:^|[\\s:!${quotes}])${utilityPrefixes}-(?:${rampNames}-${rampSteps}|black|white)${opacitySuffix}!?(?:[\\s${quotes}]|$)`;
const rampVariable = `(?:^|[^a-z0-9])var\\(\\s*--(?:color-)?${rampNames}-${rampSteps}\\s*[,)]`;
// A hex run with an a-f letter enumerates the position of the first letter, so
// that a pure-decimal 3/4-digit run (a GitHub issue ref like `(#2608)`) is not
// treated as a #RGB(A) color.
const hexWithLetters = [3, 4, 6, 8]
  .flatMap((length) =>
    Array.from({ length }, (_, digits) => `[0-9]{${digits}}[a-f][0-9a-f]{${length - digits - 1}}`),
  )
  .join('|');
// `_` is a boundary because Tailwind arbitrary values use it for spaces. `/` is
// not one, so the hash of a URL (`/docs/#feed`) is not a color, and neither is a
// longer word or slug (`#feedback`, `#face-id`).
const hexEnd = '(?:[^0-9a-z-]|$)';
const hexColor = `(?:^|[\\s:,(\\[_${quotes}])#(?:${hexWithLetters})${hexEnd}`;
// A pure-decimal 6/8-digit run (`#112233`) is a color, except after a letter and
// a space, where it is a reference such as `Order #100234`.
const hexDecimalColor = `(?:^|[\\t\\r\\n:,(\\[_${quotes}]|(?:^|[^a-z]) )#(?:[0-9]{6}|[0-9]{8})${hexEnd}`;
// The paren must be adjacent: CSS never allows whitespace before it, and
// requiring adjacency keeps prose like "Background color (hex)" from matching.
const colorFunction = '(?:^|[^a-z0-9])(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\\(';
export const forbiddenColor = `(?:${rampUtility}|${rampVariable}|${hexColor}|${hexDecimalColor}|${colorFunction})`;

// Shared regex building blocks for the no-raw-font-sizes rule.
// A utility boundary: the class starts the string or follows a space, a quote,
// a variant colon or the important `!`. A letter, digit, `_` or `-` before
// `text-` makes it part of another word.
export const classStart = '(?:^|[^a-z0-9_-])';
// An arbitrary font size: a number with or without a unit (`text-[13px]`,
// `text-[0.8rem]`, `text-[13vw]`), a length type hint (`text-[length:…]`,
// `text-(length:…)`), or a size function (`text-[clamp(…)]`, calc, min, max).
// A bare `text-[var(--x)]` or `text-(--x)` is a colour to Tailwind, so it is
// not matched.
export const arbitraryFontSize =
  'text-(?:\\[(?:length:|[0-9.]|(?:clamp|calc|min|max)\\()|\\(length:)';
// Tailwind's default steps above the Vendure scale. The scale ends at text-5xl.
export const oversizedFontSize = 'text-[6-9]xl(?:[^a-z0-9-]|$)';

// A regex that matches any text which does not start with `prefix`, without
// lookaround: the first character that differs from the prefix, after the
// part that matches it.
const escapeRegex = (/** @type {string} */ text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** @param {string} prefix */
function notStartingWith(prefix) {
  return `(?:${Array.from(prefix, (char, index) => `${escapeRegex(prefix.slice(0, index))}[^${escapeRegex(char)}]`).join('|')})`;
}

// Shared regex building blocks for the no-raw-radius rule. The scale is
// rounded-none, -sm, -md, -lg, -xl, -2xl, -3xl and -full; the theme resets
// Tailwind's own steps (`--radius-*: initial`), so rounded-xs and rounded-4xl
// compile to nothing. Longer sides precede their one-letter stem.
export const radiusSides = '(?:-(?:ss|se|es|ee|tl|tr|br|bl|s|e|t|r|b|l))?';
// An arbitrary radius: a length (`rounded-[3px]`, `rounded-[50%]`), a variable
// (`rounded-[var(--x)]`, `rounded-(--x)`), a length hint or a size function.
// `rounded-[inherit]` and a nested corner derived from a radius token
// (`rounded-[calc(var(--radius-xl)-5px)]`, outer minus gap) are allowed.
export const arbitraryRadius = `rounded${radiusSides}-(?:\\[(?:[0-9.]|length:|var\\(|(?:min|max|clamp)\\(|calc\\(${notStartingWith('var(--radius-')})|\\((?:--|length:))`;
// Tailwind's default steps outside the Vendure scale.
export const offScaleRadius = `rounded${radiusSides}-(?:2?xs|[4-9]xl)(?:[^a-z0-9-]|$)`;
// Inline style keys for a corner radius.
export const radiusStyleKey =
  'border(?:(?:Top|Bottom)(?:Left|Right)|(?:Start|End)(?:Start|End))?Radius';

// Shared regex building blocks for the no-raw-shadow rule. The only shadows
// are shadow-overlay, shadow-control, shadow-scrolled and shadow-none; the
// theme resets Tailwind's own steps (`--shadow-*: initial`). Shadow colours
// (`shadow-foreground/10`, `shadow-[#fff]`, `shadow-(color:--x)`) belong to
// no-raw-colors, and inset-shadow-*, drop-shadow-* and text-shadow-* keep
// Tailwind's theme, so neither is matched here.
export const arbitraryShadow =
  'shadow-(?:\\[(?:[0-9.-]|inset_|var\\(|calc\\(|none\\]|shadow:)|\\((?:--|shadow:))';
export const offScaleShadow = 'shadow-(?:2?xs|sm|md|lg|2?xl|inner)(?:[^a-z0-9-]|$)';
export const shadowStyleKey = 'boxShadow';

// A regex that matches any text which starts with none of `prefixes`, without
// lookaround: a trie of the prefixes, where each node accepts a character
// that leaves the trie, and a prefix that ends refuses the text.
/** @param {string[]} prefixes */
function notStartingWithAny(prefixes) {
  /** @param {string[]} rests */
  const node = (rests) => {
    if (rests.includes('')) {
      return null;
    }
    const firsts = [...new Set(rests.map((rest) => rest[0] ?? ''))];
    const branches = [`[^${firsts.map((char) => char.replace(/[\]\\^-]/g, '\\$&')).join('')}]`];
    for (const first of firsts) {
      const child = node(rests.filter((rest) => rest[0] === first).map((rest) => rest.slice(1)));
      if (child !== null) {
        branches.push(`${escapeRegex(first)}${child}`);
      }
    }
    return `(?:${branches.join('|')})`;
  };
  return node(prefixes) ?? '[^\\s\\S]';
}

// An arbitrary value built from raw numbers: a number or a negative number
// (`[13px]`, `[-0.25rem]`, `[.5]`), a length or number type hint followed by
// one, or a size function with no CSS variable in it (`[calc(4px+1px)]`).
// A value that holds a variable or a token (`[var(--x)]`,
// `[calc(var(--x)*2)]`, `[--spacing(3)]`) and a keyword (`[inherit]`) are
// not matched, and neither is the parenthesis form (`p-(--x)`).
const rawArbitraryValue =
  '\\[(?:-?[0-9.]|(?:length|number):-?[0-9.]|(?:calc|min|max|clamp)\\((?:[^\\]-]|-[^\\]-])*-?\\])';

// Shared regex building blocks for the no-raw-spacing rule: padding, margin,
// gap and space utilities with a raw arbitrary value, negative or not, on any
// side. Sizes, insets and grid templates are out of scope.
export const arbitrarySpacing = `-?(?:p(?:bs|be|[xytrblse])?|m(?:bs|be|[xytrblse])?|gap(?:-[xy])?|space-[xy])-${rawArbitraryValue}`;
// Inline style keys for padding, margin and gap.
export const spacingStyleKey =
  '(?:(?:padding|margin)(?:Top|Right|Bottom|Left|Inline|Block|InlineStart|InlineEnd|BlockStart|BlockEnd)?|gap|rowGap|columnGap)';

// Shared regex building blocks for the no-raw-font rule: an arbitrary font
// family or weight (`font-[450]`, `font-['Inter']`, `font-[Inter]`), unless it
// is a variable, and a raw arbitrary line height or letter spacing
// (`leading-[1.1]`, `tracking-[0.01em]`). Font sizes belong to no-raw-font-sizes.
export const arbitraryFont = `(?:font-\\[${notStartingWithAny(['var(', 'family-name:var(', 'number:var(', 'weight:var(', 'inherit]', 'initial]', 'unset]', 'revert]', 'revert-layer]', 'normal]'])}|(?:leading|tracking)-${rawArbitraryValue})`;
// Inline style keys for the font family, weight, line height and letter spacing.
export const fontStyleKey = '(?:fontFamily|fontWeight|lineHeight|letterSpacing)';

// A boundary around a class in the seven element rules below: the class must
// not continue a word, so `not-rounded-x` and `notanimate-spin` do not count.
const wordStart = '(?:^|[^a-zA-Z0-9_-])';
const wordEnd = '(?:[^a-zA-Z0-9_-]|$)';
// no-hand-drawn-spinner-or-kbd: `animate-spin` with or without a variant.
export const animateSpin = `${wordStart}animate-spin${wordEnd}`;
// no-hand-rounded-avatar: the design-system parts and a wrapper named after them
// (`UserAvatar`), and the class props a wrapper passes on (`fallbackClassName`).
export const avatarElement = '^(?:[A-Z][a-zA-Z0-9]*)?Avatar(?:Fallback|Image)?$';
export const classNameProp = '^(?:className|[a-z][a-zA-Z0-9]*ClassName)$';
// no-hand-rounded-avatar: any radius class, on any side, arbitrary or not.
export const anyRounded = `${wordStart}rounded(?:-[a-z0-9]+)*(?:-\\[[^\\]]*\\]|-\\([^)]*\\))?${wordEnd}`;
// no-dialog-width-class: a width, min-width or max-width class.
export const widthClass = `${wordStart}(?:min-|max-)?w-`;
// no-hand-drawn-timeline-marker: a class value holding all three of a full
// round, a small size (2 to 7) and a tone background or border.
export const roundedFull = `${wordStart}rounded-full${wordEnd}`;
export const smallMarkerSize = `${wordStart}(?:size|h)-[2-7](?:[^a-zA-Z0-9_./-]|$)`;
export const toneFill = `${wordStart}(?:bg|border)-(?:success|warning|destructive|info)`;

// Inline style values both rules allow: a zero, which is on every scale, and a
// CSS-wide or `normal` keyword, which is not a raw value. `bold`, `bolder` and
// `lighter` are not allowed: `bold` is a weight like `700`, and `bolder` and
// `lighter` are relative weights off the scale.
export const zeroStyleValue = '-?0+(?:\\.0+)?(?:px|rem|em|%)?';
export const keywordStyleValue = '(?:auto|inherit|initial|unset|revert|revert-layer|normal)';

// no-raw-spacing: an inline string value is spacing only when it reads as a CSS
// value: one to four lengths, percentages, size functions or `auto`. Other text
// under the same key is data, such as `{ margin: 'floor' }` in a price table.
const cssNumber = '[+-]?(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)(?:e[+-]?[0-9]+)?';
const cssLengthUnit =
  '(?:%|px|r?em|r?lh|r?ch|r?ex|r?cap|r?ic|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max)|cm|mm|in|pt|pc|q)';
const cssSpacing = `(?:${cssNumber}${cssLengthUnit}?|(?:calc|min|max|clamp)\\([^${quotes}]*\\)|auto)`;
export const spacingStyleValue = `\\s*${cssSpacing}(?:\\s+${cssSpacing}){0,3}(?:\\s*!important)?\\s*`;
// Where the same key is not style: the viewport of Motion takes the margin of an
// IntersectionObserver, which accepts no CSS variable.
export const observerProp = 'viewport';
export const observerCall = 'useInView';

// The rules that reject a native control. One table drives both engines. A part
// matches an element by name (`element`), or one attribute of it (`attribute`)
// with any value or, with `value`, a static string value in any letter case.
// The diagnostic is on the attribute when the part names one, else on the
// element name. No double quotes in a message: Biome garbles the text after one.
const inputElement = '^[iI]nput$';
const atoms = '@vendure-io/ui/components/atoms';
const molecules = '@vendure-io/ui/components/molecules';
const datalistMessage = `Use ComboboxFreeText from ${molecules}/combobox-free-text when the user can enter any text and the list only suggests values. Use Combobox from ${atoms}/combobox when the value must come from the list. Do not use a native datalist.`;

/** @typedef {{ element: string; attribute?: string; value?: string; message: string }} NativeControlPart */

/** @type {Record<string, { description: string; parts: NativeControlPart[] }>} */
export const nativeControls = {
  'no-native-select': {
    description: 'Require a design-system select instead of a native select.',
    parts: [
      {
        element: '^select$',
        message: `Use Select from ${atoms}/select for one value from a short list, Combobox from ${atoms}/combobox for a list to search, or MultiSelect from ${molecules}/multi-select for more than one value. If the browser picker is intentional, use NativeSelect from ${atoms}/native-select. Do not use a native select.`,
      },
    ],
  },
  'no-native-datalist': {
    description: 'Require ComboboxFreeText or Combobox instead of a native datalist.',
    parts: [
      { element: '^datalist$', message: datalistMessage },
      { element: inputElement, attribute: 'list', message: datalistMessage },
    ],
  },
  'no-native-date-input': {
    description: 'Require DatePicker, DateTimePicker or Input instead of a native date input.',
    parts: [
      {
        element: inputElement,
        attribute: 'type',
        value: 'date',
        message: `Use DatePicker from ${molecules}/date-picker for a calendar date without a time. Do not use a native date input.`,
      },
      {
        element: inputElement,
        attribute: 'type',
        value: 'datetime-local',
        message: `Use DateTimePicker from ${molecules}/date-time-picker for a date with a time. Its value is an ISO 8601 instant, not a local date and time. Do not use a native datetime-local input.`,
      },
      {
        element: '^input$',
        attribute: 'type',
        value: 'time',
        message: `Use Input from ${atoms}/input with type='time' for a time without a date. Use DateTimePicker from ${molecules}/date-time-picker for a date with a time. Do not use a raw time input.`,
      },
    ],
  },
  'no-native-checkbox': {
    description: 'Require Checkbox or Switch instead of a native checkbox.',
    parts: [
      {
        element: inputElement,
        attribute: 'type',
        value: 'checkbox',
        message: `Use Checkbox from ${atoms}/checkbox to select items or to set a value that a form submits. Use Switch from ${atoms}/switch to turn a setting on or off with immediate effect. Do not use a native checkbox.`,
      },
    ],
  },
  'no-native-radio': {
    description: 'Require RadioGroup instead of a native radio input.',
    parts: [
      {
        element: inputElement,
        attribute: 'type',
        value: 'radio',
        message: `Use RadioGroup with RadioGroupItem from ${atoms}/radio-group for one choice from a few visible options. Do not use a native radio input.`,
      },
    ],
  },
  'no-native-range': {
    description: 'Require Slider instead of a native range input.',
    parts: [
      {
        element: inputElement,
        attribute: 'type',
        value: 'range',
        message: `Use Slider from ${atoms}/slider to choose a number or a span of numbers on a track. Do not use a native range input.`,
      },
    ],
  },
  'no-native-disclosure': {
    description: 'Require Collapsible or Accordion instead of native details and summary.',
    parts: [
      {
        element: '^(?:details|summary)$',
        message: `Use Collapsible from ${atoms}/collapsible for one section that opens and closes. Use Accordion from ${atoms}/accordion for a set of related sections. Do not use native details and summary.`,
      },
    ],
  },
  'no-native-dialog': {
    description: 'Require Dialog or AlertDialog instead of a native dialog.',
    parts: [
      {
        element: '^dialog$',
        message: `Use Dialog from ${atoms}/dialog for a task or content over the page. Use AlertDialog from ${atoms}/alert-dialog when the user must confirm or cancel before the page continues. Do not use a native dialog.`,
      },
    ],
  },
  'no-native-progress': {
    description: 'Require Progress instead of a native progress element.',
    parts: [
      {
        element: '^progress$',
        message: `Use Progress from ${atoms}/progress for the progress of a task. Set value to null when the amount is unknown. Do not use a native progress element.`,
      },
    ],
  },
};

// The rules that suggest a layout primitive. One table drives both engines. The
// names and steps are those of packages/ui/src/lib/layout-variants.ts.
export const layoutSpaces = {
  none: 0,
  tight: 1,
  control: 2,
  item: 3,
  field: 4,
  group: 6,
  section: 8,
};
export const layoutAligns = ['start', 'center', 'end', 'stretch'];

// A prop of the primitive: the text to print for each class, and the text to
// print when none of the classes is there. A flex row or column without an
// items- class stretches its children, also where the default of the primitive
// is another alignment, so each message prints the gap and the alignment.
/** @typedef {{ name: string; options: { token: string; text: string }[]; fallback: string }} LayoutProp */

/** @param {string} name @param {string} utility @returns {LayoutProp} */
const spaceProp = (name, utility) => ({
  name,
  options: Object.entries(layoutSpaces).map(([space, step]) => ({
    token: `${utility}-${step}`,
    text: ` ${name}='${space}'`,
  })),
  fallback: ` ${name}='none'`,
});

/** @type {LayoutProp} */
const alignProp = {
  name: 'align',
  options: layoutAligns.map((align) => ({ token: `items-${align}`, text: ` align='${align}'` })),
  fallback: " align='stretch'",
};

/** @type {LayoutProp} */
const wrapProp = {
  name: 'wrap',
  options: [{ token: 'flex-wrap', text: ' wrap' }],
  fallback: '',
};

const layoutSpace = '[ \\t\\r\\n]';
const layoutEdge = `[ \\t\\r\\n${quotes}]`;
const anyText = '[\\s\\S]*';

/**
 * The pattern of a className attribute that holds the class.
 * @param {string} token
 */
export const layoutClass = (token) => `${anyText}${layoutEdge}${token}${layoutEdge}${anyText}`;

/**
 * @param {{ component: string; description: string; required: string[]; optional?: string[]; props: LayoutProp[] }} options
 */
function layoutPrimitive({ component, description, required, optional = [], props }) {
  const tokens = props.flatMap(({ options }) => options.map(({ token }) => token));
  const classes = `(?:${[...required, ...optional, ...tokens].join('|')})`;
  const list = `${layoutSpace}*${classes}(?:${layoutSpace}+${classes})*${layoutSpace}*`;
  const quoted = `"${list}"|'${list}'`;
  // Two classes of one group compete, such as gap-2 and gap-4.
  const groups = [
    ...[...required, ...optional].map((token) => [token]),
    ...props.map(({ options }) => options.map(({ token }) => token)),
  ].map((group) => `(?:${group.join('|')})`);
  const repeated = groups
    .map((group) => `${group}(?:${layoutEdge}${anyText})?${layoutEdge}${group}`)
    .join('|');
  return {
    component,
    description,
    // Each pattern must match the whole text of the attribute, in both engines.
    attribute: `className${layoutSpace}*=${layoutSpace}*(?:${quoted}|\\{${layoutSpace}*(?:${quoted}|\`${list}\`)${layoutSpace}*\\})`,
    repeated: layoutClass(`(?:${repeated})`),
    required: required.map(layoutClass),
    props,
  };
}

/** @type {Record<string, ReturnType<typeof layoutPrimitive>>} */
export const layoutPrimitives = {
  'prefer-inline': layoutPrimitive({
    component: 'Inline',
    description: 'Suggest Inline instead of a div that is only a flex row.',
    required: ['flex'],
    optional: ['flex-row'],
    props: [spaceProp('gap', 'gap'), alignProp, wrapProp],
  }),
  'prefer-stack': layoutPrimitive({
    component: 'Stack',
    description: 'Suggest Stack instead of a div that is only a flex column.',
    required: ['flex', 'flex-col'],
    props: [spaceProp('gap', 'gap'), alignProp],
  }),
  'prefer-inset': layoutPrimitive({
    component: 'Inset',
    description: 'Suggest Inset instead of a div that is only uniform padding.',
    required: [],
    props: [spaceProp('padding', 'p')],
  }),
};

/**
 * The message of a layout rule, with a placeholder for each prop. It names no
 * import path: a Dashboard extension imports from another package than an app.
 * @param {ReturnType<typeof layoutPrimitive>} primitive
 * @param {(name: string) => string} placeholder
 */
export const layoutMessage = ({ component, props }, placeholder) =>
  `Use <${component}${props.map(({ name }) => placeholder(name)).join('')}> for this layout.`;
