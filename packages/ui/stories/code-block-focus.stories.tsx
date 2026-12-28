import type { Meta, StoryObj } from '@storybook/react';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { expect, waitFor } from 'storybook/test';
import { CodeBlock } from '../src/components/molecules/code-block.tsx';

const meta = {
  title: 'Molecules/CodeBlock/Focus',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

// Each key press renders the page again. The code and language stay the same.
function RendersOnKeyPress() {
  const [presses, setPresses] = useState(0);

  useEffect(() => {
    const count = () => setPresses((value) => value + 1);
    window.addEventListener('keydown', count);
    return () => window.removeEventListener('keydown', count);
  }, []);

  return (
    <div data-presses={presses} className="w-full max-w-2xl">
      <CodeBlock language="bash">echo hello</CodeBlock>
    </div>
  );
}

export const KeepsFocusWhenThePageRendersAgain: Story = {
  render: () => <RendersOnKeyPress />,
  play: async ({ canvasElement }) => {
    const findCode = () => canvasElement.querySelector<HTMLPreElement>('pre.shiki-themes');
    await waitFor(() => expect(findCode()?.tabIndex).toBe(0), { timeout: 5000 });
    const code = findCode() as HTMLPreElement;
    code.focus();
    await expect(code).toHaveFocus();

    flushSync(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' })));

    await expect(canvasElement.querySelector('[data-presses]')).toHaveAttribute('data-presses', '1');
    await expect(code.isConnected).toBe(true);
    await expect(code).toHaveFocus();
  },
};
