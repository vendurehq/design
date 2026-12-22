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
} from './pattern-parts.js';

const rampUtilityPattern = new RegExp(
  `(?:^|[\\s:!])${utilityPrefixes}-${rampNames}-${rampSteps}${opacitySuffix}!?(?=\\s|$)`,
  'i',
);
const namedUtilityPattern = new RegExp(
  `(?:^|[\\s:!])${utilityPrefixes}-(?:black|white)${opacitySuffix}!?(?=\\s|$)`,
  'i',
);
const rampVariablePattern = new RegExp(
  `var\\(\\s*--(?:color-)?${rampNames}-${rampSteps}\\s*\\)`,
  'i',
);
// The 3/4-digit branch requires at least one a-f letter so that pure-decimal
// runs (e.g. GitHub issue refs like `(#2608)`) are not treated as #RGB(A) colors.
// The 6/8-digit branches also match pure-decimal runs (e.g. `#112233`), except
// after a letter and a space, where the run is a reference like `Order #100234`.
// `_` counts as a boundary because Tailwind arbitrary values use it for spaces.
const hexPattern =
  /(?:^|[\s:,([_])#(?:(?=[0-9a-f]*[a-f])[0-9a-f]{3,4}|(?:(?=[0-9a-f]*[a-f])|(?<![a-z] #))(?:[0-9a-f]{6}|[0-9a-f]{8}))(?![0-9a-f])/i;
const colorFunctionPattern = new RegExp(`(?<![a-z0-9])${colorFunctionNames}\\(`, 'i');

/** @typedef {import('estree').Node | { type: 'JSXAttribute'; name: { type: 'JSXIdentifier'; name: string } | { type: 'JSXNamespacedName' } }} ParentNode */

/**
 * @param {string} value
 * @returns {'ramp-utility' | 'ramp-variable' | 'literal-color' | null}
 */
function findForbiddenColor(value) {
  if (rampUtilityPattern.test(value) || namedUtilityPattern.test(value)) {
    return 'ramp-utility';
  }
  if (rampVariablePattern.test(value)) {
    return 'ramp-variable';
  }
  if (hexPattern.test(value) || colorFunctionPattern.test(value)) {
    return 'literal-color';
  }
  return null;
}

// Only className, style and the SVG paint attributes (fill, stroke, stopColor)
// carry styling values; every other attribute (href, title, aria-*, data-*, …)
// holds prose or identifiers and is exempt, mirroring the Biome plugin's allowlist.
const styleJsxAttributes = new Set(['className', 'style', 'fill', 'stroke', 'stopColor']);

/** @param {import('estree').Node & { parent?: ParentNode }} node */
function isNonStyleJsxAttribute(node) {
  const parent = node.parent;
  if (!parent || parent.type !== 'JSXAttribute') {
    return false;
  }
  const name = parent.name;
  return name.type !== 'JSXIdentifier' || !styleJsxAttributes.has(name.name);
}

/** @type {import('eslint').Rule.RuleModule} */
const noRawColors = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require semantic Vendure color slots in component code.',
    },
    schema: [],
    messages: {
      rawColor:
        'Use a semantic Vendure color slot. Raw ramp utilities, literal colors, and ramp variables belong only in theme definitions.',
    },
  },
  /** @param {import('eslint').Rule.RuleContext} context */
  create(context) {
    /** @param {import('estree').Literal & { parent?: ParentNode }} node */
    function checkLiteral(node) {
      if (typeof node.value !== 'string' || isNonStyleJsxAttribute(node)) {
        return;
      }
      if (findForbiddenColor(node.value)) {
        context.report({ node, messageId: 'rawColor' });
      }
    }

    /** @param {import('estree').TemplateElement} node */
    function checkTemplate(node) {
      if (findForbiddenColor(node.value.raw)) {
        context.report({ node, messageId: 'rawColor' });
      }
    }

    return {
      Literal: checkLiteral,
      TemplateElement: checkTemplate,
    };
  },
};

const fontSizePattern = new RegExp(`${classStart}(?:${arbitraryFontSize}|${oversizedFontSize})`);

