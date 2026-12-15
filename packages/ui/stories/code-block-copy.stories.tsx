import type { Meta, StoryObj } from '@storybook/react';
import { useState, useSyncExternalStore } from 'react';
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';
import { CodeBlock } from '../src/components/molecules/code-block.tsx';
import { setStoredPackageManager } from '../src/components/molecules/code-block/package-manager-storage.ts';
import { getHighlighter } from '../src/lib/highlight.ts';

// Copy leaves out the `[!code ...]` annotations that the highlighter hides.
// These stories replace `navigator.clipboard` with a recorder, so they show the
// exact text the component passes to it and never touch the real clipboard.

let writes: string[] = [];
let refuseWrites = false;
const listeners = new Set<() => void>();

function record(text: string) {
  if (refuseWrites) throw new Error('Clipboard refused');
  writes = [...writes, text];
  for (const listener of listeners) listener();
}

function recordClipboard() {
  writes = [];
  refuseWrites = false;
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (text: string) => record(text),
      write: async ([item]: ClipboardItem[]) => {
        const blob = await item?.getType('text/plain');
        record((await blob?.text()) ?? '');
      },
    },
  });
  setStoredPackageManager('npm');
  return () => {
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else Reflect.deleteProperty(navigator, 'clipboard');
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function CopiedText() {
  const text = useSyncExternalStore(subscribe, () => writes.at(-1));
  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground text-sm">Text passed to the clipboard (recorded by this story)</p>
      <pre
        data-testid="copied-text"
        // A long line scrolls, so the keyboard needs to reach it.
        tabIndex={0}
        className="bg-muted min-h-12 overflow-x-auto rounded-md p-4 font-mono text-sm"
      >
        {text ?? 'Nothing copied yet'}
      </pre>
    </div>
  );
}

const meta = {
  title: 'Molecules/CodeBlock/Copy',
  component: CodeBlock,
  beforeEach: recordClipboard,
  decorators: [
    (Story) => (
      <div className="flex w-full max-w-2xl flex-col gap-4">
        <Story />
        <CopiedText />
      </div>
    ),
  ],
} satisfies Meta<typeof CodeBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

const highlighted = (canvasElement: HTMLElement) =>
  waitFor(() => expect(canvasElement.querySelector('pre.shiki-themes')).not.toBeNull(), {
    timeout: 5000,
  });

const copyButton = (canvasElement: HTMLElement) =>
  within(canvasElement).getByRole('button', { name: /^(copy|copied)/i });

/** Waits for the highlight, copies, and checks the one text the clipboard got. */
async function expectCopied(canvasElement: HTMLElement, text: string) {
  await highlighted(canvasElement);
  await userEvent.click(copyButton(canvasElement));
  await waitFor(() => expect(writes).toEqual([text]));
}

/** Highlighted, added and removed lines. Ordinary comments, indentation and blank lines stay. */
export const AnnotatedLines: Story = {
  args: {
    language: 'ts',
    filename: 'vendure-config.ts',
    children: `export const config = {
  // Keep this comment
  port: 3000, // [!code highlight]

  hostname: 'localhost', // [!code --]
  hostname: '0.0.0.0', // [!code ++]
  apiPath: 'shop-api', // Public API
};`,
  },
  play: ({ canvasElement }) =>
    expectCopied(
      canvasElement,
      `export const config = {
  // Keep this comment
  port: 3000,

  hostname: 'localhost',
  hostname: '0.0.0.0',
  apiPath: 'shop-api', // Public API
};`,
    ),
};

/** A word annotation has its own line. The line disappears from the block and from the copied text. */
export const AnnotatedWords: Story = {
  args: {
    language: 'ts',
    children: `// [!code word:channel]
const channel = await findChannel(ctx);

// [!code word:order:1]
const order = await findOrder(ctx, channel.id);`,
  },
  play: ({ canvasElement }) =>
    expectCopied(
      canvasElement,
      `const channel = await findChannel(ctx);

const order = await findOrder(ctx, channel.id);`,
    ),
};

