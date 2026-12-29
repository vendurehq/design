import type { Meta, StoryObj } from '@storybook/react';
import { SparklesIcon } from 'lucide-react';
import { type ComponentProps, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { DirectionProvider } from '../src/components/atoms/direction.tsx';
import { FormatProvider } from '../src/components/molecules/format-provider.tsx';
import { expectPx } from './pixel.ts';
import {
  CodeBlock,
  CodeBlockAction,
  type PackageManager,
} from '../src/components/molecules/code-block.tsx';
import {
  STORAGE_KEY,
  setStoredPackageManager,
} from '../src/components/molecules/code-block/package-manager-storage.ts';

const CONFIG_SNIPPET = `import { VendureConfig } from '@vendure/core';

export const config: VendureConfig = {
  apiOptions: {
    port: 3000,
    adminApiPath: 'admin-api',
    shopApiPath: 'shop-api',
  },
  authOptions: {
    tokenMethod: ['bearer', 'cookie'],
  },
};`;

const meta = {
  title: 'Molecules/CodeBlock',
  component: CodeBlock,
  tags: ['autodocs'],
  args: {
    language: 'typescript',
    children: CONFIG_SNIPPET,
  },
  argTypes: {
    language: { control: 'text' },
    filename: { control: 'text' },
    hideHeader: { control: 'boolean' },
    compact: { control: 'boolean' },
    wrap: { control: 'boolean' },
    packageManagerSwitcher: { control: 'boolean' },
    children: { control: 'text' },
  },
} satisfies Meta<typeof CodeBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

// filename prop drives the header label (file icon + path). Use it when the code
// is the contents of a file the reader is meant to create or edit.
export const WithFilename: Story = {
  args: {
    filename: 'src/vendure-config.ts',
  },
};

// Filenames with a recognized extension get a brand glyph (TypeScript, React,
// JSON, YAML, Docker, ...) instead of the generic file icon. The mapping is
// built in; unknown extensions and dotfiles fall back to the generic icon.
export const FileTypeIcons: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <CodeBlock language="typescript" filename="src/vendure-config.ts">
        {'export const config: VendureConfig = { plugins: [] };'}
      </CodeBlock>
      <CodeBlock language="tsx" filename="src/components/ProductList.tsx">
        {'export function ProductList() {\n  return <ul />;\n}'}
      </CodeBlock>
      <CodeBlock language="yaml" filename="docker-compose.yml">
        {'services:\n  postgres:\n    image: postgres:16'}
      </CodeBlock>
      <CodeBlock language="dockerfile" filename="Dockerfile">
        {'FROM node:22-alpine\nWORKDIR /app'}
      </CodeBlock>
      <CodeBlock language="text" filename=".env">
        {'APP_ENV=dev'}
      </CodeBlock>
    </div>
  ),
};

// The same header, sourced from a `// filename:` directive on the first line of
// the code instead of a prop. The directive line is stripped from the rendered
// code, which is handy when the snippet is copy-pasted from a real file.
export const FilenameDirective: Story = {
  args: {
    language: 'typescript',
    children: `// filename: src/plugins/loyalty/loyalty.plugin.ts
import { PluginCommonModule, VendurePlugin } from '@vendure/core';

@VendurePlugin({
  imports: [PluginCommonModule],
})
export class LoyaltyPlugin {}`,
  },
};

// packageManagerSwitcher offers the npm, pnpm, yarn and bun versions of a shell
// block that contains npm/npx commands. They slide out of the copy button.
// Choosing one copies it, switches the shown command and stays the default for
// every block, also after a reload. Only for install/CLI instructions.
export const ShellCommand: Story = {
  args: {
    language: 'bash',
    packageManagerSwitcher: true,
    children: 'npm install @vendure/core @vendure/email-plugin',
  },
};

// The identical command without the prop: a plain shell block, no versions,
// header shows the language label. This is the correct rendering for terminal *output*
// or any command you are not asking the reader to run under their own PM.
export const PackageManagerSwitcherOff: Story = {
  args: {
    language: 'bash',
    children: 'npm install @vendure/core @vendure/email-plugin',
  },
};

// Shiki notations annotate lines without leaving the code string: highlight a
// line, mark diffs (++/--), focus (dims the rest), and highlight a word. Keep
// one intent per block. See the guidance page on notation restraint.
export const Notations: Story = {
  args: {
    language: 'typescript',
    children: `export const config: VendureConfig = { // [!code word:VendureConfig]
  apiOptions: {
    port: 3000, // [!code highlight]
    adminApiPath: 'admin-api', // [!code --]
    adminApiPath: 'admin', // [!code ++]
  },
  plugins: [
    EmailPlugin.init({ route: 'mailbox' }), // [!code focus]
  ],
};`,
  },
};

const BLANK_LINES_SNIPPET = `
import { bootstrap } from '@vendure/core';


start('server'); // [!code highlight:3]

start('worker');
${'  '}
bootstrap(config);
`;

/**
 * A blank line is as tall as a line of code: at the start, two in a row, in a
 * highlighted range, with spaces only, and at the end. Copy writes the source
 * without the annotation. A selection holds every blank line too.
 */
export const BlankLines: Story = {
  args: { children: BLANK_LINES_SNIPPET },
  beforeEach: recordClipboard,
  play: async ({ canvasElement }) => {
    // Shiki splits a line into coloured spans and takes the notation out.
    await waitFor(() => expect(canvasElement.querySelector('pre .line span')).not.toBeNull(), {
      timeout: 8000,
    });
    const lines = [...canvasElement.querySelectorAll<HTMLElement>('pre .line')];
    await expect(lines).toHaveLength(BLANK_LINES_SNIPPET.split('\n').length);
    for (const line of lines) {
      await expect(line.getBoundingClientRect().height).toBe(
        lines[1]?.getBoundingClientRect().height,
      );
    }
    await expect(lines.map((line) => line.classList.contains('highlighted'))).toEqual(
      lines.map((_, index) => index >= 4 && index <= 6),
    );

    const selection = getSelection() as Selection;
    selection.selectAllChildren(canvasElement.querySelector('pre code') as HTMLElement);
    const selected = selection.toString();
    selection.removeAllRanges();
    await expect(selected).toBe(BLANK_LINES_SNIPPET.replace('// [!code highlight:3]', ''));

    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Copy code' }));
    await waitFor(() =>
      expect(lastWrite()).toBe(BLANK_LINES_SNIPPET.replace(' // [!code highlight:3]', '')),
    );
  },
};

// Blocks over 40 lines collapse to 300px behind a "Show N more lines" expander,
// so a long file never dominates the page. Copy still takes the whole snippet.
export const Collapsible: Story = {
  args: {
    language: 'typescript',
    filename: 'src/plugins/loyalty/loyalty.plugin.ts',
    children: `import {
  Ctx,
  PluginCommonModule,
  RequestContext,
  Transaction,
  VendurePlugin,
} from '@vendure/core';
import gql from 'graphql-tag';

import { LoyaltyService } from './services/loyalty.service';
import { LoyaltyAccount } from './entities/loyalty-account.entity';
import { LOYALTY_PLUGIN_OPTIONS } from './constants';
import type { LoyaltyPluginOptions } from './types';

const schema = gql\`
  type LoyaltyAccount {
    id: ID!
    points: Int!
  }

  extend type Query {
    loyaltyAccount: LoyaltyAccount
  }

  extend type Mutation {
    redeemPoints(points: Int!): LoyaltyAccount!
  }
\`;

@VendurePlugin({
  imports: [PluginCommonModule],
  entities: [LoyaltyAccount],
  providers: [
    LoyaltyService,
    {
      provide: LOYALTY_PLUGIN_OPTIONS,
      useFactory: () => LoyaltyPlugin.options,
    },
  ],
  shopApiExtensions: {
    schema,
    resolvers: [],
  },
  compatibility: '^3.0.0',
})
export class LoyaltyPlugin {
  static options: LoyaltyPluginOptions;

  static init(options: LoyaltyPluginOptions) {
    this.options = options;
    return LoyaltyPlugin;
  }
}`,
  },
};

// The actions slot renders extra toolbar controls before the built-in copy
// button. Use CodeBlockAction (a tooltip icon button) for app-specific actions:
// this is where a docs app hangs its "Ask AI" button. The DS ships only Copy.
export const WithActions: Story = {
  args: {
    language: 'bash',
    filename: 'Terminal',
    children: 'npx @vendure/create my-shop',
    actions: <CodeBlockAction icon={<SparklesIcon />} label="Ask AI" onClick={() => {}} />,
  },
};