/** @type {import('eslint').Rule.RuleModule} */
const noRawFontSizes = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require font sizes from the Vendure type scale in component code.',
    },
    schema: [],
    messages: {
      rawFontSize:
        'Use a type role or a scale step (text-2xs to text-5xl). Arbitrary font sizes and text-6xl to text-9xl are not design-system sizes.',
    },
  },
  /** @param {import('eslint').Rule.RuleContext} context */
  create(context) {
    /** @param {import('estree').Literal & { parent?: ParentNode }} node */
    function checkLiteral(node) {
      if (typeof node.value !== 'string' || isNonStyleJsxAttribute(node)) {
        return;
      }
      if (fontSizePattern.test(node.value)) {
        context.report({ node, messageId: 'rawFontSize' });
      }
    }

    /** @param {import('estree').TemplateElement} node */
    function checkTemplate(node) {
      if (fontSizePattern.test(node.value.raw)) {
        context.report({ node, messageId: 'rawFontSize' });
      }
    }

    return {
      Literal: checkLiteral,
      TemplateElement: checkTemplate,
    };
  },
};

const allowedStyleText = new RegExp(`^(?:${zeroStyleValue}|${keywordStyleValue})$`);

/**
 * Whether an inline style value is a raw literal: a number, a negative number,
 * a string or a template without an expression. A zero, a keyword (`auto`,
 * `normal`, `inherit`…) and a string that holds a CSS variable or a token
 * (`var(--x)`, `--spacing(2)`) are not.
 * @param {import('estree').Node} value
 */
