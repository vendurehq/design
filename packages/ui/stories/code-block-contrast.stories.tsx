import type { Meta, StoryObj } from '@storybook/react';
import { expect, waitFor } from 'storybook/test';
import { CodeBlock } from '../src/components/molecules/code-block.tsx';

const SNIPPET = `const before = 1;
const port = 3000; // [!code highlight]`;

const meta = {
  title: 'Molecules/CodeBlock/Contrast',
  component: CodeBlock,
} satisfies Meta<typeof CodeBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

// The same keyword on a plain line and on a highlighted line. It has one color,
// which stays readable on both.
export const HighlightedLine: Story = {
  args: { language: 'typescript', children: SNIPPET },
  render: (args) => (
    <div className="w-full max-w-2xl">
      <CodeBlock {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('pre.shiki-themes')).not.toBeNull(), {
      timeout: 5000,
    });
    const lines = [...canvasElement.querySelectorAll('.line')];
    await expect(lines.map((line) => line.classList.contains('highlighted'))).toEqual([
      false,
      true,
    ]);
    const keywords = lines.map((line) => line.querySelector('span') as HTMLElement);
    await expect(keywords.map((keyword) => keyword.textContent)).toEqual(['const', 'const']);
    const [plain, highlighted] = keywords.map((keyword) => getComputedStyle(keyword).color);
    await expect(highlighted).toBe(plain);
  },
};