// hideHeader drops the header bar entirely, with the filename, the language
// label and the copy button in it. Only the code stays. For a block without a
// header that still copies, use compact.
export const HideHeader: Story = {
  args: {
    hideHeader: true,
    language: 'json',
    children: `{
  "name": "my-shop",
  "dependencies": {
    "@vendure/core": "^3.0.0"
  }
}`,
  },
};

// Copy is always present. onCopied fires after a successful copy. Wire your
// toast here; the DS never toasts. onCopyError fires if the clipboard write
// throws (e.g. an insecure context). From server components, function props
// can't be passed — mount CopyFeedbackProvider once in a client component
// instead; the props, when given, take precedence over the provider.
export const CopyFeedback: Story = {
  args: {
    language: 'graphql',
    children: `query ActiveOrder {
  activeOrder {
    id
    totalWithTax
    lines {
      quantity
      productVariant {
        name
      }
    }
  }
}`,
    onCopied: () => {
      // wire your toast here. The DS never toasts
    },
    onCopyError: (error) => {
      // surface the failure through your own toast/logging
      void error;
    },
  },
};

/**
 * Right to left: the header mirrors (the filename at the start, the copy
 * button at the end), but code always reads left to right. Its lines start
 * at the left edge and the scroll starts there too.
 */
export const RightToLeft: Story = {
  args: { filename: 'vendure-config.ts' },
  render: (args) => (
    <DirectionProvider direction="rtl">
      <div dir="rtl" className="w-[420px]">
        <CodeBlock {...args} />
      </div>
    </DirectionProvider>
  ),
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector('[data-slot=code-block]') as HTMLElement;
    await waitFor(() => expect(block.querySelector('pre .line')).not.toBeNull());
    const pre = block.querySelector('pre') as HTMLElement;
    await expect(getComputedStyle(pre).direction).toBe('ltr');
    // The first line starts at the left of the code area, inside its 16px padding.
    const area = (pre.closest('[data-slot=scroll-area]') ?? pre) as HTMLElement;
    const line = pre.querySelector('.line') as HTMLElement;
    const range = document.createRange();
    range.selectNodeContents(line);
    await expectPx(range.getBoundingClientRect().left - area.getBoundingClientRect().left, 16);
    // The header still mirrors: the filename sits right of the copy button.
    const copy = within(block).getByRole('button', { name: /copy/i });
    const name = within(block).getByText('vendure-config.ts');
    await expect(name.getBoundingClientRect().left).toBeGreaterThan(copy.getBoundingClientRect().right);
  },
};

/**
 * Lines longer than the block scroll sideways. The edge that hides code
 * fades; with a mouse, hover the code for a scroll button. There is no
 * horizontal scrollbar.
 */
export const LongLines: Story = {
  args: { filename: 'vendure-config.ts' },
  render: (args) => (
    <div className="w-80 max-w-full">
      <CodeBlock {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector('[data-slot=code-block]') as HTMLElement;
    await waitFor(() => expect(block.querySelector('pre .line')).not.toBeNull());
    const viewport = block.querySelector('[data-slot=scroll-area-viewport]') as HTMLElement;
    await waitFor(() => expect(viewport).toHaveAttribute('data-overflow-end'));
    const bar = block.querySelector('[data-slot=scroll-area-scrollbar][data-orientation=horizontal]');
    if (bar) await expect(getComputedStyle(bar).display).toBe('none');
  },
};

const LONG_SNIPPET = Array.from({ length: 60 }, (_, i) => `const line${i} = ${i};`).join('\n');

/** Replaces `navigator.clipboard` for one story; the cleanup puts it back. */
function allowClipboard() {
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async () => {} },
  });
  return () => {
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else Reflect.deleteProperty(navigator, 'clipboard');
  };
}

/**
 * `FormatProvider`'s `messages.codeBlock` translates the header, the copy
 * button and the expander once for the app. The hidden line count follows the
 * provider's `locale`.
 */
export const TextsFromMessages: Story = {
  args: { language: undefined, children: LONG_SNIPPET },
  beforeEach: allowClipboard,
  render: (args) => (
    <FormatProvider
      locale="ar-EG"
      messages={{
        codeBlock: {
          copyCode: 'Code kopieren',
          copied: 'Kopiert!',
          code: 'Quelltext',
          showLess: 'Weniger zeigen',
          showMore: '{count} weitere Zeilen zeigen',
        },
      }}
    >
      <CodeBlock {...args} />
    </FormatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Quelltext')).toBeVisible();
    // 60 lines, 12 visible: 48 hidden, in Arabic-Indic digits.
    const expand = canvas.getByRole('button', { name: '٤٨ weitere Zeilen zeigen' });
    await userEvent.click(expand);
    await expect(canvas.getByRole('button', { name: 'Weniger zeigen' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Code kopieren' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Kopiert!' })).toBeVisible());
  },
};

/** The `labels` prop wins over `messages`. */
export const TextsFromLabels: Story = {
  args: {
    language: undefined,
    children: LONG_SNIPPET,
    labels: {
      copyCode: 'Copier le code',
      copied: 'Copié !',
      code: 'Texte',
      showLess: 'Réduire',
      showMore: 'Afficher {count} lignes de plus',
    },
  },
  beforeEach: allowClipboard,
  render: (args) => (
    <FormatProvider messages={{ codeBlock: { copyCode: 'Code kopieren', code: 'Quelltext' } }}>
      <CodeBlock {...args} />
    </FormatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Texte')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Afficher 48 lignes de plus' }));
    await expect(canvas.getByRole('button', { name: 'Réduire' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Copier le code' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Copié !' })).toBeVisible());
  },
};

/** Without `messages` or `labels`, the texts stay English. */
export const TextsDefault: Story = {
  args: { language: undefined, children: LONG_SNIPPET },
  beforeEach: allowClipboard,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Code')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Show 48 more lines' }));
    await expect(canvas.getByRole('button', { name: 'Show less' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Copy code' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Copied!' })).toBeVisible());
  },
};

const NPM_CREATE = { label: 'npm', value: 'npx @vendure/create my-shop' };
const PNPM_CREATE = { label: 'pnpm', value: 'pnpm dlx @vendure/create my-shop' };
const YARN_CREATE = { label: 'yarn', value: 'yarn dlx @vendure/create my-shop' };
const BUN_CREATE = { label: 'bun', value: 'bunx @vendure/create my-shop' };
const CREATE_COMMANDS = [NPM_CREATE, PNPM_CREATE, YARN_CREATE, BUN_CREATE];

/** The texts the clipboard received in the current story. */
const clipboardWrites: string[] = [];

/** Records clipboard writes for one story; the cleanup puts the clipboard back. */
function recordClipboard() {
  clipboardWrites.length = 0;
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        clipboardWrites.push(text);
      },
    },
  });
  return () => {
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else Reflect.deleteProperty(navigator, 'clipboard');
  };
}

/** Starts one story on the first-visit default, npm, and puts the reader's own choice back. */
function startOnNpm() {
  const own = localStorage.getItem(STORAGE_KEY);
  setStoredPackageManager('npm');
  return () => setStoredPackageManager((own ?? 'npm') as PackageManager);
}

/** A first visit, with a clipboard that records. */
function firstVisit() {
  const restoreClipboard = recordClipboard();
  const restoreChoice = startOnNpm();
  return () => {
    restoreChoice();
    restoreClipboard();
  };
}

const lastWrite = () => clipboardWrites[clipboardWrites.length - 1];

function copyParts(canvasElement: HTMLElement) {
  const block = canvasElement.querySelector('[data-slot=code-block]') as HTMLElement;
  const group = block.querySelector('[data-slot=code-block-copy-options]') as HTMLElement;
  const main = block.querySelector('[data-slot=code-block-copy]') as HTMLButtonElement;
  const option = (label: string) =>
    [...group.querySelectorAll<HTMLButtonElement>('[data-slot=code-block-copy-option]')].find(
      (button) => button.textContent === label,
    ) as HTMLButtonElement;
  const iconOn = () =>
    [...group.querySelectorAll('[data-slot=code-block-copy-option-icon][data-shown]')].map(
      (icon) => icon.closest('button')?.textContent,
    );
  const highlightOn = () =>
    [...group.querySelectorAll('[data-slot=code-block-copy-option-highlight][data-shown]')].map(
      (highlight) => highlight.closest('button')?.textContent,
    );
  return { block, group, main, option, iconOn, highlightOn };
}