/** Text in quotes and unknown annotations are part of the code. */
export const LiteralMarkers: Story = {
  args: {
    language: 'bash',
    children: `echo "# [!code ++]" >> notes.txt
echo '# [!code highlight]' # [!code highlight]
pnpm build # [!code later]`,
  },
  play: ({ canvasElement }) =>
    expectCopied(
      canvasElement,
      `echo "# [!code ++]" >> notes.txt
echo '# [!code highlight]'
pnpm build # [!code later]`,
    ),
};

/** Each copy option copies its value exactly as given. Versions made from the code leave out its annotations. */
export const CopyOptions: Story = {
  args: {
    language: 'bash',
    children: 'npm install @vendure/core # [!code highlight]',
    copyOptions: [
      { label: 'Core', value: 'npm install @vendure/core # [!code highlight]' },
      { label: 'Email', value: 'npm install @vendure/email-plugin # [!code ++]' },
    ],
  },
  render: (args) => (
    <>
      <CodeBlock {...args} />
      <CodeBlock language="bash" packageManagerSwitcher>
        {args.children}
      </CodeBlock>
    </>
  ),
  play: async ({ canvasElement, step }) => {
    const blocks = canvasElement.querySelectorAll<HTMLElement>('[data-slot=code-block]');
    const press = (block: HTMLElement | undefined, name: string) =>
      within(block as HTMLElement).getByRole('button', { name, hidden: true }).click();
    const last = (text: string) => waitFor(() => expect(writes.at(-1)).toBe(text));
    await highlighted(canvasElement);

    await step('Explicit values stay exact', async () => {
      press(blocks[0], 'Copy for Core');
      await last('npm install @vendure/core # [!code highlight]');
      press(blocks[0], 'Copy for Email');
      await last('npm install @vendure/email-plugin # [!code ++]');
    });
    await step('Versions made from the code have no annotations', async () => {
      const main = blocks[1]?.querySelector<HTMLButtonElement>('[data-slot=code-block-copy]');
      main?.click();
      await last('npm install @vendure/core');
      press(blocks[1], 'Copy for pnpm');
      await last('pnpm add @vendure/core');
      setStoredPackageManager('npm');
    });
  },
};

const longCode = (annotation: string) =>
  Array.from(
    { length: 60 },
    (_, i) => `line${i} = '${'long '.repeat(i === 50 ? 40 : 1)}';${i % 25 === 0 ? annotation : ''}`,
  ).join('\n');

/** A collapsed block copies all of its lines. Enter on the copy button works like a click. */
export const CollapsedBlock: Story = {
  args: { language: 'ts', children: longCode(' // [!code highlight]') },
  play: async ({ canvasElement }) => {
    await highlighted(canvasElement);
    copyButton(canvasElement).focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(writes).toEqual([longCode('')]));
    await waitFor(() => expect(copyButton(canvasElement)).toHaveAccessibleName('Copied!'));

    await userEvent.click(within(canvasElement).getByRole('button', { name: /more lines/ }));
    await userEvent.click(copyButton(canvasElement));
    await waitFor(() => expect(writes).toEqual([longCode(''), longCode('')]));
  },
};

// Shiki results are cached by code, including failures. Each replay needs new code.
let nextRun = 0;

function snippets(run: number) {
  return {
    first: { language: 'ts', code: `first(${run}); // [!code highlight]` },
    second: { language: 'bash', code: `second ${run} # [!code ++]` },
    plain: { language: 'ts', code: `plain(${run});` },
    broken: { language: 'ts', code: `broken(${run}); // [!code highlight]` },
  };
}

