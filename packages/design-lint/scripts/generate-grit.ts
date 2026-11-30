import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  animateSpin,
  anyRounded,
  arbitraryFont,
  arbitraryFontSize,
  arbitraryRadius,
  arbitraryShadow,
  arbitrarySpacing,
  classStart,
  colorFunctionNames,
  fontStyleKey,
  keywordStyleValue,
  offScaleRadius,
  offScaleShadow,
  opacitySuffix,
  oversizedFontSize,
  radiusStyleKey,
  rampNames,
  rampSteps,
  roundedFull,
  shadowStyleKey,
  smallMarkerSize,
  spacingStyleKey,
  toneFill,
  utilityPrefixes,
  widthClass,
  zeroStyleValue,
} from '../eslint/pattern-parts.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const biomeDir = resolve(__dirname, '../biome');

// This regex flavor has no lookaround, so boundaries are spelled as negated
// character classes and the hex alternatives that need an a-f letter enumerate
// the position of the first letter. Mirrors eslint/index.js.
const hexWithLetter = (length: number) =>
  Array.from(
    { length },
    (_, digits) => `[0-9]{${digits}}[a-fA-F][0-9a-fA-F]{${length - digits - 1}}`,
  ).join('|');
const rampUtility = `(?:^|[^a-z0-9_-])(?:${utilityPrefixes}-${rampNames}-${rampSteps}${opacitySuffix}!?|${utilityPrefixes}-(?:black|white)${opacitySuffix}!?)`;
const rampVariable = `(?:^|[^a-z0-9])var\\(\\s*--(?:color-)?${rampNames}-${rampSteps}\\s*\\)`;
// `_` is a boundary because Tailwind arbitrary values use it for spaces.
const hexBoundary = '(?:^|[^&a-z0-9-])';
const hexEnd = '(?:[^0-9a-fA-F]|$)';
const hexWithLetters = [3, 4, 6, 8].map(hexWithLetter).join('|');
const hexAlpha = `${hexBoundary}#(?:${hexWithLetters})${hexEnd}`;
// A pure-decimal 6/8-digit run after a letter and a space is a reference such
// as `Order #100234`, not a color.
const hexLongDecimal = `(?:^|[^&a-z0-9 -]|(?:^|[^a-z]) )#(?:[0-9]{6}|[0-9]{8})${hexEnd}`;
const colorFunction = `(?:^|[^a-z0-9])${colorFunctionNames}\\(`;

const forbiddenColor = `(?i).*(?:${rampUtility}|${rampVariable}|${hexAlpha}|${hexLongDecimal}|${colorFunction}).*`;

const colorMessage =
  'Use a semantic Vendure color slot. Raw colors belong only in theme definitions.';

const colorHeader = `// The hex alternatives with an a-f letter enumerate the position of the first
// letter because this regex flavor has no lookaround. A purely decimal 3/4-digit
// run (e.g. a GitHub issue ref like \`(#2608)\`) is not treated as a #RGB(A)
// color. A purely decimal 6/8-digit run is a color, except after a letter and a
// space (e.g. \`Order #100234\`). Mirrors eslint/index.js.`;

const forbiddenFontSize = `.*${classStart}(?:${arbitraryFontSize}|${oversizedFontSize}).*`;

const fontSizeMessage =
  'Use a type role or a scale step (text-2xs to text-5xl). Arbitrary font sizes and text-6xl to text-9xl are not design-system sizes.';

const fontSizeHeader = `// Flags an arbitrary font size (text-[13px], text-[length:…], text-[clamp(…)])
// and Tailwind's text-6xl to text-9xl. A bare text-[var(--x)] is a colour to
// Tailwind and is not flagged. Mirrors eslint/index.js.`;

const forbiddenRadius = `.*${classStart}(?:${arbitraryRadius}|${offScaleRadius}).*`;

const radiusMessage =
  'Use a radius step: rounded-none, rounded-sm, rounded-md, rounded-lg, rounded-xl, rounded-2xl, rounded-3xl or rounded-full. Arbitrary radii, rounded-xs, rounded-4xl and inline borderRadius are not design-system radii.';

const radiusHeader = `// Flags an arbitrary radius (rounded-[3px], rounded-(--x), rounded-[var(--x)]),
// Tailwind's rounded-xs and rounded-4xl on every side and corner, and an inline
// borderRadius key. rounded-[inherit] and a nested corner derived from a radius
// token (rounded-[calc(var(--radius-xl)-5px)]) are allowed. Mirrors eslint/index.js.`;

const forbiddenShadow = `.*${classStart}(?:${arbitraryShadow}|${offScaleShadow}).*`;

