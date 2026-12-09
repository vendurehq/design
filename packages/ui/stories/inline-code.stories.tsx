import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from 'storybook/test';
import { Card, CardContent } from '../src/components/atoms/card.tsx';
import { InlineCode } from '../src/components/molecules/inline-code.tsx';

const meta = {
  title: 'Molecules/InlineCode',
  component: InlineCode,
  tags: ['autodocs'],
  args: { children: 'runMigrations' },
  argTypes: {
    children: { control: 'text' },
  },
} satisfies Meta<typeof InlineCode>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

// The usual case: a token named inside a sentence.
export const InProse: Story = {
  render: () => (
    <p className="max-w-md text-sm">
      Set <InlineCode>runMigrations</InlineCode> to <InlineCode>true</InlineCode> in{' '}
      <InlineCode>vendure-config.ts</InlineCode>, then restart the server.
    </p>
  ),
};

const longConfigKey = 'VENDURE_STOREFRONT_ORDER_CONFIRMATION_EMAIL_TEMPLATE_OVERRIDE';

export const LongValue: Story = {
  render: () => (
    <p className="max-w-3xs text-sm">
      Set <InlineCode>{longConfigKey}</InlineCode> to override the order confirmation email template.
    </p>
  ),
  play: async ({ canvasElement }) => {
    const code = within(canvasElement).getByText(longConfigKey);
    const paragraph = within(canvasElement).getByRole('paragraph');

    await expect(code.getClientRects().length).toBeGreaterThan(1);
    await expect(paragraph.scrollWidth).toBeLessThanOrEqual(paragraph.clientWidth);
  },
};

// The text stays `foreground`, so it keeps full contrast in secondary copy.
export const InMutedText: Story = {
  render: () => (
    <p className="text-muted-foreground max-w-md text-sm">
      Install <InlineCode>@vendure/email-plugin</InlineCode> to send order confirmations.
    </p>
  ),
};

// The fill tints whatever it sits on, so it reads on a card as well as on the page.
export const OnCard: Story = {
  render: () => (
    <Card className="max-w-md">
      <CardContent className="text-sm">
        The API key needs the <InlineCode>ReadCatalog</InlineCode> permission.
      </CardContent>
    </Card>
  ),
};