function ChangingSnippet() {
  const [run] = useState(() => ++nextRun);
  const all = snippets(run);
  const [name, setName] = useState<keyof typeof all>('plain');
  return (
    <div data-run={run} className="flex flex-col gap-4">
      <div className="flex gap-2">
        {(Object.keys(all) as (keyof typeof all)[]).map((key) => (
          <Button key={key} variant="outline" onClick={() => setName(key)}>
            Show {key}
          </Button>
        ))}
      </div>
      <CodeBlock language={all[name].language}>{all[name].code}</CodeBlock>
    </div>
  );
}

/**
 * A copy before the highlight is ready waits for it. The clipboard ends with the
 * snippet of the last click. When the highlight fails, the block shows the
 * annotations, and the copied text has them too.
 */
export const CopyWhileHighlighting: Story = {
  render: () => <ChangingSnippet />,
  play: async ({ canvasElement, step }) => {
    const run = Number(canvasElement.querySelector('[data-run]')?.getAttribute('data-run'));
    const { first, second, plain, broken } = snippets(run);
    await highlighted(canvasElement);
    const highlighter = await getHighlighter();
    const codeToHtml = highlighter.codeToHtml.bind(highlighter);
    const requests = new Map(
      [first, second, broken].map(({ code }) => [code, Promise.withResolvers<void>()]),
    );
    const highlight = spyOn(highlighter, 'codeToHtml').mockImplementation((code, options) => {
      const request = requests.get(code);
      if (!request) return codeToHtml(code, options);
      return request.promise.then(() => codeToHtml(code, options)) as unknown as string;
    });
    const reportError = spyOn(console, 'error').mockImplementation(() => {});
    const show = (name: string) =>
      userEvent.click(within(canvasElement).getByRole('button', { name: `Show ${name}` }));
    const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

    try {
      await step('A later copy wins over one that still waits', async () => {
        await show('first');
        await userEvent.click(copyButton(canvasElement));
        await show('plain');
        await userEvent.click(copyButton(canvasElement));
        await waitFor(() => expect(writes.at(-1)).toBe(plain.code));
        requests.get(first.code)?.resolve();
        await settle();
        await expect(writes.at(-1)).toBe(plain.code);
      });

      await step('A copy that waits gets the snippet of its click', async () => {
        writes = [];
        await show('second');
        await userEvent.click(copyButton(canvasElement));
        await settle();
        await expect(writes).toEqual([]);
        requests.get(second.code)?.resolve();
        await waitFor(() => expect(writes).toEqual([`second ${run}`]));
      });

      await step('A failed highlight copies the code it shows', async () => {
        writes = [];
        await show('broken');
        requests.get(broken.code)?.reject(new Error('Highlight unavailable'));
        await waitFor(() => expect(reportError).toHaveBeenCalled());
        await userEvent.click(copyButton(canvasElement));
        await waitFor(() => expect(writes).toEqual([broken.code]));
      });
    } finally {
      highlight.mockRestore();
      reportError.mockRestore();
    }
  },
};

let copied = 0;
let failed = 0;

/** The callbacks and the copied icon follow the result of the clipboard write. */
export const Feedback: Story = {
  args: {
    language: 'ts',
    children: 'run(); // [!code focus]',
    onCopied: () => {
      copied += 1;
    },
    onCopyError: () => {
      failed += 1;
    },
  },
  play: async ({ canvasElement }) => {
    copied = 0;
    failed = 0;
    await highlighted(canvasElement);
    refuseWrites = true;
    await userEvent.click(copyButton(canvasElement));
    await waitFor(() => expect([copied, failed]).toEqual([0, 1]));
    await expect(copyButton(canvasElement)).toHaveAccessibleName('Copy code');

    refuseWrites = false;
    await userEvent.click(copyButton(canvasElement));
    await waitFor(() => expect([copied, failed]).toEqual([1, 1]));
    await expect(writes).toEqual(['run();']);
    await waitFor(() => expect(copyButton(canvasElement)).toHaveAccessibleName('Copied!'));
  },
};
