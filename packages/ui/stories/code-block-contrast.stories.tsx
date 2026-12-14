import type { Meta, StoryObj } from '@storybook/react';
import { expect, waitFor } from 'storybook/test';
import { CodeBlock } from '../src/components/molecules/code-block.tsx';
import { githubLightReplacements } from '../src/lib/syntax-colors.ts';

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

// The smoke test measures the contrast. This checks that the highlighter uses
// the replacements. It reads the inline color, which is the light one in both
// themes. Each story sets it: the test runner ignores a `play` set on `meta`.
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