/**
 * Rests the pointer on `target` until `isOpen`. A hover that came before the
 * page was ready is lost, so it hovers again. It returns as soon as `isOpen`, while the motion still runs.
 */
async function hoverUntil(target: HTMLElement, isOpen: () => boolean) {
  await waitFor(
    async () => {
      await userEvent.unhover(target);
      await userEvent.hover(target);
      for (let i = 0; i < 60 && !isOpen(); i++) {
        await new Promise((resolve) => setTimeout(resolve, 15));
      }
      expect(isOpen()).toBe(true);
    },
    { timeout: 8000, interval: 100 },
  );
}

/** An open tooltip shows `text` as its active label. */
async function expectTooltipLabel(text: string) {
  await waitFor(() => {
    const labels = [
      ...document.querySelectorAll('[data-slot=tooltip-content][data-open] [data-swap=in]'),
    ].map((label) => label.textContent);
    expect(labels).toContain(text);
  });
}

/** The copy button is the element hit at its centre and near each edge. */
async function expectCopyButtonOnTop(main: HTMLElement) {
  const box = main.getBoundingClientRect();
  const points: [number, number][] = [
    [box.left + box.width / 2, box.top + box.height / 2],
    [box.left + 2, box.top + box.height / 2],
    [box.right - 2, box.top + box.height / 2],
  ];
  for (const [x, y] of points) {
    await expect(main.contains(document.elementFromPoint(x, y))).toBe(true);
  }
}

/**
 * One copy option, or none: the plain copy button. A click turns its icon into
 * a check, and its tooltip changes from "Copy code" to "Copied!" in place.
 */
export const OneCopyOption: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS.slice(0, 1),
  },
  beforeEach: recordClipboard,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector('[data-slot=code-block-copy-options]')).toBeNull();
    const copy = canvas.getByRole('button', { name: 'Copy code' });
    await hoverUntil(copy, () => document.querySelector('[data-slot=tooltip-content]') !== null);
    await expectTooltipLabel('Copy code');
    await userEvent.click(copy);
    await waitFor(() => expect(lastWrite()).toBe(NPM_CREATE.value));
    // The click keeps the tooltip open.
    await expectTooltipLabel('Copied!');
    await expect(copy).toHaveAccessibleName('Copied!');
    await expect(copy.querySelector('[data-slot=copy-state-icon]')).toHaveAttribute('data-copied');
    await userEvent.unhover(copy);
  },
};

/**
 * Two versions: a click copies the shown command at once. Put the pointer on
 * the copy button and the versions slide out of it toward the start edge. The
 * copy button never moves.
 */
export const TwoCopyOptions: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS.slice(0, 2),
  },
  beforeEach: firstVisit,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { group, main, option } = copyParts(canvasElement);
    // A reflex click copies what the block shows. A plain click: userEvent's
    // focus counts as a keyboard focus, which opens the options.
    main.click();
    await waitFor(() => expect(lastWrite()).toBe(NPM_CREATE.value));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Copied for npm'));
    await expect(group).not.toHaveAttribute('data-open');
    await expect(option('npm')).toHaveAttribute('aria-current', 'true');
    await expect(option('pnpm')).not.toHaveAttribute('aria-current');
  },
};

/**
 * Four versions. They slide out as soon as the pointer is on the copy button,
 * and the highlight sits behind the shown one's name. On the option under the
 * pointer the highlight grows to hold a copy icon. Choosing one copies it,
 * switches the block to it and turns the icon into a check. The strip, the
 * names and the copy button keep their places.
 */
export const FourCopyOptions: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
  },
  beforeEach: firstVisit,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { block, group, main, option, iconOn, highlightOn } = copyParts(canvasElement);
    const rest = main.getBoundingClientRect();
    const height = block.getBoundingClientRect().height;
    await hoverUntil(main, () => group.hasAttribute('data-open'));
    // Mid-way through the slide and once it settles, the button is where it was.
    await expectCopyButtonOnTop(main);
    await expect(main.getBoundingClientRect().toJSON()).toEqual(rest.toJSON());
    await expectTooltipLabel('Copy for npm');
    await new Promise((resolve) => setTimeout(resolve, 400));
    await expectCopyButtonOnTop(main);
    await expect(main.getBoundingClientRect().toJSON()).toEqual(rest.toJSON());

    // The option next to the button keeps its own clicks up to its end edge:
    // the copy button's widened click area does not cover it.
    const nearest = option('bun');
    const edge = nearest.getBoundingClientRect();
    await expect(
      nearest.contains(document.elementFromPoint(edge.right - 2, edge.top + edge.height / 2)),
    ).toBe(true);

    // At rest the copy button has the only copy icon. The highlight sits behind
    // the shown version's name, with the same room on both sides.
    const part = (label: string, slot: string) =>
      option(label).querySelector(`[data-slot=code-block-copy-option-${slot}]`) as HTMLElement;
    const nameBox = (label: string) => {
      const range = document.createRange();
      range.selectNodeContents(option(label).querySelector(':scope > :not([data-slot])') as Node);
      return range.getBoundingClientRect();
    };
    const growth = 14;
    const visibleHighlight = (label: string) => {
      const box = part(label, 'highlight').getBoundingClientRect();
      const grown = part(label, 'highlight').hasAttribute('data-grown');
      return { left: box.left, right: box.right - (grown ? 0 : growth) };
    };
    const surface = group.querySelector('[data-slot=code-block-copy-options-surface]') as Element;
    const places = () =>
      [surface, ...CREATE_COMMANDS.map(({ label }) => option(label))]
        .map((element) => element.getBoundingClientRect())
        .concat(CREATE_COMMANDS.map(({ label }) => nameBox(label)))
        .map(({ left, width }) => [left, width]);
    await expect(iconOn()).toEqual([]);
    await expect(highlightOn()).toEqual(['npm']);
    await expect(getComputedStyle(part('npm', 'highlight')).clipPath).toContain(`${growth}px`);
    await expectPx(
      nameBox('npm').left - visibleHighlight('npm').left,
      visibleHighlight('npm').right - nameBox('npm').right,
    );
    // The names stand at even distances.
    const gaps = CREATE_COMMANDS.slice(1).map(
      ({ label }, i) => nameBox(label).left - nameBox(CREATE_COMMANDS[i]?.label ?? '').right,
    );
    for (const gap of gaps) await expectPx(gap, gaps[0] as number);
    // The small icon draws a line as thick as the copy button's.
    const line = (button: HTMLElement) => {
      const { width, strokeWidth } = getComputedStyle(button.querySelector('svg') as SVGElement);
      return (Number.parseFloat(width) * Number.parseFloat(strokeWidth)) / 24;
    };
    await expect(line(option('npm'))).toBeCloseTo(line(main), 2);

    // Each option under the pointer takes the highlight and the icon. Nothing
    // else moves, and the copy button's own icon is quiet.
    const placesAtRest = places();
    const eachOptionShowsTheIcon = async () => {
      for (const { label } of CREATE_COMMANDS) {
        await userEvent.hover(option(label));
        await waitFor(() => expect(iconOn()).toEqual([label]));
        await expect(highlightOn()).toEqual([label]);
        await waitFor(() => expect(getComputedStyle(part(label, 'icon')).opacity).toBe('1'));
        await waitFor(() => expect(getComputedStyle(main).opacity).toBe('0.4'));
        await expect(places()).toEqual(placesAtRest);
      }
    };
    await eachOptionShowsTheIcon();
    // Back on the copy button: the name only, and one copy icon.
    await userEvent.unhover(option('bun'));
    await userEvent.hover(main);
    await waitFor(() => expect(iconOn()).toEqual([]));
    await expect(highlightOn()).toEqual(['npm']);
    await waitFor(() => expect(getComputedStyle(main).opacity).toBe('1'));

    // Choosing copies the version and switches the block to it. The option
    // stays where it was, and it has no tooltip: it shows its text.
    const pnpm = option('pnpm');
    const place = pnpm.getBoundingClientRect();
    await expect(pnpm).toHaveAccessibleName('Copy for pnpm');
    await userEvent.click(pnpm);
    await waitFor(() => expect(lastWrite()).toBe(PNPM_CREATE.value));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Copied for pnpm'));
    await expect(option('pnpm')).toBe(pnpm);
    await expect(pnpm).toHaveAccessibleName('Copied for pnpm');
    await expect(pnpm).toHaveAttribute('aria-current', 'true');
    // The feedback is on the option only, not on the copy button.
    await expect(iconOn()).toEqual(['pnpm']);
    await expect(pnpm.querySelector('[data-slot=copy-state-icon]')).toHaveAttribute('data-copied');
    await expect(group.querySelectorAll('[data-copied]')).toHaveLength(1);
    await expect(main).toHaveAccessibleName('Copy for pnpm');
    await expect(places()).toEqual(placesAtRest);
    await expect(pnpm.getBoundingClientRect().toJSON()).toEqual(place.toJSON());
    await waitFor(() =>
      expect(document.querySelector('[data-slot=tooltip-content][data-open]')).toBeNull(),
    );
    await waitFor(() => expect(block.querySelector('pre')).toHaveTextContent(PNPM_CREATE.value));
    await expect(block.getBoundingClientRect().height).toBe(height);

    // The icon follows the pointer while "Copied" still shows, and after it.
    await expect(group.querySelectorAll('[data-copied]')).toHaveLength(1);
    await eachOptionShowsTheIcon();
    await waitFor(() => expect(group.querySelector('[data-copied]')).toBeNull(), {
      timeout: 4000,
    });
    await eachOptionShowsTheIcon();

    // The button now copies the new default.
    clipboardWrites.length = 0;
    await userEvent.click(main);
    await waitFor(() => expect(lastWrite()).toBe(PNPM_CREATE.value));
    await expectTooltipLabel('Copied for pnpm');
    // Now the feedback is on the button only.
    await expect(main.querySelector('[data-slot=copy-state-icon]')).toHaveAttribute('data-copied');
    await expect(group.querySelectorAll('[data-copied]')).toHaveLength(1);
    await eachOptionShowsTheIcon();

    await userEvent.unhover(group);
    await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
  },
};