const shadowMessage =
  'Use shadow-overlay, shadow-control, shadow-scrolled or shadow-none. Arbitrary shadows, the Tailwind steps shadow-2xs to shadow-2xl and shadow-inner, and inline boxShadow are not design-system shadows.';

const shadowHeader = `// Flags an arbitrary shadow (shadow-[0_1px_2px_…], shadow-(--x)), Tailwind's
// shadow-2xs to shadow-2xl and shadow-inner, and an inline boxShadow key. Shadow
// colours belong to no-raw-colors; inset-shadow-*, drop-shadow-* and
// text-shadow-* are not matched. Mirrors eslint/index.js.`;

// A literal inline style value: a number, a negative number, a string or a
// template. A value that holds a variable, a token or an expression is refused
// by literalValueExceptions. Mirrors isLiteralStyleValue in eslint/index.js.
const literalStyleValue = '(?:-\\s*)?(?:[0-9.][0-9a-zA-Z._]*|\'[^\']*\'|\\"[^\\"]*\\"|`[^`]*`)';
const literalValueExceptions = '(?s).*(?:var\\(|--|\\$\\{).*';
// A zero or a keyword, which both rules allow. Mirrors allowedStyleText.
const allowedStyleValue = `(?:(?:-\\s*)?0+(?:\\.0+)?|['\\"\`](?:${zeroStyleValue}|${keywordStyleValue})['\\"\`])`;

function gritFile(
  pattern: string,
  message: string,
  header: string,
  severity: 'error' | 'warn',
  styleKey?: string,
  literalValuesOnly = false,
): string {
  const diagnostic = (span: string) =>
    `register_diagnostic(span=${span}, message="${message}", severity="${severity}")`;
  const memberValue = literalValuesOnly ? `\\s*:\\s*${literalStyleValue}` : '\\s*:.*';
  const memberException = literalValuesOnly
    ? `,
      not $member <: r"${literalValueExceptions}",
      not $member <: r"(?s)['\\"]?${styleKey}['\\"]?\\s*:\\s*${allowedStyleValue}"`
    : '';
  // An object literal key, quoted or not, plain or shorthand. The span is the key
  // node, not the whole member: a member before a trailing comma matches twice.
  // The member must start with the key, so a destructured or method key nested
  // in another member does not count.
  const styleKeyBranches = styleKey
    ? `,
  JsLiteralMemberName() as $key where {
    $key <: r"['\\"]?${styleKey}['\\"]?",
    $key <: within JsPropertyObjectMember() as $member where {
      $member <: r"(?s)['\\"]?${styleKey}['\\"]?${memberValue}"${memberException}
    },
    ${diagnostic('$key')}
  }${
    literalValuesOnly
      ? ''
      : `,
  JsShorthandPropertyObjectMember() as $key where {
    $key <: r"${styleKey}",
    ${diagnostic('$key')}
  }`
  }`
    : '';
  return `engine biome(1.0)
language js(typescript, jsx)

// AUTO-GENERATED — do not edit manually. Run \`bun scripts/generate-grit.ts\`;
// the pattern is composed from eslint/pattern-parts.js so both engines stay
// behaviorally equivalent.
//
${header}
or {
  JsxAttribute() as $attribute where {
    $attribute <: r"(?i)(?:className|style|fill|stroke|stopColor)=(?:\\"[^\\"]*\\"|'[^']*')",
    $attribute <: r"${pattern}",
    ${diagnostic('$attribute')}
  },
  string() as $literal where {
    $literal <: r"${pattern}",
    ${diagnostic('$literal')}
  },
  JsTemplateChunkElement() as $literal where {
    $literal <: r"${pattern}",
    ${diagnostic('$literal')}
  }${styleKeyBranches}
}
`;
}

const forbiddenSpacing = `.*${classStart}${arbitrarySpacing}.*`;

const spacingMessage =
  'Use a spacing step (p-2.5, gap-3, -mx-1.5) or a spacing variable (p-(--card-px)). Arbitrary padding, margin and gap values and literal inline padding, margin and gap are not design-system spacing.';

const spacingHeader = `// Flags a padding, margin, gap or space utility with a raw arbitrary value
// (p-[13px], -mx-[7px], gap-[0.3rem], ms-[-0.275rem], pe-[calc(4px+1px)]) and
// a literal inline padding, margin, gap, rowGap or columnGap. A value built
// from a variable or a token (p-(--x), gap-[var(--x)], ps-[calc(var(--x)*2)],
// gap-[--spacing(2)]) and a computed inline value are allowed. Sizes, insets
// and grid templates are not checked. Mirrors eslint/index.js.`;

const forbiddenFont = `.*${classStart}${arbitraryFont}.*`;

