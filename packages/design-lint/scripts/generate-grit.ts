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
  avatarElement,
  classNameProp,
  classStart,
  fontStyleKey,
  forbiddenColor,
  keywordStyleValue,
  layoutClass,
  layoutMessage,
  layoutPrimitives,
  type NativeControlPart,
  nativeControls,
  observerCall,
  observerProp,
  offScaleRadius,
  offScaleShadow,
  oversizedFontSize,
  radiusStyleKey,
  roundedFull,
  shadowStyleKey,
  smallMarkerSize,
  spacingStyleKey,
  spacingStyleValue,
  toneFill,
  widthClass,
  zeroStyleValue,
} from '../eslint/pattern-parts.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const biomeDir = resolve(__dirname, '../biome');

// A Biome regex must match the whole text of a node, line breaks included, and
// has no lookaround. A double quote in a pattern ends the GritQL regex literal.
const anywhere = (pattern: string, flags = 's') =>
  `(?${flags}).*${pattern.replaceAll('"', '\\"')}.*`;

const colorClassPattern = anywhere(forbiddenColor, 'is');

const colorMessage =
  'Use a semantic Vendure color slot. Raw colors belong only in theme definitions.';

const colorHeader = `// Flags a generic Tailwind ramp utility or variable, a hex color and a color
// function. The hash of a URL (/docs/#feed) is not a color. A purely decimal 3/4-digit
// run (e.g. a GitHub issue ref like \`(#2608)\`) is not treated as a #RGB(A)
// color. A purely decimal 6/8-digit run is a color, except after a letter and a
// space (e.g. \`Order #100234\`). Mirrors eslint/index.js.`;

const forbiddenFontSize = anywhere(`${classStart}(?:${arbitraryFontSize}|${oversizedFontSize})`);

const fontSizeMessage =
  'Use a type role or a scale step (text-2xs to text-5xl). Arbitrary font sizes and text-6xl to text-9xl are not design-system sizes.';

const fontSizeHeader = `// Flags an arbitrary font size (text-[13px], text-[length:…], text-[clamp(…)])
// and Tailwind's text-6xl to text-9xl. A bare text-[var(--x)] is a colour to
// Tailwind and is not flagged. Mirrors eslint/index.js.`;

const forbiddenRadius = anywhere(`${classStart}(?:${arbitraryRadius}|${offScaleRadius})`);

const radiusMessage =
  'Use a radius step: rounded-none, rounded-sm, rounded-md, rounded-lg, rounded-xl, rounded-2xl, rounded-3xl or rounded-full. Arbitrary radii, rounded-xs, rounded-4xl and inline borderRadius are not design-system radii.';

const radiusHeader = `// Flags an arbitrary radius (rounded-[3px], rounded-(--x), rounded-[var(--x)]),
// Tailwind's rounded-xs and rounded-4xl on every side and corner, and an inline
// borderRadius key. rounded-[inherit] and a nested corner derived from a radius
// token (rounded-[calc(var(--radius-xl)-5px)]) are allowed. Mirrors eslint/index.js.`;

const forbiddenShadow = anywhere(`${classStart}(?:${arbitraryShadow}|${offScaleShadow})`);

const shadowMessage =
  'Use shadow-overlay, shadow-control, shadow-scrolled or shadow-none. Arbitrary shadows, the Tailwind steps shadow-2xs to shadow-2xl and shadow-inner, and inline boxShadow are not design-system shadows.';

const shadowHeader = `// Flags an arbitrary shadow (shadow-[0_1px_2px_…], shadow-(--x)), Tailwind's
// shadow-2xs to shadow-2xl and shadow-inner, and an inline boxShadow key. Shadow
// colours belong to no-raw-colors; inset-shadow-*, drop-shadow-* and
// text-shadow-* are not matched. Mirrors eslint/index.js.`;

// A literal inline style value: a number, a negative number, a string or a
// template. A value that holds a variable, a token or an expression is refused
// by literalValueExceptions. Mirrors isLiteralStyleValue in eslint/index.js.
const literalStyleNumber = '(?:-\\s*)?[0-9.][0-9a-zA-Z._]*(?:[eE][+-]?[0-9]+)?';
const fontStyleLiteral = `(?:${literalStyleNumber}|'(?:[^'\\\\]|\\\\.)*'|\\"(?:[^\\"\\\\]|\\\\.)*\\"|\`[^\`]*\`)`;
const spacingStyleLiteral = `(?:${literalStyleNumber}|['\\"\`]${spacingStyleValue.replaceAll('"', '\\"')}['\\"\`])`;
const literalValueExceptions = '(?s).*(?:var\\(|--|\\$\\{).*';
// A zero or a keyword, which both rules allow. Mirrors allowedStyleText.
const allowedStyleValue = `(?:(?:-\\s*)?(?:0+(?:\\.0*)?|\\.0+)|['\\"\`](?:${zeroStyleValue}|${keywordStyleValue})['\\"\`])`;
// The options of an IntersectionObserver. Mirrors isObserverOption.
const observerException = `,
    not $key <: within or {
      JsxAttribute() as $observer where { $observer <: r"(?s)${observerProp}\\s*=.*" },
      JsCallExpression() as $observer where { $observer <: r"(?s)${observerCall}\\s*[<(].*" }
    }`;