/**
 * The options open at once. The copy button's tooltip waits for the
 * `tooltip-delay` token (350ms), like every first tooltip.
 */
export const CopyOptionsTooltipDelay: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
  },
  beforeEach: firstVisit,
  play: async ({ canvasElement }) => {
    const { group, main } = copyParts(canvasElement);
    let entered = 0;
    let optionsAt = 0;
    let tooltipAt = 0;
    main.addEventListener('pointerover', () => {
      entered = performance.now();
      optionsAt = 0;
    });
    const observer = new MutationObserver(() => {
      const now = performance.now();
      if (!optionsAt && group.hasAttribute('data-open')) optionsAt = now;
      if (!tooltipAt && document.querySelector('[data-slot=tooltip-content]')) tooltipAt = now;
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true });
    await hoverUntil(main, () => group.hasAttribute('data-open'));
    await expectTooltipLabel('Copy for npm');
    observer.disconnect();
    await expect(optionsAt - entered).toBeLessThan(200);
    await expect(tooltipAt - entered).toBeGreaterThanOrEqual(340);
    await userEvent.unhover(main);
  },
};

/**
 * The keyboard path: focus on the copy button shows the options at once,
 * without motion. Enter copies the shown command; the arrow toward the start
 * edge walks into the options, Enter chooses one, Escape closes them and
 * returns to the button.
 */
export const CopyOptionsKeyboard: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
  },
  beforeEach: firstVisit,
  play: async ({ canvasElement }) => {
    const { block, group, main, option, iconOn } = copyParts(canvasElement);
    await userEvent.tab();
    await expect(main).toHaveFocus();
    await waitFor(() => expect(group).toHaveAttribute('data-open'));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(lastWrite()).toBe(NPM_CREATE.value));
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(option('bun')).toHaveFocus());
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(option('yarn')).toHaveFocus());
    await expect(iconOn()).toEqual(['yarn']);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(lastWrite()).toBe(YARN_CREATE.value));
    await waitFor(() => expect(block.querySelector('pre')).toHaveTextContent(YARN_CREATE.value));
    // The choice does not move the focus.
    await expect(option('yarn')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
    await expect(main).toHaveFocus();
  },
};

const twoPackageManagerBlocks = (
  <div className="flex flex-col gap-4">
    <CodeBlock language="bash" packageManagerSwitcher>
      npm install @vendure/core
    </CodeBlock>
    <CodeBlock language="bash" copyOptions={CREATE_COMMANDS}>
      {NPM_CREATE.value}
    </CodeBlock>
  </div>
);

/**
 * One default for every block. Choose a package manager in one block and the
 * other follows. Reload the page: the choice is kept.
 */
export const PackageManagerBlocks: Story = { render: () => twoPackageManagerBlocks };

/** A choice in one block switches the other at once and is stored. */
export const PackageManagerDefault: Story = {
  beforeEach: firstVisit,
  render: () => twoPackageManagerBlocks,
  play: async ({ canvasElement }) => {
    const [first, second] = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-slot=code-block]'),
    ] as [HTMLElement, HTMLElement];
    await expect(first).toHaveTextContent('npm install @vendure/core');
    await expect(second).toHaveTextContent(NPM_CREATE.value);
    const { group, main, option } = copyParts(canvasElement);
    await hoverUntil(main, () => group.hasAttribute('data-open'));
    await userEvent.click(option('bun'));
    await waitFor(() => expect(lastWrite()).toBe('bun add @vendure/core'));
    await waitFor(() => expect(first).toHaveTextContent('bun add @vendure/core'));
    await waitFor(() => expect(second).toHaveTextContent(BUN_CREATE.value));
    await expect(localStorage.getItem(STORAGE_KEY)).toBe('bun');
    await userEvent.unhover(group);
  },
};

/**
 * A later visit: the blocks start on the stored package manager. The last block
 * has no version for it, so it shows its own code.
 */
export const PackageManagerStoredDefault: Story = {
  beforeEach: () => {
    const restore = startOnNpm();
    setStoredPackageManager('bun');
    return restore;
  },
  render: () => (
    <div className="flex flex-col gap-4">
      {twoPackageManagerBlocks}
      <CodeBlock language="bash" copyOptions={CREATE_COMMANDS.slice(0, 2)}>
        {NPM_CREATE.value}
      </CodeBlock>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const codes = [...canvasElement.querySelectorAll('[data-slot=code-block] pre')].map((pre) =>
      pre.textContent?.trim(),
    );
    await expect(codes).toEqual(['bun add @vendure/core', BUN_CREATE.value, NPM_CREATE.value]);
  },
};

const PROJECT_COMMANDS = CREATE_COMMANDS.filter(({ label }) => label !== 'yarn');

/** An app that keeps the package manager per project, beside a block that follows the reader's default. */
function ProjectPackageManager() {
  const [packageManager, setPackageManager] = useState<PackageManager>('bun');
  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <p className="text-muted-foreground text-sm">
        Project package manager:{' '}
        <span data-testid="project-choice" className="text-foreground font-mono">
          {packageManager}
        </span>
      </p>
      <div data-testid="project-block">
        <CodeBlock
          language="bash"
          compact
          wrap
          copyOptions={PROJECT_COMMANDS}
          packageManager={packageManager}
          onPackageManagerChange={setPackageManager}
        >
          {NPM_CREATE.value}
        </CodeBlock>
      </div>
      <p className="text-muted-foreground mt-3 text-sm">A block that follows the reader’s default</p>
      <div data-testid="default-block">
        <CodeBlock language="bash" compact copyOptions={CREATE_COMMANDS}>
          {NPM_CREATE.value}
        </CodeBlock>
      </div>
    </div>
  );
}

/**
 * `packageManager` and `onPackageManagerChange`: the app keeps the choice, here
 * per project. The block shows the project's bun while the reader's default is
 * npm. A choice in it goes to the app and leaves the default alone.
 */
export const PackageManagerControlled: Story = {
  beforeEach: firstVisit,
  render: () => <ProjectPackageManager />,
};

/**
 * A choice in the app's block goes to the app, not to the default. A choice in
 * a block without the props changes the default only.
 */