const fontMessage =
  'Use a type role, or a font family, weight, leading or tracking token (font-mono, font-medium, leading-5, tracking-tight). Arbitrary font, leading and tracking values and literal inline fontFamily, fontWeight, lineHeight and letterSpacing are not design-system type.';

const fontHeader = `// Flags an arbitrary font family or weight (font-[450], font-['Inter']) unless
// it is a variable, a raw arbitrary line height or letter spacing
// (leading-[1.1], tracking-[0.01em]), and a literal inline fontFamily,
// fontWeight, lineHeight or letterSpacing. Font sizes belong to
// no-raw-font-sizes. Mirrors eslint/index.js.`;

// The seven element rules below have no shared class pattern to compose, but
// their class patterns come from eslint/pattern-parts.js all the same.
const elementHeader = `engine biome(1.0)
language js(typescript, jsx)

// AUTO-GENERATED — do not edit manually. Run \`bun scripts/generate-grit.ts\`.
// Mirrors eslint/index.js.
//`;

type Severity = 'error' | 'warn';

const diagnostic = (span: string, message: string, severity: Severity) =>
  `register_diagnostic(span=${span}, message="${message}", severity="${severity}")`;

// A string in the className attribute that matches the pattern: the value
// itself, a string or template chunk in a cn() call or a condition. Only
// strings count, so an identifier such as \`className={rounded}\` does not.
const classStringMatches = (pattern: string, index = 0) =>
  `$className <: contains or { JsxString(), string(), JsTemplateChunkElement() } as $text${index} where { $text${index} <: r"(?s).*${pattern}.*" },`;

// The className attribute of the named elements, reported once when its
// strings (every string of a cn() call included) match every pattern, each in
// any of them.
function classNameGrit(
  header: string,
  elements: string,
  patterns: string[],
  message: string,
  severity: Severity,
) {
  const conditions = patterns
    .map((pattern, index) => classStringMatches(pattern, index))
    .join('\n    ');
  return `${elementHeader}
${header}
or {
  JsxOpeningElement(name=$name, attributes=$attributes),
  JsxSelfClosingElement(name=$name, attributes=$attributes)
} where {
  $name <: r"${elements}",
  $attributes <: some JsxAttribute(name=$attribute) as $className where {
    $attribute <: r"^className$",
    ${conditions}
    ${diagnostic('$className', message, severity)}
  }
}
`;
}

const descriptionListMessage =
  'Use DescriptionList, DescriptionItem or DescriptionListItem from @vendure-io/ui/components/molecules/description-list, not a hand-built dl, dt or dd.';

const descriptionListGrit = (severity: Severity) => `${elementHeader}
// Flags a dl, dt or dd element.
or {
  JsxOpeningElement(name=$name),
  JsxSelfClosingElement(name=$name)
} where {
  $name <: r"^d[ltd]$",
  ${diagnostic('$name', descriptionListMessage, severity)}
}
`;

const timelineMarkerMessage =
  'Hand-drawn status marker. Use TimelineMarker from @vendure-io/ui/components/molecules/timeline or StatusBadge from @vendure-io/ui/components/molecules/status-badge, with a state-dictionary tone.';

const timelineMarkerGrit = (severity: Severity) =>
  classNameGrit(
    `// Flags a className that holds rounded-full, a size- or h- of 2 to 7 and a tone
// bg- or border- class, in one string or across the strings of a cn() call.
// A heuristic with the odd false positive.`,
    '^[a-zA-Z][a-zA-Z0-9.]*$',
    [roundedFull, smallMarkerSize, toneFill],
    timelineMarkerMessage,
    severity,
  );

const spinnerMessage =
  'Use Spinner from @vendure-io/ui/components/atoms/spinner, or LoadingState from @vendure-io/ui/components/molecules/state-views/loading-state for a loading region. Do not spin an icon or a border with animate-spin.';
const kbdMessage = 'Use Kbd or KbdGroup from @vendure-io/ui/components/atoms/kbd, not a raw <kbd>.';

const spinnerOrKbdGrit = (severity: Severity) => `${elementHeader}
// Flags animate-spin in a className, with or without a variant, and a raw kbd.
or {
  JsxOpeningElement(name=$name, attributes=$attributes),
  JsxSelfClosingElement(name=$name, attributes=$attributes)
} where {
  or {
    $name <: r"^kbd$" where {
      ${diagnostic('$name', kbdMessage, severity)}
    },
    $attributes <: some JsxAttribute(name=$attribute) as $className where {
      $attribute <: r"^className$",
      ${classStringMatches(animateSpin)}
      ${diagnostic('$className', spinnerMessage, severity)}
    }
  }
}
`;