function gritFile(
  pattern: string,
  message: string,
  header: string,
  severity: 'error' | 'warn',
  styleKey?: string,
  styleLiteral?: string,
): string {
  const diagnostic = (span: string) =>
    `register_diagnostic(span=${span}, message="${message}", severity="${severity}")`;
  const memberValue = styleLiteral ? `\\s*:\\s*${styleLiteral}` : '\\s*:.*';
  const memberException = styleLiteral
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
    }${styleLiteral ? observerException : ''},
    ${diagnostic('$key')}
  }${
    styleLiteral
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
    $attribute <: r"(?:className|style|fill|stroke|stopColor)\\s*=\\s*(?:\\"[^\\"]*\\"|'[^']*')",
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
  },
  JsLiteralMemberName() as $literal where {
    $literal <: r"${pattern}",
    ${diagnostic('$literal')}
  }${styleKeyBranches}
}
`;
}

const forbiddenSpacing = anywhere(`${classStart}${arbitrarySpacing}`);

const spacingMessage =
  'Use a spacing step (p-2.5, gap-3, -mx-1.5) or a spacing variable (p-(--card-px)). Arbitrary padding, margin and gap values and literal inline padding, margin and gap are not design-system spacing.';

const spacingHeader = `// Flags a padding, margin, gap or space utility with a raw arbitrary value
// (p-[13px], -mx-[7px], gap-[0.3rem], ms-[-0.275rem], pe-[calc(4px+1px)]) and
// a literal inline padding, margin, gap, rowGap or columnGap. A string that is
// not a CSS value (margin: 'floor') and the options of an IntersectionObserver
// (viewport, useInView) are data and are allowed. A value built
// from a variable or a token (p-(--x), gap-[var(--x)], ps-[calc(var(--x)*2)],
// gap-[--spacing(2)]) and a computed inline value are allowed. Sizes, insets
// and grid templates are not checked. Mirrors eslint/index.js.`;

const forbiddenFont = anywhere(`${classStart}${arbitraryFont}`);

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
// itself, a string, quoted object key or template chunk in a cn() call or a
// condition. Only strings count, so an identifier such as \`className={rounded}\` does not.
const classStringMatches = (pattern: string, index = 0) =>
  `$className <: contains or { JsxString(), string(), JsLiteralMemberName(), JsTemplateChunkElement() } as $text${index} where { $text${index} <: r"(?s).*${pattern}.*" },`;