export const PackageManagerControlledChoice: Story = {
  beforeEach: firstVisit,
  render: () => <ProjectPackageManager />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const projectBlock = canvas.getByTestId('project-block');
    const defaultBlock = canvas.getByTestId('default-block');
    const choice = canvas.getByTestId('project-choice');
    const shown = (block: HTMLElement) => block.querySelector('pre')?.textContent?.trim();

    await step('The project’s bun shows while the default is npm', async () => {
      await expect(shown(projectBlock)).toBe(BUN_CREATE.value);
      await expect(shown(defaultBlock)).toBe(NPM_CREATE.value);
      await expect(copyParts(projectBlock).main).toHaveAccessibleName('Copy for bun');
    });

    await step('A choice goes to the app, not to the default', async () => {
      const { group, main, option } = copyParts(projectBlock);
      await hoverUntil(main, () => group.hasAttribute('data-open'));
      await userEvent.click(option('pnpm'));
      await waitFor(() => expect(lastWrite()).toBe(PNPM_CREATE.value));
      await waitFor(() => expect(shown(projectBlock)).toBe(PNPM_CREATE.value));
      await expect(choice).toHaveTextContent('pnpm');
      await expect(localStorage.getItem(STORAGE_KEY)).toBe('npm');
      await expect(shown(defaultBlock)).toBe(NPM_CREATE.value);
      await userEvent.unhover(group);
    });

    await step('A choice in the other block changes the default only', async () => {
      const { group, main, option } = copyParts(defaultBlock);
      await hoverUntil(main, () => group.hasAttribute('data-open'));
      await userEvent.click(option('bun'));
      await waitFor(() => expect(shown(defaultBlock)).toBe(BUN_CREATE.value));
      await expect(localStorage.getItem(STORAGE_KEY)).toBe('bun');
      await expect(shown(projectBlock)).toBe(PNPM_CREATE.value);
      await expect(choice).toHaveTextContent('pnpm');
      await userEvent.unhover(group);
    });
  },
};

/**
 * Options that are not package managers only copy. The shown code stays, and
 * the strip lists the versions the block does not show.
 */
export const CopyOnlyOptions: Story = {
  args: {
    language: 'bash',
    children: 'export VENDURE_ENV=dev',
    copyOptions: [
      { label: 'macOS', value: 'export VENDURE_ENV=dev' },
      { label: 'PowerShell', value: "$env:VENDURE_ENV = 'dev'" },
    ],
  },
  beforeEach: recordClipboard,
  play: async ({ canvasElement }) => {
    const { block, group, main, option } = copyParts(canvasElement);
    await expect(option('macOS')).toBeUndefined();
    await hoverUntil(main, () => group.hasAttribute('data-open'));
    await userEvent.click(option('PowerShell'));
    await waitFor(() => expect(lastWrite()).toBe("$env:VENDURE_ENV = 'dev'"));
    await expect(block.querySelector('pre')).toHaveTextContent('export VENDURE_ENV=dev');
    await userEvent.unhover(group);
  },
};

const explainAction = (
  <CodeBlockAction icon={<SparklesIcon className="size-4" />} label="Explain" onClick={() => {}} />
);

const HEADER_VARIANTS: Record<string, Partial<ComponentProps<typeof CodeBlock>>> = {
  'language label': {},
  'no language': { language: undefined },
  filename: { filename: 'scripts/create.sh' },
  'long filename': { filename: `src/plugins/${'loyalty-'.repeat(20)}plugin.ts` },
  actions: { actions: explainAction },
  'one copy option': { copyOptions: CREATE_COMMANDS.slice(0, 1) },
  'package managers': { packageManagerSwitcher: true },
  'copy options': { copyOptions: CREATE_COMMANDS },
  'copy options and actions': {
    copyOptions: CREATE_COMMANDS,
    filename: 'scripts/create.sh',
    actions: explainAction,
  },
};

/**
 * Every header has one height, 44px and its border, whatever it holds. Blocks
 * with the same code have the same height.
 */
export const HeaderHeight: Story = {
  beforeEach: firstVisit,
  render: () => (
    <div className="flex w-[560px] flex-col gap-3">
      {Object.entries(HEADER_VARIANTS).map(([variant, props]) => (
        <CodeBlock key={variant} language="bash" {...props} data-variant={variant}>
          {NPM_CREATE.value}
        </CodeBlock>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const blocks = [...canvasElement.querySelectorAll<HTMLElement>('[data-variant]')];
    const measure = () =>
      Object.fromEntries(
        blocks.map((block) => [
          block.dataset.variant,
          [
            block.querySelector('[data-slot=code-block-header]')?.getBoundingClientRect().height,
            block.getBoundingClientRect().height,
          ],
        ]),
      );
    const expectOneHeight = async () => {
      const heights = measure();
      const blockHeight = blocks[0]?.getBoundingClientRect().height;
      await expect(heights).toEqual(
        Object.fromEntries(blocks.map(({ dataset }) => [dataset.variant, [45, blockHeight]])),
      );
    };
    await waitFor(() => expect(canvasElement.querySelectorAll('pre .line span').length).toBeGreaterThan(0));
    await expectOneHeight();

    // Each strip in turn: open, it changes no height.
    for (const block of blocks) {
      const main = block.querySelector<HTMLElement>('[data-slot=code-block-copy]');
      const group = block.querySelector('[data-slot=code-block-copy-options]');
      if (!main || !group) continue;
      await hoverUntil(main, () => group.hasAttribute('data-open'));
      await expectOneHeight();
    }
  },
};

/** Right to left: the options slide out toward the start edge, on the right. */
export const CopyOptionsRightToLeft: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
  },
  render: (args) => (
    <DirectionProvider direction="rtl">
      <div dir="rtl" className="w-[420px]">
        <CodeBlock {...args} />
      </div>
    </DirectionProvider>
  ),
};

/**
 * Touch has no hover. A tap copies the shown command. A press held for half
 * a second opens the options without copying; a tap on an option chooses it,
 * and a tap outside closes them.
 */
export const CopyOptionsTouch: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
  },
  beforeEach: firstVisit,
  play: async ({ canvasElement }) => {
    const { group, main, option } = copyParts(canvasElement);
    const touch = (type: string, target: Element) =>
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch' }));

    touch('pointerdown', main);
    touch('pointerup', main);
    main.click();
    await waitFor(() => expect(lastWrite()).toBe(NPM_CREATE.value));
    await expect(group).not.toHaveAttribute('data-open');

    clipboardWrites.length = 0;
    touch('pointerdown', main);
    await waitFor(() => expect(group).toHaveAttribute('data-open'), { timeout: 1500 });
    touch('pointerup', main);
    main.click();
    await expect(clipboardWrites).toEqual([]);

    option('yarn').click();
    await waitFor(() => expect(lastWrite()).toBe(YARN_CREATE.value));

    touch('pointerdown', canvasElement.querySelector('pre') as Element);
    await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
  },
};

/**
 * Escape closes options the pointer opened, wherever the focus is: open
 * options cover part of the header.
 */
export const CopyOptionsEscape: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
  },
  play: async ({ canvasElement }) => {
    const { group, main } = copyParts(canvasElement);
    await hoverUntil(main, () => group.hasAttribute('data-open'));
    await expect(group.contains(document.activeElement)).toBe(false);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
    await userEvent.unhover(main);
  },
};

/**
 * Copy options next to extra toolbar actions. The options open before the
 * actions and cover none of them. The pointer crosses the actions to the
 * options without closing them.
 */
export const CopyOptionsWithActions: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
    actions: explainAction,
  },
  beforeEach: firstVisit,
  render: (args) => (
    <div className="w-[420px]">
      <CodeBlock {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { group, main, option } = copyParts(canvasElement);
    const action = canvas.getByRole('button', { name: 'Explain' });
    const place = action.getBoundingClientRect();
    // An action alone does not open the options.
    await userEvent.hover(action);
    await expect(group).not.toHaveAttribute('data-open');

    await hoverUntil(main, () => group.hasAttribute('data-open'));
    await new Promise((resolve) => setTimeout(resolve, 400));
    await expect(action.getBoundingClientRect().toJSON()).toEqual(place.toJSON());

    // Every point from the copy button to the far edge of the action is free of options.
    const from = main.getBoundingClientRect();
    const y = place.top + place.height / 2;
    for (let x = from.left + from.width / 2; x > place.left; x -= 2) {
      await expect(
        document.elementFromPoint(x, y)?.closest('[data-slot=code-block-copy-options-surface]'),
      ).toBeNull();
    }
    await expect(
      action.contains(document.elementFromPoint(place.left + place.width / 2, y)),
    ).toBe(true);

    // The options stay open while the pointer rests on the action on its way.
    await userEvent.hover(action);
    await new Promise((resolve) => setTimeout(resolve, 250));
    await expect(group).toHaveAttribute('data-open');
    await userEvent.click(option('bun'));
    await waitFor(() => expect(lastWrite()).toBe(BUN_CREATE.value));

    await userEvent.unhover(option('bun'));
    await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
  },
};

