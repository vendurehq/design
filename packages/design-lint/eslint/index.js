import {
  arbitraryFontSize,
  arbitraryRadius,
  arbitraryShadow,
  classStart,
  colorFunctionNames,
  offScaleRadius,
  offScaleShadow,
  opacitySuffix,
  oversizedFontSize,
  radiusStyleKey,
  rampNames,
  rampSteps,
  shadowStyleKey,
  utilityPrefixes,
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

/**
 * A rule that flags off-scale utilities in class strings and the inline style
 * keys that bypass the scale, such as `style={{ borderRadius: 3 }}`.
 * @param {{ description: string; message: string; classPattern: RegExp; styleKey: RegExp }} options
 * @returns {import('eslint').Rule.RuleModule}
 */
function scaleRule({ description, message, classPattern, styleKey }) {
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
          if (name !== null && styleKey.test(name)) {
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

const plugin = {
  meta: {
    name: '@vendure-io/design-lint',
  },
  rules: {
    'no-raw-colors': noRawColors,
    'no-raw-font-sizes': noRawFontSizes,
    'no-raw-radius': noRawRadius,
    'no-raw-shadow': noRawShadow,
  },
  configs: {},
};

plugin.configs.recommended = [
  {
    name: '@vendure-io/design-lint/recommended',
    plugins: {
      '@vendure-io/design': plugin,
    },
    rules: {
      '@vendure-io/design/no-raw-colors': 'error',
      '@vendure-io/design/no-raw-font-sizes': 'error',
      '@vendure-io/design/no-raw-radius': 'error',
      '@vendure-io/design/no-raw-shadow': 'error',
    },
  },
];

export default plugin;
export { noRawColors, noRawFontSizes, noRawRadius, noRawShadow };