// The className attribute of the named elements, reported once when its
// strings (every string of a cn() call included) match every pattern, each in
// any of them.
function classNameGrit(
  header: string,
  elements: string,
  patterns: string[],
  message: string,
  severity: Severity,
  prop = '^className$',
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
    $attribute <: r"${prop}",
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
    '^[a-zA-Z][a-zA-Z0-9.-]*$',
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

// No double quotes in a message: Biome garbles the text after an escaped quote.
const avatarMessage =
  'Do not round an avatar by hand. Avatar from @vendure-io/ui/components/atoms/avatar is round for a person; set the shape prop to square for an account or a channel.';

const avatarGrit = (severity: Severity) =>
  classNameGrit(
    `// Flags a rounded-* class on Avatar, AvatarImage or AvatarFallback, and on a
// wrapper named after one, in className or a prop such as fallbackClassName.`,
    avatarElement,
    [anyRounded],
    avatarMessage,
    severity,
    classNameProp,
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
    \`<CommandList $_>$_</CommandList>\`,
    \`<Command $_ />\`,
    \`<CommandList $_ />\`
  } as $command,
  ${diagnostic('$command', commandInPopoverMessage, severity)}
}
`;

const nativeTitleMessage =
  'Use Tooltip from @vendure-io/ui/components/atoms/tooltip, or RelativeTime from @vendure-io/ui/components/molecules/relative-time for a time. Do not use a native title for a hover hint.';
const buttonTitleMessage =
  'Button passes title to the native button. An icon-only Button takes aria-label plus Tooltip from @vendure-io/ui/components/atoms/tooltip; a Button with visible text drops the title.';

const nativeTitleGrit = (severity: Severity) => `${elementHeader}
// Flags title on a lower-case tag, which passes it to the DOM, on Button, which
// passes it to the native button, and on the Link of a router, which passes it
// to its anchor. Other components take title as a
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
      $name <: r"^(?:[a-z][a-zA-Z0-9-]*|Link)$",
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

// Whitespace, parentheses and comments around the string in an expression.
const expressionGap = '(?:[\\s()]|/\\*[^*]*\\*+(?:[^/*][^*]*\\*+)*/|//[^\\n]*\\n)*';
// The text of an attribute with a static string value, in any letter case. GritQL
// cannot select the value of an attribute. Mirrors staticString in eslint/index.js.
const staticAttribute = (attribute: string, value: string) =>
  `${attribute}\\s*=\\s*(?:['\\"](?i:${value})['\\"]|\\{${expressionGap}['\\"\`](?i:${value})['\\"\`]${expressionGap}\\})`;

const nativeControlPart = (
  { element, attribute, value, message }: NativeControlPart,
  severity: Severity,
) =>
  attribute
    ? `$name <: r"${element}" where {
      $attributes <: some JsxAttribute(name=$attribute) as $native where {
        ${value ? `$native <: r"${staticAttribute(attribute, value)}"` : `$attribute <: r"^${attribute}$"`}
      },
      ${diagnostic('$native', message, severity)}
    }`
    : `$name <: r"${element}" where {
      ${diagnostic('$name', message, severity)}
    }`;

// The rules of the nativeControls table in eslint/pattern-parts.js.
const nativeControlGrit = (parts: NativeControlPart[], severity: Severity) => `${elementHeader}
// Flags a native element, or an attribute that selects a native control. A
// dynamic attribute value and a role are not flagged.
or {
  JsxOpeningElement(name=$name, attributes=$attributes),
  JsxSelfClosingElement(name=$name, attributes=$attributes)
} where {
  or {
    ${parts.map((part) => nativeControlPart(part, severity)).join(',\n    ')}
  }
}
`;

// Biome matches a regex against the whole text of the attribute, like the ESLint rule.
const gritRegex = (pattern: string) => `r"${pattern.replaceAll('"', '\\"')}"`;

// The rules of the layoutPrimitives table in eslint/pattern-parts.js. The message
// is a snippet, in backticks: only a snippet can hold a variable.
const layoutGrit = (primitive: (typeof layoutPrimitives)[string], severity: Severity) => {
  const props = primitive.props.map(
    ({ name, options, fallback }) => `or {
    ${options
      .map(
        ({ token, text }) =>
          `and { $only <: ${gritRegex(layoutClass(token))}, $${name} = "${text}" }`,
      )
      .join(',\n    ')},
    $${name} = "${fallback}"
  }`,
  );
  const conditions = [
    '$name <: r"^div$"',
    '$attributes <: [JsxAttribute() as $only]',
    `$only <: ${gritRegex(primitive.attribute)}`,
    `not $only <: ${gritRegex(primitive.repeated)}`,
    ...primitive.required.map((pattern) => `$only <: ${gritRegex(pattern)}`),
    ...props,
    `register_diagnostic(span=$only, message=\`${layoutMessage(primitive, (name) => `$${name}`)}\`, severity="${severity}")`,
  ];
  return `${elementHeader}
// Suggests ${primitive.component} for a div with children whose only attribute is a static
// className, when each class has an equal in the props of ${primitive.component}. Another
// class, a variant, a step off the scale or two classes of one kind ends the match.
JsxOpeningElement(name=$name, attributes=$attributes) where {
  ${conditions.join(',\n  ')}
}
`;
};

for (const severity of ['error', 'warn'] as const) {
  const suffix = severity === 'warn' ? '-warn' : '';
  const write = (rule: string, content: string) =>
    Bun.write(resolve(biomeDir, `${rule}${suffix}.grit`), content);
  await write('no-raw-colors', gritFile(colorClassPattern, colorMessage, colorHeader, severity));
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
    gritFile(
      forbiddenSpacing,
      spacingMessage,
      spacingHeader,
      severity,
      spacingStyleKey,
      spacingStyleLiteral,
    ),
  );
  await write(
    'no-raw-font',
    gritFile(forbiddenFont, fontMessage, fontHeader, severity, fontStyleKey, fontStyleLiteral),
  );
  await write('no-hand-built-description-list', descriptionListGrit(severity));
  await write('no-hand-drawn-timeline-marker', timelineMarkerGrit(severity));
  await write('no-hand-drawn-spinner-or-kbd', spinnerOrKbdGrit(severity));
  await write('no-hand-rounded-avatar', avatarGrit(severity));
  await write('no-command-in-popover', commandInPopoverGrit(severity));
  await write('no-native-title', nativeTitleGrit(severity));
  await write('no-dialog-width-class', dialogWidthGrit(severity));
  for (const [rule, { parts }] of Object.entries(nativeControls)) {
    await write(rule, nativeControlGrit(parts, severity));
  }
  for (const [rule, primitive] of Object.entries(layoutPrimitives)) {
    await write(rule, layoutGrit(primitive, severity));
  }
}