/**
 * Four versions and an extra action in a 290px block, in both directions. The
 * options take less room around their names, so all four fit beside the action.
 */
export const CopyOptionsNarrowWithActions: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
    actions: explainAction,
  },
  render: (args) => (
    <div className="flex w-[390px] max-w-full flex-col gap-4">
      {(['ltr', 'rtl'] as const).map((direction) => (
        <DirectionProvider key={direction} direction={direction}>
          <div dir={direction} className="w-[290px]">
            <CodeBlock {...args} />
          </div>
        </DirectionProvider>
      ))}
    </div>
  ),
  beforeEach: firstVisit,
  play: async ({ canvasElement }) => {
    for (const direction of ['ltr', 'rtl'] as const) {
      const wrapper = canvasElement.querySelector(`div[dir=${direction}]:has([data-slot])`) as HTMLElement;
      const { block, group, main, option } = copyParts(wrapper);
      const action = within(wrapper).getByRole('button', { name: 'Explain' });
      const fixed = () =>
        [block, action, main].map((element) => element.getBoundingClientRect().toJSON());
      const atRest = fixed();
      await hoverUntil(main, () => group.hasAttribute('data-open'));
      await new Promise((resolve) => setTimeout(resolve, 400));
      await expect(fixed()).toEqual(atRest);

      // Each control is the element hit near both of its edges, inside the block.
      const edges = block.getBoundingClientRect();
      for (const control of [...CREATE_COMMANDS.map(({ label }) => option(label)), action, main]) {
        const { left, right, top, height } = control.getBoundingClientRect();
        await expect(left).toBeGreaterThan(edges.left);
        await expect(right).toBeLessThan(edges.right);
        for (const x of [left + 2, right - 2]) {
          await expect(control.contains(document.elementFromPoint(x, top + height / 2))).toBe(true);
        }
      }

      // The option at the far end: its name stays while its icon shows, and it copies its version.
      const far = option('npm');
      const place = far.getBoundingClientRect().toJSON();
      await userEvent.hover(far);
      await waitFor(() => expect(far.querySelector('[data-grown]')).not.toBeNull());
      await expect(far.getBoundingClientRect().toJSON()).toEqual(place);
      clipboardWrites.length = 0;
      await userEvent.click(far);
      await waitFor(() => expect(clipboardWrites).toEqual([NPM_CREATE.value]));

      // Escape gives the header back and returns the focus to the copy button.
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
      await expect(main).toHaveFocus();
      await userEvent.unhover(far);
      main.blur();
    }
  },
};

/**
 * Four versions in a 224px block on a 320px screen, in both directions. The
 * strip holds the four names without their icons, and the check of every copy
 * shows on the copy button. A wider block brings the icons back.
 */
export const CopyOptionsNarrowest: Story = {
  args: {
    language: 'bash',
    children: 'npm install @vendure/core',
    packageManagerSwitcher: true,
  },
  render: (args) => (
    <div className="flex w-[288px] flex-col gap-4">
      {(['ltr', 'rtl'] as const).map((direction) => (
        <DirectionProvider key={direction} direction={direction}>
          <div dir={direction} className="w-[224px]">
            <CodeBlock {...args} />
          </div>
        </DirectionProvider>
      ))}
    </div>
  ),
  beforeEach: firstVisit,
  play: async ({ canvasElement }) => {
    const commands = {
      npm: 'npm install @vendure/core',
      pnpm: 'pnpm add @vendure/core',
      yarn: 'yarn add @vendure/core',
      bun: 'bun add @vendure/core',
    };
    for (const direction of ['ltr', 'rtl'] as const) {
      const wrapper = canvasElement.querySelector(`div[dir=${direction}]:has([data-slot])`) as HTMLElement;
      const { block, group, main, option } = copyParts(wrapper);
      const surface = group.querySelector('[data-slot=code-block-copy-options-surface]') as HTMLElement;
      const labels = Object.keys(commands) as (keyof typeof commands)[];
      const fits = async () => {
        const edges = block.getBoundingClientRect();
        for (const control of [...labels.map(option), main]) {
          const { left, right, top, width, height } = control.getBoundingClientRect();
          await expect(left).toBeGreaterThan(edges.left);
          await expect(right).toBeLessThan(edges.right);
          await expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
          for (const x of [left + 2, right - 2]) {
            await expect(control.contains(document.elementFromPoint(x, top + height / 2))).toBe(true);
          }
        }
      };
      const atRest = main.getBoundingClientRect().toJSON();
      await hoverUntil(main, () => group.hasAttribute('data-open'));
      await new Promise((resolve) => setTimeout(resolve, 400));
      await expect(surface).toHaveAttribute('data-names-only');
      await expect(main.getBoundingClientRect().toJSON()).toEqual(atRest);
      await fits();

      // Each option copies its version. The check shows on the copy button, and nothing moves.
      const places = () => labels.map((label) => option(label).getBoundingClientRect().toJSON());
      const before = places();
      for (const label of [...labels].reverse()) {
        clipboardWrites.length = 0;
        await userEvent.click(option(label));
        await waitFor(() => expect(clipboardWrites).toEqual([commands[label]]));
        await waitFor(() => expect(main.querySelector('[data-copied]')).not.toBeNull());
        await expect(option(label)).toHaveAttribute('aria-current', 'true');
        await expect(places()).toEqual(before);
      }

      // The open strip follows the width of the block, both ways.
      wrapper.style.width = '288px';
      await waitFor(() => expect(surface).not.toHaveAttribute('data-names-only'));
      await fits();
      wrapper.style.width = '224px';
      await waitFor(() => expect(surface).toHaveAttribute('data-names-only'));
      await fits();

      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
      await expect(main).toHaveFocus();
      await userEvent.unhover(option('npm'));
      main.blur();
    }
  },
};

/**
 * Four versions in a narrow block with a long filename. All four fit. They
 * cover the filename while open.
 */
export const CopyOptionsNarrow: Story = {
  args: {
    language: 'bash',
    filename: 'scripts/create-a-new-shop.sh',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
  },
  render: (args) => (
    <div className="w-[320px]">
      <CodeBlock {...args} />
    </div>
  ),
  beforeEach: firstVisit,
  play: async ({ canvasElement }) => {
    const { block, group, main, option } = copyParts(canvasElement);
    await hoverUntil(main, () => group.hasAttribute('data-open'));
    await expect(option('npm').getBoundingClientRect().left).toBeGreaterThan(
      block.getBoundingClientRect().left,
    );
    await userEvent.unhover(group);
  },
};

const INIT_COMMAND =
  'npx @example/hosting@latest init --project 00000000-0000-4000-8000-000000000001 --region eu-west-1 --name demo-shop';
const ENVIRONMENT_COMMAND =
  'npx @example/hosting@latest environment create staging --project 00000000-0000-4000-8000-000000000001 --branch main --region eu-west-1';
const URL_COMMAND = `curl --output catalog.json https://downloads.example.com/${'catalog-export-'.repeat(12)}2026.json`;

/** A set-up page: one command below the other. The last one has package-manager versions. */
const SETUP_COMMANDS: { name: string; props: ComponentProps<typeof CodeBlock> }[] = [
  { name: 'Connect the project', props: { children: INIT_COMMAND } },
  { name: 'Create an environment', props: { children: ENVIRONMENT_COMMAND } },
  { name: 'Download the catalog', props: { children: URL_COMMAND } },
  { name: 'Start the server', props: { children: 'npm run dev', packageManagerSwitcher: true } },
];

