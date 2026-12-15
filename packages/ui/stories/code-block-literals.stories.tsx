import type { Meta, StoryObj } from '@storybook/react';
import { useSyncExternalStore } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { CodeBlock } from '../src/components/molecules/code-block.tsx';

// Text in a string or a multiline literal can look like a `[!code ...]`
// annotation. The block shows it as code, without a tint, and copies it. Each
// example sits next to a real annotation as a control. These stories replace
// `navigator.clipboard` with a recorder, so they never touch the real clipboard.

const copies = new Map<string, string>();
let activeExample: string | undefined;
const listeners = new Set<() => void>();

function recordClipboard() {
  copies.clear();
  activeExample = undefined;
  const record = (text: string) => {
    if (activeExample) copies.set(activeExample, text);
    for (const listener of listeners) listener();
  };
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
  return () => {
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else Reflect.deleteProperty(navigator, 'clipboard');
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

interface Example {
  id: string;
  title: string;
  language: string;
  code: string;
  /** The text the block shows and the clipboard gets. */
  shown: string;
  /**
   * The exact text on screen when it differs from `shown`. Shiki keeps the
   * space before a comment it removes, so the line ends in that space.
   */
  rendered?: string;
  /** The class of each shown line. */
  lines: string[];
}

function ExampleBlock({ id, title, language, code }: Example) {
  const copied = useSyncExternalStore(subscribe, () => copies.get(id));
  return (
    <section
      data-example={id}
      aria-label={title}
      className="flex min-w-0 flex-col gap-2"
      onClickCapture={() => {
        activeExample = id;
      }}
    >
      <h3 className="text-sm font-medium">{title}</h3>
      <CodeBlock language={language}>{code}</CodeBlock>
      <p className="text-muted-foreground text-xs">Text passed to the clipboard</p>
      <pre
        data-testid="copied-text"
        tabIndex={0}
        className="bg-muted min-h-10 overflow-x-auto rounded-md p-3 font-mono text-xs"
      >
        {copied ?? 'Nothing copied yet'}
      </pre>
    </section>
  );
}

function Pairs({ examples }: { examples: Example[] }) {
  return (
    <div className="grid w-full max-w-5xl grid-cols-1 gap-6 md:grid-cols-2">
      {examples.map((example) => (
        <ExampleBlock key={example.id} {...example} />
      ))}
    </div>
  );
}

const meta = {
  title: 'Molecules/CodeBlock/Literal markers',
  component: Pairs,
  beforeEach: recordClipboard,
} satisfies Meta<typeof Pairs>;

export default meta;
type Story = StoryObj<typeof meta>;

const shownText = (block: HTMLElement) =>
  [...block.querySelectorAll<HTMLElement>('pre.shiki .line')].map((line) => line.textContent);

const lineClasses = (block: HTMLElement) =>
  [...block.querySelectorAll<HTMLElement>('pre.shiki .line')].map((line) => line.className);

/** Checks the shown text, the line tints, a browser selection and the copied text of each example. */
async function checkExamples(canvasElement: HTMLElement, examples: Example[]) {
  for (const example of examples) {
    const block = canvasElement.querySelector<HTMLElement>(`[data-example="${example.id}"]`);
    if (!block) throw new Error(`Missing example ${example.id}`);
    await waitFor(() => expect(block.querySelector('pre.shiki-themes')).not.toBeNull(), {
      timeout: 5000,
    });
    const rendered = example.rendered ?? example.shown;
    await expect(shownText(block)).toEqual(rendered.split('\n'));
    await expect(lineClasses(block)).toEqual(example.lines);

    const code = block.querySelector('pre.shiki code');
    const selection = window.getSelection();
    selection?.selectAllChildren(code as Node);
    await expect(selection?.toString()).toBe(rendered);
    selection?.removeAllRanges();

    await userEvent.click(within(block).getByRole('button', { name: /^(copy|copied)/i }));
    await waitFor(() => expect(copies.get(example.id)).toBe(example.shown));
  }
}

const quotedStrings: Example[] = [
  {
    id: 'quoted',
    title: 'Marker inside a quoted argument',
    language: 'bash',
    code: 'echo "# [!code ++]"',
    shown: 'echo "# [!code ++]"',
    lines: ['line'],
  },
  {
    id: 'quoted-control',
    title: 'Control: a real added-line annotation',
    language: 'bash',
    code: 'echo done # [!code ++]',
    shown: 'echo done',
    lines: ['line diff add'],
  },
  {
    id: 'escaped',
    title: 'Marker after an escaped quote',
    language: 'bash',
    code: String.raw`echo "say \"hi\" # [!code highlight]"`,
    shown: String.raw`echo "say \"hi\" # [!code highlight]"`,
    lines: ['line'],
  },
  {
    id: 'mixed',
    title: 'Quoted marker, then a real annotation',
    language: 'bash',
    code: `echo "# [!code ++]" '[!code focus]' # [!code highlight]`,
    shown: `echo "# [!code ++]" '[!code focus]'`,
    lines: ['line highlighted'],
  },
];

/** A marker inside a shell string stays visible and untinted. A real annotation still tints its line. */
export const QuotedStrings: Story = {
  args: { examples: quotedStrings },
  play: ({ canvasElement }) => checkExamples(canvasElement, quotedStrings),
};

const multilineLiterals: Example[] = [
  {
    id: 'template',
    title: 'Marker line inside a template literal',
    language: 'ts',
    code: 'const notes = `\n  Release 3.1\n  // [!code highlight]\n`;',
    shown: 'const notes = `\n  Release 3.1\n  // [!code highlight]\n`;',
    lines: ['line', 'line', 'line', 'line'],
  },
  {
    id: 'template-control',
    title: 'Control: a real highlight after the literal',
    language: 'ts',
    code: 'const notes = `\n  Release 3.1\n`; // [!code highlight]',
    shown: 'const notes = `\n  Release 3.1\n`;',
    rendered: 'const notes = `\n  Release 3.1\n`; ',
    lines: ['line', 'line', 'line highlighted'],
  },
  {
    id: 'jsx',
    title: 'Marker in JSX text',
    language: 'tsx',
    code: '<p>\n  // [!code error]\n  <b>Saved</b> {/* [!code --] */}\n</p>',
    shown: '<p>\n  // [!code error]\n  <b>Saved</b>\n</p>',
    rendered: '<p>\n  // [!code error]\n  <b>Saved</b> \n</p>',
    lines: ['line', 'line', 'line diff remove', 'line'],
  },
  {
    id: 'docstring',
    title: 'Marker in a Python docstring, then a real focus',
    language: 'py',
    code: 'def run():\n    """\n    # [!code ++]\n    """\n    return 1  # [!code focus]',
    shown: 'def run():\n    """\n    # [!code ++]\n    """\n    return 1',
    lines: ['line', 'line', 'line', 'line', 'line focused'],
  },
];

/** A line of a multiline literal stays in the block. Real annotations around it still apply. */
export const MultilineLiterals: Story = {
  args: { examples: multilineLiterals },
  play: ({ canvasElement }) => checkExamples(canvasElement, multilineLiterals),
};