const avatarMessage =
  'Do not round an avatar by hand. Avatar from @vendure-io/ui/components/atoms/avatar is round for a person; use shape=\\"square\\" for an account or a channel.';

const avatarGrit = (severity: Severity) =>
  classNameGrit(
    '// Flags a rounded-* class on Avatar, AvatarImage or AvatarFallback.',
    '^Avatar(?:Fallback|Image)?$',
    [anyRounded],
    avatarMessage,
    severity,
  );

const commandInPopoverMessage =
  'Use Combobox from @vendure-io/ui/components/atoms/combobox for a search picker. Do not put a Command list in a PopoverContent.';

const commandInPopoverGrit = (severity: Severity) => `${elementHeader}
// Flags the first Command or CommandList inside a PopoverContent. A Command
// palette in a Dialog, and a Command list outside a PopoverContent, are not
// flagged.
\`<PopoverContent $props>$body</PopoverContent>\` where {
  $body <: contains or {
    \`<Command $_>$_</Command>\`,
    \`<CommandList $_>$_</CommandList>\`
  } as $command,
  ${diagnostic('$command', commandInPopoverMessage, severity)}
}
`;

const nativeTitleMessage =
  'Use Tooltip from @vendure-io/ui/components/atoms/tooltip, or RelativeTime from @vendure-io/ui/components/molecules/relative-time for a time. Do not use a native title for a hover hint.';
const buttonTitleMessage =
  'Button passes title to the native button. An icon-only Button takes aria-label plus Tooltip from @vendure-io/ui/components/atoms/tooltip; a Button with visible text drops the title.';

const nativeTitleGrit = (severity: Severity) => `${elementHeader}
// Flags title on a lower-case tag, which passes it to the DOM, and on Button,
// which passes it to the native button. Other components take title as a
// prop. iframe and abbr keep title.
or {
  JsxOpeningElement(name=$name, attributes=$attributes),
  JsxSelfClosingElement(name=$name, attributes=$attributes)
} where {
  $attributes <: some JsxAttribute(name=$attribute) as $title where { $attribute <: r"^title$" },
  or {
    $name <: r"^Button$" where {
      ${diagnostic('$title', buttonTitleMessage, severity)}
    },
    and {
      $name <: r"^[a-z][a-zA-Z0-9-]*$",
      not $name <: r"^(?:iframe|abbr)$",
      ${diagnostic('$title', nativeTitleMessage, severity)}
    }
  }
}
`;

const dialogWidthMessage =
  'Set the width with the size prop of DialogContent (@vendure-io/ui/components/atoms/dialog: default, lg, xl, full) or SheetContent (@vendure-io/ui/components/atoms/sheet: default, xl), not a w-*, min-w-* or max-w-* class.';

const dialogWidthGrit = (severity: Severity) =>
  classNameGrit(
    '// Flags a w-*, min-w-* or max-w-* class on DialogContent or SheetContent.',
    '^(?:DialogContent|SheetContent)$',
    [widthClass],
    dialogWidthMessage,
    severity,
  );

for (const severity of ['error', 'warn'] as const) {
  const suffix = severity === 'warn' ? '-warn' : '';
  const write = (rule: string, content: string) =>
    Bun.write(resolve(biomeDir, `${rule}${suffix}.grit`), content);
  await write('no-raw-colors', gritFile(forbiddenColor, colorMessage, colorHeader, severity));
  await write(
    'no-raw-font-sizes',
    gritFile(forbiddenFontSize, fontSizeMessage, fontSizeHeader, severity),
  );
  await write(
    'no-raw-radius',
    gritFile(forbiddenRadius, radiusMessage, radiusHeader, severity, radiusStyleKey),
  );
  await write(
    'no-raw-shadow',
    gritFile(forbiddenShadow, shadowMessage, shadowHeader, severity, shadowStyleKey),
  );
  await write(
    'no-raw-spacing',
    gritFile(forbiddenSpacing, spacingMessage, spacingHeader, severity, spacingStyleKey, true),
  );
  await write(
    'no-raw-font',
    gritFile(forbiddenFont, fontMessage, fontHeader, severity, fontStyleKey, true),
  );
  await write('no-hand-built-description-list', descriptionListGrit(severity));
  await write('no-hand-drawn-timeline-marker', timelineMarkerGrit(severity));
  await write('no-hand-drawn-spinner-or-kbd', spinnerOrKbdGrit(severity));
  await write('no-hand-rounded-avatar', avatarGrit(severity));
  await write('no-command-in-popover', commandInPopoverGrit(severity));
  await write('no-native-title', nativeTitleGrit(severity));
  await write('no-dialog-width-class', dialogWidthGrit(severity));
}