function SetupCommands({ title, ...props }: { title: string } & ComponentProps<typeof CodeBlock>) {
  return (
    <section aria-label={title} className="flex max-w-[688px] min-w-0 flex-col gap-4">
      <h2 className="text-style-section-title">{title}</h2>
      {SETUP_COMMANDS.map((command) => (
        <div key={command.name} className="flex flex-col gap-2">
          <p className="text-style-body text-muted-foreground">{command.name}</p>
          <CodeBlock language="bash" {...command.props} {...props} />
        </div>
      ))}
    </section>
  );
}

const codeBlocks = (root: Element) => [
  ...root.querySelectorAll<HTMLElement>('[data-slot=code-block]'),
];

/** How far the code reaches past its scroll area, in px. */
function sidewaysScroll(block: HTMLElement) {
  const viewport = block.querySelector('[data-slot=scroll-area-viewport]') as HTMLElement;
  return viewport.scrollWidth - viewport.clientWidth;
}

/** The boxes of the code's text, one for each piece of a line as it is drawn. */
function textBoxes(block: HTMLElement) {
  const range = document.createRange();
  return [...block.querySelectorAll('pre .line')].flatMap((line) => {
    range.selectNodeContents(line);
    return [...range.getClientRects()];
  });
}

/** Every piece of the code is inside the block and clear of the copy button. */
async function expectCodeInFull(block: HTMLElement) {
  await expect(sidewaysScroll(block)).toBe(0);
  const edge = block.getBoundingClientRect();
  const toolbar = block.querySelector('[data-slot=code-block-toolbar]') as HTMLElement;
  for (const box of textBoxes(block)) {
    await expect(box.left).toBeGreaterThanOrEqual(edge.left);
    await expect(box.right).toBeLessThanOrEqual(toolbar.getBoundingClientRect().left);
    await expect(box.bottom).toBeLessThanOrEqual(edge.bottom);
  }
}

const highlighted = (root: Element) =>
  waitFor(
    () =>
      expect(root.querySelectorAll('pre.shiki-themes')).toHaveLength(codeBlocks(root).length),
    { timeout: 5000 },
  );

/**
 * The same four commands in the full block and with `compact` and `wrap`. The
 * full block gives each one a header and scrolls the long ones sideways. The
 * compact one has no header, and every command shows in full.
 */
export const CompactSetupCommands: Story = {
  beforeEach: firstVisit,
  render: () => (
    // The column stops at 688px, so the three long commands never fit the full
    // block, also on a wide screen.
    <div className="grid gap-8 lg:grid-cols-[repeat(2,minmax(0,688px))]">
      <SetupCommands title="Default" />
      <SetupCommands title="Compact and wrap" compact wrap />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await highlighted(canvasElement);
    const canvas = within(canvasElement);
    const full = codeBlocks(canvas.getByRole('region', { name: 'Default' }));
    const compact = codeBlocks(canvas.getByRole('region', { name: 'Compact and wrap' }));

    for (const block of full.slice(0, 3)) await expect(sidewaysScroll(block)).toBeGreaterThan(0);
    for (const [index, block] of compact.entries()) {
      await expect(block.querySelector('[data-slot=code-block-header]')).toBeNull();
      await expect(block.querySelector('pre')?.textContent).toBe(
        full[index]?.querySelector('pre')?.textContent,
      );
      await expectCodeInFull(block);
    }
    // A one-line command: 40px and the border, against 99px with a header.
    await expectPx(full[3]?.getBoundingClientRect().height, 99);
    await expectPx(compact[3]?.getBoundingClientRect().height, 42);
  },
};

/**
 * `compact` alone: no header, and a long line still scrolls sideways. The code
 * ends before the copy button, so the two never overlap.
 */
