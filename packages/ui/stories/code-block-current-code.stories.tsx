import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { expect, spyOn, waitFor, within } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';
import { CodeBlock } from '../src/components/molecules/code-block.tsx';
import { getHighlighter } from '../src/lib/highlight.ts';

const initialCode = 'gh repo create example-shop --private';
let nextRun = 0;

function snippets(run: number) {
  const suffix = run === 1 ? '' : `-${run}`;
  return {
    currentCode: `gh repo create example-owner${suffix}/example-shop --private`,
    failedCode: `echo "<example${suffix}> &"`,
  };
}

const meta = {
  title: 'Molecules/CodeBlock/Current code',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function UpdatingCommand() {
  // Shiki caches by code and language, including rejected requests. Give each
  // Storybook replay fresh inputs so it can control when the requests settle.
  const [run] = useState(() => ++nextRun);
  const { currentCode, failedCode } = snippets(run);
  const [code, setCode] = useState(initialCode);
  const [language, setLanguage] = useState('bash');

  return (
    <div data-run={run} className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setCode(currentCode)}>
          Add repository owner
        </Button>
        <Button variant="outline" onClick={() => setLanguage(language === 'bash' ? 'text' : 'bash')}>
          Switch language
        </Button>
        <Button variant="outline" onClick={() => setCode(failedCode)}>
          Show another command
        </Button>
      </div>
      <CodeBlock language={language}>{code}</CodeBlock>
    </div>
  );
}

export const UpdatesWhileHighlighting: Story = {
  render: () => <UpdatingCommand />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const readCode = () => canvasElement.querySelector('pre code');
    const isHighlighted = () => Boolean(canvasElement.querySelector('pre.shiki-themes'));
    await waitFor(() => expect(isHighlighted()).toBe(true), { timeout: 5000 });

    const { currentCode, failedCode } = snippets(Number(canvasElement.querySelector('[data-run]')?.getAttribute('data-run')));
    const highlighter = await getHighlighter();
    const codeToHtml = highlighter.codeToHtml.bind(highlighter);
    const oldRequest = Promise.withResolvers<void>();
    const newRequest = Promise.withResolvers<void>();
    const failedRequest = Promise.withResolvers<void>();
    const highlight = spyOn(highlighter, 'codeToHtml').mockImplementation((code, options) => {
      // The highlight helper adopts the result in a promise. Defer that result
      // here so the test decides exactly when each request settles.
      if (code !== currentCode && code !== failedCode) return codeToHtml(code, options);
      const request = code === failedCode ? failedRequest : options.lang === 'bash' ? oldRequest : newRequest;
      return request.promise.then(() => codeToHtml(code, options)) as unknown as string;
    });
    const reportError = spyOn(console, 'error');

    try {
      await step('Show current text on the first commit', async () => {
        flushSync(() => canvas.getByRole('button', { name: 'Add repository owner' }).click());
        await expect(readCode()).toHaveTextContent(currentCode);
        await expect(isHighlighted()).toBe(false);
      });

      await step('Keep the same text while highlighting a different language', async () => {
        flushSync(() => canvas.getByRole('button', { name: 'Switch language' }).click());
        await expect(readCode()).toHaveTextContent(currentCode);
        await expect(isHighlighted()).toBe(false);
        await waitFor(() => expect(highlight).toHaveBeenCalledTimes(2));

        newRequest.resolve();
        await waitFor(() => expect(isHighlighted()).toBe(true));
        const currentHtml = readCode()?.innerHTML;

        oldRequest.resolve();
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
        await expect(readCode()?.innerHTML).toBe(currentHtml);

        flushSync(() => canvas.getByRole('button', { name: 'Switch language' }).click());
        await expect(isHighlighted()).toBe(false);
        await waitFor(() => expect(isHighlighted()).toBe(true));
        await expect(readCode()?.innerHTML).not.toBe(currentHtml);
      });

      await step('Keep escaped current text when highlighting fails', async () => {
        flushSync(() => canvas.getByRole('button', { name: 'Show another command' }).click());
        await expect(readCode()).toHaveTextContent(failedCode);
        await expect(isHighlighted()).toBe(false);
        await waitFor(() => expect(highlight).toHaveBeenCalledTimes(3));
        const error = new Error('Highlight unavailable');
        failedRequest.reject(error);
        await waitFor(() => expect(reportError).toHaveBeenCalledWith('Shiki highlighting failed:', error));
        await waitFor(() => expect(readCode()?.querySelector('.line')).toBeNull());
        await expect(readCode()).toHaveTextContent(failedCode);
        await expect(readCode()?.innerHTML).toContain('&lt;example');
        await expect(isHighlighted()).toBe(false);

        flushSync(() => canvas.getByRole('button', { name: 'Add repository owner' }).click());
        await waitFor(() => expect(isHighlighted()).toBe(true));
      });
    } finally {
      highlight.mockRestore();
      reportError.mockRestore();
    }
  },
};
