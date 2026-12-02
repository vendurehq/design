import type { Meta, StoryObj } from '@storybook/react';
import { SparklesIcon } from 'lucide-react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { DirectionProvider } from '../src/components/atoms/direction.tsx';
import { FormatProvider } from '../src/components/molecules/format-provider.tsx';
import { expectPx } from './pixel.ts';
import { CodeBlock, CodeBlockAction } from '../src/components/molecules/code-block.tsx';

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

// packageManagerSwitcher adds npm → pnpm/yarn/bun tabs for shell blocks that
// contain npm/npx commands. The header reads "Terminal"; switching a tab
// rewrites the command in place. Only for install/CLI instructions.
export const ShellCommand: Story = {
  args: {
    language: 'bash',
    packageManagerSwitcher: true,
    children: 'npm install @vendure/core @vendure/email-plugin',
  },
};

// The identical command without the prop: a plain shell block, no tabs, header
// shows the language label. This is the correct rendering for terminal *output*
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

// hideHeader drops the header bar entirely (filename, language label, tabs and
// all), leaving just the code and its copy button. For dense inline embeds.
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

const lastWrite = () => clipboardWrites[clipboardWrites.length - 1];

function copyParts(canvasElement: HTMLElement) {
  const block = canvasElement.querySelector('[data-slot=code-block]') as HTMLElement;
  const group = block.querySelector('[data-slot=code-block-copy-options]') as HTMLElement;
  const main = block.querySelector('[data-slot=code-block-copy]') as HTMLButtonElement;
  return { block, group, main };
}

/**
 * Rests the pointer on `target` until `isOpen`. A hover that came before the
 * page was ready is lost, and the delay runs long on a loaded machine, so it
 * hovers again. It returns as soon as `isOpen`, while the motion still runs.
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
 * Two copy options: a click copies the shown command at once. Rest the pointer
 * on the copy button and the other version slides out of it toward the start
 * edge. The copy button never moves.
 */
export const TwoCopyOptions: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS.slice(0, 2),
  },
  beforeEach: recordClipboard,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { group, main } = copyParts(canvasElement);
    // A reflex click copies what the block shows and opens nothing. A plain
    // click: userEvent's focus counts as a keyboard focus, which opens them.
    main.click();
    await waitFor(() => expect(lastWrite()).toBe(NPM_CREATE.value));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Copied for npm'));
    await expect(group).not.toHaveAttribute('data-open');
    await userEvent.unhover(main);
    await expect(canvas.getByRole('button', { name: 'Copy for pnpm', hidden: true })).toBeDefined();
  },
};

/**
 * Four copy options. The pointer rests on the copy button for the tooltip
 * delay, then the three other versions slide out. Each one copies its own
 * version and names it in the feedback. The copy button keeps its place and
 * stays on top during and after the motion.
 */
export const FourCopyOptions: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
  },
  beforeEach: recordClipboard,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { group, main } = copyParts(canvasElement);
    const rest = main.getBoundingClientRect();
    await hoverUntil(main, () => group.hasAttribute('data-open'));
    // Mid-way through the slide and once it settles, the button is where it was.
    await expectCopyButtonOnTop(main);
    await expect(main.getBoundingClientRect().toJSON()).toEqual(rest.toJSON());
    await new Promise((resolve) => setTimeout(resolve, 400));
    await expectCopyButtonOnTop(main);
    await expect(main.getBoundingClientRect().toJSON()).toEqual(rest.toJSON());

    // The option next to the button keeps its own clicks up to its end edge:
    // the copy button's widened click area does not cover it.
    const nearest = canvas.getByRole('button', { name: 'Copy for bun' });
    const edge = nearest.getBoundingClientRect();
    await expect(nearest.contains(document.elementFromPoint(edge.right - 2, edge.top + edge.height / 2))).toBe(true);

    await userEvent.click(canvas.getByRole('button', { name: 'Copy for pnpm' }));
    await waitFor(() => expect(lastWrite()).toBe(PNPM_CREATE.value));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Copied for pnpm'));
    await expect(canvas.getByRole('button', { name: 'Copied for pnpm' })).toBeVisible();
    // The visible feedback: the tooltip stays open and swaps its label in place.
    await expectTooltipLabel('Copied for pnpm');

    // The button still copies the shown command while the options are open.
    await userEvent.click(main);
    await waitFor(() => expect(lastWrite()).toBe(NPM_CREATE.value));
    await expectTooltipLabel('Copied for npm');

    await userEvent.unhover(group);
    await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
  },
};

/**
 * The keyboard path: focus on the copy button shows the options at once,
 * without motion. Enter copies the shown command; the arrow toward the start
 * edge walks into the options, Enter copies one, Escape closes them and
 * returns to the button.
 */
export const CopyOptionsKeyboard: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
  },
  beforeEach: recordClipboard,
  play: async ({ canvasElement }) => {
    const { group, main } = copyParts(canvasElement);
    await userEvent.tab();
    await expect(main).toHaveFocus();
    await waitFor(() => expect(group).toHaveAttribute('data-open'));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(lastWrite()).toBe(NPM_CREATE.value));
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName('Copy for bun'));
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName('Copy for yarn'));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(lastWrite()).toBe(YARN_CREATE.value));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(group).not.toHaveAttribute('data-open'));
    await expect(main).toHaveFocus();
  },
};

/**
 * Copy options next to the package-manager tabs. The tabs pick the shown
 * command; the copy button copies it, and the slide-out offers the versions
 * the tabs do not show.
 */
export const CopyOptionsWithTabs: Story = {
  args: {
    language: 'bash',
    packageManagerSwitcher: true,
    children: 'npm install @vendure/core',
    copyOptions: [
      { label: 'npm', value: 'npm install @vendure/core' },
      { label: 'pnpm', value: 'pnpm add @vendure/core' },
      { label: 'yarn', value: 'yarn add @vendure/core' },
      { label: 'bun', value: 'bun add @vendure/core' },
    ],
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
 * a second opens the options without copying; a tap on an option copies it,
 * and a tap outside closes them.
 */
export const CopyOptionsTouch: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
  },
  beforeEach: recordClipboard,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { group, main } = copyParts(canvasElement);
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

    canvas.getByRole('button', { name: 'Copy for yarn' }).click();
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

/** Copy options next to extra toolbar actions. The options cover the actions while open. */
export const CopyOptionsWithActions: Story = {
  args: {
    language: 'bash',
    children: NPM_CREATE.value,
    copyOptions: CREATE_COMMANDS,
    actions: <CodeBlockAction icon={<SparklesIcon className="size-4" />} label="Explain" onClick={() => {}} />,
  },
  render: (args) => (
    <div className="w-[420px]">
      <CodeBlock {...args} />
    </div>
  ),
};

/** Four copy options and the package-manager tabs in a narrow block: the open options cover the tabs. */
export const CopyOptionsWithTabsNarrow: Story = {
  args: { ...CopyOptionsWithTabs.args },
  render: (args) => (
    <div className="w-[420px]">
      <CodeBlock {...args} />
    </div>
  ),
};
