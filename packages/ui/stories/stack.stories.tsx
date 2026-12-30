import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from 'storybook/test';
import { Avatar, AvatarFallback } from '../src/components/atoms/avatar.tsx';
import { Button } from '../src/components/atoms/button.tsx';
import { Card, CardContent, CardHeader, CardTitle } from '../src/components/atoms/card.tsx';
import { Inline } from '../src/components/molecules/inline.tsx';
import { Stack } from '../src/components/molecules/stack.tsx';
import { Text } from '../src/components/molecules/text.tsx';

const meta = {
  title: 'Molecules/Stack',
  component: Stack,
  tags: ['autodocs'],
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

// The defaults: the field gap (16px), stretched.
export const Default: Story = {
  render: (args) => (
    <div className="max-w-sm">
      <Stack {...args}>
        {['Shipping', 'Payment'].map((title) => (
          <Card key={title}>
            <CardHeader>
              <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>Not set up yet.</CardContent>
          </Card>
        ))}
      </Stack>
    </div>
  ),
};

// 16px between the picture and its column, 12px between the actions and the
// hint, 8px between the actions.
function ProfilePicture({ hasPicture }: { hasPicture: boolean }) {
  return (
    <Inline gap="field">
      <Avatar size="lg">
        <AvatarFallback>AJ</AvatarFallback>
      </Avatar>
      <Stack gap="item" align="start">
        <Inline>
          <Button variant="outline" size="sm">
            {hasPicture ? 'Change picture' : 'Upload picture'}
          </Button>
          {hasPicture ? (
            <Button variant="ghost" size="sm">
              Remove
            </Button>
          ) : null}
        </Inline>
        <Text as="p" variant="caption" subdued>
          JPG or PNG, up to 2 MB.
        </Text>
      </Stack>
    </Inline>
  );
}

// The space between two boxes of the rendered page.
const gapX = (a: Element, b: Element) =>
  b.getBoundingClientRect().left - a.getBoundingClientRect().right;
const gapY = (a: Element, b: Element) =>
  b.getBoundingClientRect().top - a.getBoundingClientRect().bottom;

export const ProfilePictureWithOneAction: Story = {
  render: () => <ProfilePicture hasPicture={false} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const upload = canvas.getByRole('button', { name: 'Upload picture' });
    const hint = canvas.getByText('JPG or PNG, up to 2 MB.');
    const column = hint.parentElement as HTMLElement;
    await expect(canvas.getAllByRole('button')).toHaveLength(1);
    await expect(gapX(column.previousElementSibling as Element, column)).toBe(16);
    await expect(gapY(upload.parentElement as Element, hint)).toBe(12);
  },
};

export const ProfilePictureWithTwoActions: Story = {
  render: () => <ProfilePicture hasPicture />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const change = canvas.getByRole('button', { name: 'Change picture' });
    const remove = canvas.getByRole('button', { name: 'Remove' });
    const hint = canvas.getByText('JPG or PNG, up to 2 MB.');
    const column = hint.parentElement as HTMLElement;
    await expect(gapX(column.previousElementSibling as Element, column)).toBe(16);
    await expect(gapY(change.parentElement as Element, hint)).toBe(12);
    await expect(gapX(change, remove)).toBe(8);
  },
};