export const Compact: Story = {
  args: { language: 'bash', compact: true, children: ENVIRONMENT_COMMAND },
  render: (args) => (
    <div className="w-full max-w-[420px]">
      <CodeBlock {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await highlighted(canvasElement);
    const [block] = codeBlocks(canvasElement) as [HTMLElement];
    const copy = within(block).getByRole('button', { name: 'Copy code' });
    const viewport = block.querySelector('[data-slot=scroll-area-viewport]') as HTMLElement;
    await expectPx(block.getBoundingClientRect().height, 42);
    await expect(sidewaysScroll(block)).toBeGreaterThan(0);
    await expect(viewport.getBoundingClientRect().right).toBeLessThanOrEqual(
      copy.getBoundingClientRect().left,
    );
    // The text and the button share a centre line.
    const text = textBoxes(block)[0] as DOMRect;
    const button = copy.getBoundingClientRect();
    await expectPx(text.top + text.height / 2, button.top + button.height / 2);
  },
};

const MULTI_LINE = `# Connect the shop, then create its first environment
${INIT_COMMAND} \\
    --database postgres
${ENVIRONMENT_COMMAND}`;

/**
 * `wrap` works in the full block too. The line breaks and the indentation of
 * the code stay. A copy returns the code as it was written.
 */
export const Wrap: Story = {
  args: { language: 'bash', wrap: true, children: MULTI_LINE },
  beforeEach: recordClipboard,
  render: (args) => (
    <div className="w-full max-w-[420px]">
      <CodeBlock {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await highlighted(canvasElement);
    const [block] = codeBlocks(canvasElement) as [HTMLElement];
    await expect(block.querySelector('[data-slot=code-block-header]')).not.toBeNull();
    await expect(sidewaysScroll(block)).toBe(0);
    const lines = [...block.querySelectorAll('pre .line')];
    await expect(lines).toHaveLength(MULTI_LINE.split('\n').length);
    await expect(lines[2]?.textContent).toBe('    --database postgres');
    within(block).getByRole('button', { name: 'Copy code' }).click();
    await waitFor(() => expect(clipboardWrites).toEqual([MULTI_LINE]));
  },
};

const onCopied = fn();

/**
 * A wrapped command copies as one line, from a click and from the keyboard.
 * `onCopied` runs one time for each copy.
 */
export const CompactCopy: Story = {
  args: {
    language: 'bash',
    compact: true,
    wrap: true,
    children: ENVIRONMENT_COMMAND,
    labels: { copyCode: 'Copy command', copied: 'Command copied' },
    onCopied,
  },
  beforeEach: () => {
    onCopied.mockClear();
    return recordClipboard();
  },
  render: (args) => (
    <div className="w-full max-w-[420px]">
      <CodeBlock {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await highlighted(canvasElement);
    const canvas = within(canvasElement);
    const copy = canvas.getByRole('button', { name: 'Copy command' });
    await userEvent.click(copy);
    await waitFor(() => expect(copy).toHaveAccessibleName('Command copied'));
    await expect(clipboardWrites).toEqual([ENVIRONMENT_COMMAND]);
    await expect(onCopied).toHaveBeenCalledTimes(1);

    copy.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(clipboardWrites).toEqual([ENVIRONMENT_COMMAND, ENVIRONMENT_COMMAND]));
    await expect(onCopied).toHaveBeenCalledTimes(2);
    await userEvent.unhover(copy);
  },
};

const LONG_CREATE_COMMANDS = CREATE_COMMANDS.map(({ label, value }) => ({
  label,
  value: `${value} --template storefront --project 00000000-0000-4000-8000-000000000001`,
}));

/**
 * The package-manager versions and the `actions` sit beside the code. The open
 * options cover the end of the first line; nothing moves. `hideHeader` with
 * `compact` keeps the controls.
 */
export const CompactCopyOptions: Story = {
  args: {
    language: 'bash',
    compact: true,
    wrap: true,
    hideHeader: true,
    children: LONG_CREATE_COMMANDS[0]?.value,
    copyOptions: LONG_CREATE_COMMANDS,
    actions: explainAction,
  },
  beforeEach: firstVisit,
  render: (args) => (
    <div className="w-full max-w-[420px]">
      <CodeBlock {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await highlighted(canvasElement);
    const { block, group, main, option } = copyParts(canvasElement);
    await expect(within(block).getByRole('button', { name: 'Explain' })).toBeVisible();
    await expectCodeInFull(block);
    const place = main.getBoundingClientRect().toJSON();
    const { height } = block.getBoundingClientRect();

    await hoverUntil(main, () => group.hasAttribute('data-open'));
    await expect(main.getBoundingClientRect().toJSON()).toEqual(place);
    await expect(block.getBoundingClientRect().height).toBe(height);
    await userEvent.click(option('bun'));
    const bun = LONG_CREATE_COMMANDS[3]?.value;
    await waitFor(() => expect(clipboardWrites).toEqual([bun]));
    await waitFor(() => expect(block.querySelector('pre')?.textContent).toBe(bun));
    await highlighted(canvasElement);
    await expectCodeInFull(block);
    await userEvent.unhover(option('bun'));
    await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
  },
};

/**
 * The same block at 290px, the width of a step in a list on a phone. The open
 * options take less room around their names, so all of them fit beside the
 * action, and the action and the copy button stay free. Escape closes them and
 * the whole command shows again.
 */
export const CompactCopyOptionsNarrow: Story = {
  args: CompactCopyOptions.args,
  beforeEach: firstVisit,
  render: (args) => (
    <div className="ms-12 w-[290px]">
      <CodeBlock {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await highlighted(canvasElement);
    const { block, group, main, option } = copyParts(canvasElement);
    const action = within(block).getByRole('button', { name: 'Explain' });
    await expectCodeInFull(block);
    const places = () => [action, main].map((button) => button.getBoundingClientRect().toJSON());
    const atRest = places();
    // The button, or the option, is what a pointer hits from edge to edge.
    const expectReachable = async (button: HTMLElement) => {
      const { left, right, top, height } = button.getBoundingClientRect();
      for (const x of [left + 3, (left + right) / 2, right - 3]) {
        await expect(button.contains(document.elementFromPoint(x, top + height / 2))).toBe(true);
      }
    };

    action.focus();
    await userEvent.tab();
    await expect(main).toHaveFocus();
    await waitFor(() => expect(group).toHaveAttribute('data-open'));
    await expect(places()).toEqual(atRest);
    for (const button of [action, main]) await expectReachable(button);
    await waitFor(async () => {
      for (const name of ['npm', 'pnpm', 'yarn', 'bun']) await expectReachable(option(name));
    });

    // The whole command is back: no part of it is under the options.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
    await expect(main).toHaveFocus();
    await waitFor(async () => {
      for (const { left, right, top, height } of textBoxes(block)) {
        for (const x of [left + 1, (left + right) / 2, right - 1]) {
          await expect(document.elementFromPoint(x, top + height / 2)?.closest('pre')).not.toBeNull();
        }
      }
    });

    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(option('bun')).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(clipboardWrites).toEqual([LONG_CREATE_COMMANDS[3]?.value]));
    await userEvent.tab();
    await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
    await expectCodeInFull(block);
  },
};

const CLIPPED_CASES = [
  { key: 'compact-ltr', direction: 'ltr', compact: true },
  { key: 'compact-rtl', direction: 'rtl', compact: true },
  { key: 'header-ltr', direction: 'ltr', compact: false },
  { key: 'header-rtl', direction: 'rtl', compact: false },
] as const;

/**
 * Four versions and an action in a 224px block, compact and with the header,
 * in both directions. The parent cuts what passes its edge and leaves no room
 * beside the block. The names keep less room around them, so every option, the
 * action and the copy button stay inside, also after the block widens and
 * narrows again.
 */
export const CopyOptionsWithActionsInClippedParent: Story = {
  args: CompactCopyOptions.args,
  beforeEach: firstVisit,
  render: (args) => (
    <div className="flex flex-col gap-4">
      {CLIPPED_CASES.map(({ key, direction, compact }) => (
        <DirectionProvider key={key} direction={direction}>
          <div data-case={key} dir={direction} className="w-[224px] overflow-hidden">
            <CodeBlock {...args} compact={compact} hideHeader={compact} />
          </div>
        </DirectionProvider>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await highlighted(canvasElement);
    await document.fonts.ready;
    const labels = LONG_CREATE_COMMANDS.map(({ label }) => label);
    for (const { key, direction, compact } of CLIPPED_CASES) {
      const wrapper = canvasElement.querySelector<HTMLElement>(`[data-case=${key}]`);
      if (!wrapper) throw new Error(`Missing case ${key}`);
      const { block, group, main, option } = copyParts(wrapper);
      const action = within(block).getByRole('button', { name: 'Explain' });
      const surface = group.querySelector<HTMLElement>('[data-slot=code-block-copy-options-surface]');
      if (!surface) throw new Error('Missing options');
      await expect(getComputedStyle(block).direction).toBe(direction);
      await expect(block.querySelector('[data-slot=code-block-header]') === null).toBe(compact);
      await expect(
        [...group.querySelectorAll('[data-slot=code-block-copy-option]')].map(
          (button) => button.textContent,
        ),
      ).toEqual(labels);
      block.scrollIntoView({ block: 'center' });
      // Positions inside the block, so a scroll of the page does not change them.
      const inBlock = (element: HTMLElement) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        const edge = block.getBoundingClientRect();
        return { left: left - edge.left, top: top - edge.top, width, height };
      };
      const fixed = () => [action, main].map(inBlock);
      // Every control lies inside the block and its parent, is at least 24px,
      // and is what a pointer hits 2px inside each edge.
      const fits = async () => {
        const edge = block.getBoundingClientRect();
        const parent = wrapper.getBoundingClientRect();
        for (const control of [...labels.map(option), action, main]) {
          const box = control.getBoundingClientRect();
          await expect(box.left).toBeGreaterThan(Math.max(edge.left, parent.left));
          await expect(box.right).toBeLessThan(Math.min(edge.right, parent.right));
          await expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
          // A pointer can only hit what is on the screen.
          control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          const { left, right, top, height } = control.getBoundingClientRect();
          for (const x of [left + 2, right - 2]) {
            await expect(control.contains(document.elementFromPoint(x, top + height / 2))).toBe(true);
          }
        }
      };
      const atRest = fixed();

      action.focus();
      await userEvent.tab();
      await expect(main).toHaveFocus();
      await waitFor(() => expect(group).toHaveAttribute('data-open'));
      await waitFor(fits);
      await expect(fixed()).toEqual(atRest);

      // Wider and back: the options take more room, then the same room again.
      const widths = [surface.getBoundingClientRect().width];
      for (const width of ['290px', '480px', '']) {
        wrapper.style.width = width;
        await waitFor(async () => {
          await fits();
          const now = surface.getBoundingClientRect().width;
          if (width === '') await expect(now).toBe(widths[0]);
          else await expect(now).toBeGreaterThan(widths.at(-1) ?? 0);
        });
        widths.push(surface.getBoundingClientRect().width);
      }
      await expect(fixed()).toEqual(atRest);

      // The farthest name by keyboard, another by pointer, then the copy button.
      clipboardWrites.length = 0;
      await userEvent.keyboard('{Home}');
      await waitFor(() => expect(option('npm')).toHaveFocus());
      await expect(option('npm').matches(':focus-visible')).toBe(true);
      await userEvent.keyboard('{Enter}');
      await userEvent.click(option('yarn'));
      await userEvent.click(main);
      const [npm, , yarn] = LONG_CREATE_COMMANDS.map(({ value }) => value);
      await waitFor(() => expect(clipboardWrites).toEqual([npm, yarn, yarn]));

      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
      await expect(main).toHaveFocus();
      await userEvent.unhover(main);
      main.blur();
    }
  },
};

/**
 * Right to left: the command reads left to right. The copy button is at the
 * end edge of the page direction, on the left, as in the header.
 */
export const CompactRightToLeft: Story = {
  args: { language: 'bash', compact: true, wrap: true, children: ENVIRONMENT_COMMAND },
  render: (args) => (
    <DirectionProvider direction="rtl">
      <div dir="rtl" className="w-full max-w-[420px]">
        <CodeBlock {...args} />
      </div>
    </DirectionProvider>
  ),
  play: async ({ canvasElement }) => {
    await highlighted(canvasElement);
    const [block] = codeBlocks(canvasElement) as [HTMLElement];
    const copy = within(block).getByRole('button', { name: 'Copy code' });
    const code = block.querySelector('[data-slot=scroll-area]') as HTMLElement;
    await expect(getComputedStyle(block.querySelector('pre') as HTMLElement).direction).toBe('ltr');
    await expect(sidewaysScroll(block)).toBe(0);
    await expect(copy.getBoundingClientRect().right).toBeLessThanOrEqual(
      code.getBoundingClientRect().left,
    );
    // The command starts at the left of the code area, inside its 12px padding.
    await expectPx((textBoxes(block)[0] as DOMRect).left - code.getBoundingClientRect().left, 12);
  },
};