function isLiteralStyleValue(value) {
  /** @param {string} text */
  const raw = (text) => !/var\(|--/.test(text) && !allowedStyleText.test(text);
  if (value.type === 'Literal') {
    return (
      (typeof value.value === 'number' && value.value !== 0) ||
      (typeof value.value === 'string' && raw(value.value))
    );
  }
  if (value.type === 'UnaryExpression') {
    return (
      value.operator === '-' &&
      value.argument.type === 'Literal' &&
      typeof value.argument.value === 'number' &&
      value.argument.value !== 0
    );
  }
  if (value.type === 'TemplateLiteral') {
    return value.expressions.length === 0 && raw(value.quasis[0]?.value.raw ?? '');
  }
  return false;
}

/**
 * A rule that flags off-scale utilities in class strings and the inline style
 * keys that bypass the scale, such as `style={{ borderRadius: 3 }}`. With
 * `literalValuesOnly`, a style key counts only when its value is a literal, so
 * a computed value (`{ padding: gutter }`) is allowed.
 * @param {{ description: string; message: string; classPattern: RegExp; styleKey: RegExp; literalValuesOnly?: boolean }} options
 * @returns {import('eslint').Rule.RuleModule}
 */
function scaleRule({ description, message, classPattern, styleKey, literalValuesOnly = false }) {
  return {
    meta: {
      type: 'problem',
      docs: { description },
      schema: [],
      messages: { offScale: message },
    },
    create(context) {
      return {
        /** @param {import('estree').Literal & { parent?: ParentNode }} node */
        Literal(node) {
          if (typeof node.value !== 'string' || isNonStyleJsxAttribute(node)) {
            return;
          }
          if (classPattern.test(node.value)) {
            context.report({ node, messageId: 'offScale' });
          }
        },
        /** @param {import('estree').TemplateElement} node */
        TemplateElement(node) {
          if (classPattern.test(node.value.raw)) {
            context.report({ node, messageId: 'offScale' });
          }
        },
        // Object literal keys only: a destructuring pattern or a member read
        // such as `style.boxShadow` sets no style.
        /** @param {import('estree').Property & { parent?: import('estree').Node }} node */
        Property(node) {
          if (
            node.computed ||
            node.kind !== 'init' ||
            node.method ||
            node.parent?.type !== 'ObjectExpression'
          ) {
            return;
          }
          const key = node.key;
          const name =
            key.type === 'Identifier'
              ? key.name
              : key.type === 'Literal' && typeof key.value === 'string'
                ? key.value
                : null;
          if (
            name !== null &&
            styleKey.test(name) &&
            (!literalValuesOnly || isLiteralStyleValue(node.value))
          ) {
            context.report({ node: key, messageId: 'offScale' });
          }
        },
      };
    },
  };
}

const noRawRadius = scaleRule({
  description: 'Require corner radii from the Vendure radius scale in component code.',
  message:
    'Use a radius step: rounded-none, rounded-sm, rounded-md, rounded-lg, rounded-xl, rounded-2xl, rounded-3xl or rounded-full. Arbitrary radii, rounded-xs, rounded-4xl and inline borderRadius are not design-system radii.',
  classPattern: new RegExp(`${classStart}(?:${arbitraryRadius}|${offScaleRadius})`),
  styleKey: new RegExp(`^${radiusStyleKey}$`),
});

const noRawShadow = scaleRule({
  description: 'Require the named Vendure shadows in component code.',
  message:
    'Use shadow-overlay, shadow-control, shadow-scrolled or shadow-none. Arbitrary shadows, the Tailwind steps shadow-2xs to shadow-2xl and shadow-inner, and inline boxShadow are not design-system shadows.',
  classPattern: new RegExp(`${classStart}(?:${arbitraryShadow}|${offScaleShadow})`),
  styleKey: new RegExp(`^${shadowStyleKey}$`),
});

const noRawSpacing = scaleRule({
  description: 'Require padding, margin and gap from the Vendure spacing scale in component code.',
  message:
    'Use a spacing step (p-2.5, gap-3, -mx-1.5) or a spacing variable (p-(--card-px)). Arbitrary padding, margin and gap values and literal inline padding, margin and gap are not design-system spacing.',
  classPattern: new RegExp(`${classStart}${arbitrarySpacing}`),
  styleKey: new RegExp(`^${spacingStyleKey}$`),
  literalValuesOnly: true,
});

const noRawFont = scaleRule({
  description:
    'Require font families, weights, line heights and letter spacing from the Vendure type tokens in component code.',
  message:
    'Use a type role, or a font family, weight, leading or tracking token (font-mono, font-medium, leading-5, tracking-tight). Arbitrary font, leading and tracking values and literal inline fontFamily, fontWeight, lineHeight and letterSpacing are not design-system type.',
  classPattern: new RegExp(`${classStart}${arbitraryFont}`),
  styleKey: new RegExp(`^${fontStyleKey}$`),
  literalValuesOnly: true,
});

/**
 * The name of a JSX element, or null for a member (`motion.div`) or a
 * namespaced name (`svg:title`).
 * @param {any} name
 * @returns {string | null}
 */
function jsxName(name) {
  return name?.type === 'JSXIdentifier' ? name.name : null;
}

/**
 * An attribute of a JSX opening element, by name.
 * @param {any} element
 * @param {string} name
 */
function jsxAttribute(element, name) {
  return element.attributes.find(
    (/** @type {any} */ attribute) =>
      attribute.type === 'JSXAttribute' && jsxName(attribute.name) === name,
  );
}

/**
 * Every string an attribute value holds, at any depth: the value itself, the
 * arguments of a cn() call, both sides of a condition, template chunks.
 * @param {any} node
 * @param {string[]} strings
 * @returns {string[]}
 */
function attributeStrings(node, strings = []) {
  if (!node || typeof node.type !== 'string') {
    return strings;
  }
  if (node.type === 'Literal' && typeof node.value === 'string') {
    strings.push(node.value);
  } else if (node.type === 'TemplateElement') {
    strings.push(node.value.raw);
  }
  for (const [key, child] of Object.entries(node)) {
    if (key === 'parent') {
      continue;
    }
    for (const item of Array.isArray(child) ? child : [child]) {
      if (item && typeof item === 'object') {
        attributeStrings(item, strings);
      }
    }
  }
  return strings;
}

/**
 * A rule that reports a JSX element once.
 * @param {{ description: string; messages: Record<string, string>; check: (element: any) => { messageId: string; node: any } | null | undefined }} options
 * @returns {import('eslint').Rule.RuleModule}
 */
function elementRule({ description, messages, check }) {
  return {
    meta: { type: 'problem', docs: { description }, schema: [], messages },
    create(context) {
      return {
        /** @param {any} element */
        JSXOpeningElement(element) {
          const problem = check(element);
          if (problem) {
            context.report(problem);
          }
        },
      };
    },
  };
}

/**
 * A rule that reports the className of the named elements once when one of
 * its strings matches `pattern`.
 * @param {{ description: string; message: string; elements: RegExp; pattern: RegExp }} options
 */
function classNameRule({ description, message, elements, pattern }) {
  return elementRule({
    description,
    messages: { handBuilt: message },
    check(element) {
      const name = jsxName(element.name);
      const className = name !== null && elements.test(name) && jsxAttribute(element, 'className');
      if (className && attributeStrings(className.value).some((text) => pattern.test(text))) {
        return { messageId: 'handBuilt', node: className };
      }
      return null;
    },
  });
}

const noHandBuiltDescriptionList = elementRule({
  description: 'Require DescriptionList instead of a hand-built dl, dt or dd.',
  messages: {
    handBuilt:
      'Use DescriptionList, DescriptionItem or DescriptionListItem from @vendure-io/ui/components/molecules/description-list, not a hand-built dl, dt or dd.',
  },
  check(element) {
    const name = jsxName(element.name);
    return name !== null && /^d[ltd]$/.test(name)
      ? { messageId: 'handBuilt', node: element.name }
      : null;
  },
});

const markerPatterns = [roundedFull, smallMarkerSize, toneFill].map((part) => new RegExp(part));

// The three classes may sit in different strings of one className (the
// arguments of a cn() call), so the strings are read together.
const noHandDrawnTimelineMarker = elementRule({
  description: 'Require TimelineMarker or StatusBadge instead of a hand-drawn status marker.',
  messages: {
    handDrawn:
      'Hand-drawn status marker. Use TimelineMarker from @vendure-io/ui/components/molecules/timeline or StatusBadge from @vendure-io/ui/components/molecules/status-badge, with a state-dictionary tone.',
  },
  check(element) {
    const className = jsxAttribute(element, 'className');
    const text = className ? attributeStrings(className.value).join(' ') : '';
    return className && markerPatterns.every((pattern) => pattern.test(text))
      ? { messageId: 'handDrawn', node: className }
      : null;
  },
});

const spinPattern = new RegExp(animateSpin);

const noHandDrawnSpinnerOrKbd = elementRule({
  description: 'Require Spinner and Kbd instead of animate-spin and a raw kbd.',
  messages: {
    spinner:
      'Use Spinner from @vendure-io/ui/components/atoms/spinner, or LoadingState from @vendure-io/ui/components/molecules/state-views/loading-state for a loading region. Do not spin an icon or a border with animate-spin.',
    kbd: 'Use Kbd or KbdGroup from @vendure-io/ui/components/atoms/kbd, not a raw <kbd>.',
  },
  check(element) {
    if (jsxName(element.name) === 'kbd') {
      return { messageId: 'kbd', node: element.name };
    }
    const className = jsxAttribute(element, 'className');
    return className && attributeStrings(className.value).some((text) => spinPattern.test(text))
      ? { messageId: 'spinner', node: className }
      : null;
  },
});

const noHandRoundedAvatar = classNameRule({
  description: 'Require the Avatar shape instead of a rounded class on an avatar.',
  message:
    'Do not round an avatar by hand. Avatar from @vendure-io/ui/components/atoms/avatar is round for a person; use shape="square" for an account or a channel.',
  elements: /^Avatar(?:Fallback|Image)?$/,
  pattern: new RegExp(anyRounded),
});

const noDialogWidthClass = classNameRule({
  description: 'Require the size prop instead of a width class on a dialog or sheet.',
  message:
    'Set the width with the size prop of DialogContent (@vendure-io/ui/components/atoms/dialog: default, lg, xl, full) or SheetContent (@vendure-io/ui/components/atoms/sheet: default, xl), not a w-*, min-w-* or max-w-* class.',
  elements: /^(?:DialogContent|SheetContent)$/,
  pattern: new RegExp(widthClass),
});

/**
 * The first Command or CommandList inside a JSX element, depth first.
 * @param {any} node
 * @returns {any}
 */
function findCommand(node) {
  for (const child of node.children ?? []) {
    if (child.type !== 'JSXElement') {
      continue;
    }
    const name = jsxName(child.openingElement.name);
    if (name === 'Command' || name === 'CommandList') {
      return child.openingElement;
    }
    const nested = findCommand(child);
    if (nested) {
      return nested;
    }
  }
  return null;
}

const noCommandInPopover = elementRule({
  description: 'Require Combobox instead of a Command list in a PopoverContent.',
  messages: {
    commandInPopover:
      'Use Combobox from @vendure-io/ui/components/atoms/combobox for a search picker. Do not put a Command list in a PopoverContent.',
  },
  check(element) {
    if (jsxName(element.name) !== 'PopoverContent' || !element.parent) {
      return null;
    }
    const command = findCommand(element.parent);
    return command ? { messageId: 'commandInPopover', node: command } : null;
  },
});

// Lower-case tags pass title to the DOM; so does Button, to the native button.
// Other components (PageHeader, Card…) take title as a prop. iframe and abbr
// keep title, where it names the frame or expands the abbreviation.
const noNativeTitle = elementRule({
  description: 'Require Tooltip instead of a native title.',
  messages: {
    nativeTitle:
      'Use Tooltip from @vendure-io/ui/components/atoms/tooltip, or RelativeTime from @vendure-io/ui/components/molecules/relative-time for a time. Do not use a native title for a hover hint.',
    buttonTitle:
      'Button passes title to the native button. An icon-only Button takes aria-label plus Tooltip from @vendure-io/ui/components/atoms/tooltip; a Button with visible text drops the title.',
  },
  check(element) {
    const name = jsxName(element.name);
    const title = jsxAttribute(element, 'title');
    if (name === null || !title) {
      return null;
    }
    if (name === 'Button') {
      return { messageId: 'buttonTitle', node: title };
    }
    return /^[a-z]/.test(name) && name !== 'iframe' && name !== 'abbr'
      ? { messageId: 'nativeTitle', node: title }
      : null;
  },
});

// The recommended config refers to the plugin. Fill it after the plugin exists.
/** @type {import('eslint').Linter.Config[]} */
const recommended = [];

const plugin = {
  meta: {
    name: '@vendure-io/design-lint',
  },
  rules: {
    'no-raw-colors': noRawColors,
    'no-raw-font-sizes': noRawFontSizes,
    'no-raw-radius': noRawRadius,
    'no-raw-shadow': noRawShadow,
    'no-raw-spacing': noRawSpacing,
    'no-raw-font': noRawFont,
    'no-hand-built-description-list': noHandBuiltDescriptionList,
    'no-hand-drawn-timeline-marker': noHandDrawnTimelineMarker,
    'no-hand-drawn-spinner-or-kbd': noHandDrawnSpinnerOrKbd,
    'no-hand-rounded-avatar': noHandRoundedAvatar,
    'no-command-in-popover': noCommandInPopover,
    'no-native-title': noNativeTitle,
    'no-dialog-width-class': noDialogWidthClass,
  },
  // TypeScript 7 cannot name the inferred type of `recommended` in declarations.
  configs: /** @type {{ recommended: import('eslint').Linter.Config[] }} */ ({ recommended }),
};

recommended.push({
  name: '@vendure-io/design-lint/recommended',
  plugins: {
    '@vendure-io/design': plugin,
  },
  rules: {
    '@vendure-io/design/no-raw-colors': 'error',
    '@vendure-io/design/no-raw-font-sizes': 'error',
    '@vendure-io/design/no-raw-radius': 'error',
    '@vendure-io/design/no-raw-shadow': 'error',
    '@vendure-io/design/no-raw-spacing': 'error',
    '@vendure-io/design/no-raw-font': 'error',
    '@vendure-io/design/no-hand-built-description-list': 'error',
    // A heuristic with the odd false positive, so it warns.
    '@vendure-io/design/no-hand-drawn-timeline-marker': 'warn',
    '@vendure-io/design/no-hand-drawn-spinner-or-kbd': 'error',
    '@vendure-io/design/no-hand-rounded-avatar': 'error',
    '@vendure-io/design/no-command-in-popover': 'error',
    '@vendure-io/design/no-native-title': 'error',
    '@vendure-io/design/no-dialog-width-class': 'error',
  },
});

export default plugin;
export {
  noCommandInPopover,
  noDialogWidthClass,
  noHandBuiltDescriptionList,
  noHandDrawnSpinnerOrKbd,
  noHandDrawnTimelineMarker,
  noHandRoundedAvatar,
  noNativeTitle,
  noRawColors,
  noRawFont,
  noRawFontSizes,
  noRawRadius,
  noRawShadow,
  noRawSpacing,
};
