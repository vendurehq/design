import type { Meta, StoryObj } from '@storybook/react';
import { expect, waitFor } from 'storybook/test';
import { CodeBlock } from '../src/components/molecules/code-block.tsx';
import { githubLightReplacements } from '../src/lib/syntax-colors.ts';
import { type Channels, contrast, paint } from './contrast.ts';

// One line with each color that CodeBlock replaces in the light theme: a
// keyword, a parameter, a tag and a comment.
const LINE = 'const Price = (amount: Money) => <b>{amount}</b>; // gross';
const REPLACED_TOKENS = ['const', 'amount', 'b', '// gross'];

const meta = {
  title: 'Molecules/CodeBlock/Contrast',
  component: CodeBlock,
  args: { language: 'tsx' },
  render: (args) => (
    <div className="w-full max-w-2xl">
      <CodeBlock {...args} />
    </div>
  ),
} satisfies Meta<typeof CodeBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

// The accessibility scan measures the contrast, but skips a one-letter token
// such as the tag. This checks that the highlighter uses every replacement. It
// reads the inline color, which is the light one in both themes.
const usesReplacements: Story['play'] = async ({ canvasElement }) => {
  await waitFor(() => expect(canvasElement.querySelector('pre.shiki-themes')).not.toBeNull(), {
    timeout: 5000,
  });
  const replacements = Object.values(githubLightReplacements);
  for (const line of canvasElement.querySelectorAll('.line')) {
    const tokens = [...line.querySelectorAll('span')];
    const colors = REPLACED_TOKENS.map((text) =>
      tokens
        .find((token) => token.textContent?.trim() === text)
        ?.getAttribute('style')
        ?.match(/^color:([^;]+)/)?.[1],
    );
    await expect(new Set(colors)).toEqual(new Set(replacements));
  }
};

// The same code on a plain line and on a highlighted line.
export const HighlightedLine: Story = {
  args: { children: `${LINE}\n${LINE} [!code highlight]` },
  play: usesReplacements,
};

// The same code on a plain line, a removed line and an added line.
export const DiffLines: Story = {
  args: { children: `${LINE}\n${LINE} [!code --]\n${LINE} [!code ++]` },
  play: usesReplacements,
};

// A highlighted word in each replaced color, and in the plain text color.
const WORD_NOTATIONS = `// [!code word:const]
// [!code word:amount]
// [!code word:b]
// [!code word:gross]`;
const HIGHLIGHTED_WORDS = ['const', 'amount', 'b', 'amount', 'b', 'gross'];

// The fills behind an element, from the code block to the element itself.
function fillBehind(element: Element): Channels {
  const fills: string[] = [];
  for (let node: Element | null = element; node; node = node.parentElement) {
    fills.unshift(getComputedStyle(node).backgroundColor);
    if (node.matches('[data-slot=code-block]')) break;
  }
  return paint(fills);
}

// Measures all the text of every line in light and dark mode. The accessibility
// scan skips a one-letter word, so it cannot replace this.
const readsOnEveryLine: Story['play'] = async ({ canvasElement, args }) => {
  await waitFor(() => expect(canvasElement.querySelector('pre.shiki-themes')).not.toBeNull(), {
    timeout: 5000,
  });
  const lines = [...canvasElement.querySelectorAll('.line')];
  const codeLines = args.children?.split('\n').filter((line) => line.startsWith(LINE));
  await expect(lines).toHaveLength(codeLines?.length ?? 0);

  const root = document.documentElement;
  const startsDark = root.classList.contains('dark');
  const tooFaint: string[] = [];
  try {
    for (const theme of ['light', 'dark']) {
      root.classList.toggle('dark', theme === 'dark');
      for (const line of lines) {
        const words = [...line.querySelectorAll('.highlighted-word')];
        await expect(words.map((word) => word.textContent)).toEqual(HIGHLIGHTED_WORDS);
        for (const word of words) {
          await expect(fillBehind(word)).not.toEqual(fillBehind(line));
        }
        for (const token of line.querySelectorAll('span')) {
          const ratio = contrast(paint([getComputedStyle(token).color]), fillBehind(token));
          if (ratio < 4.5) {
            tooFaint.push(`${theme} ${line.className} "${token.textContent}" ${ratio.toFixed(2)}`);
          }
        }
      }
    }
  } finally {
    root.classList.toggle('dark', startsDark);
  }
  await expect(tooFaint.join('\n')).toBe('');
};

// Highlighted words on a plain line and on a highlighted line.
export const HighlightedWords: Story = {
  args: { children: `${WORD_NOTATIONS}\n${LINE}\n${LINE} [!code highlight]` },
  play: readsOnEveryLine,
};

// Highlighted words on a plain line, a removed line and an added line.
export const HighlightedWordsOnDiffLines: Story = {
  args: { children: `${WORD_NOTATIONS}\n${LINE}\n${LINE} [!code --]\n${LINE} [!code ++]` },
  play: readsOnEveryLine,
};
