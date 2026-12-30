import type { Meta, StoryObj } from '@storybook/react';
import { expect } from 'storybook/test';
import { ChevronRightIcon } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardCount,
  CardDescription,
  CardAction,
  CardContent,
  CardFooter,
  CardRows,
  CardRow,
} from '../src/components/atoms/card.tsx';
import { Button } from '../src/components/atoms/button.tsx';
import { StatusBadge } from '../src/components/molecules/status-badge.tsx';
import { expectPx } from './pixel.ts';

const meta = {
  title: 'Atoms/Data Display/Card',
  component: Card,
  tags: ['autodocs'],
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Card className="w-[380px]">
      <CardHeader>
        <CardTitle>Team Members</CardTitle>
        <CardDescription>Manage your team and their account permissions.</CardDescription>
        <CardAction>
          <Button size="sm">Add Member</Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p>You have 3 team members across 2 roles.</p>
      </CardContent>
      <CardFooter>
        <Button variant="outline">View All</Button>
      </CardFooter>
    </Card>
  ),
};

export const Small: Story = {
  render: () => (
    <Card size="sm" className="w-[320px]">
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>You have 4 unread messages.</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Check your inbox for the latest updates.</p>
      </CardContent>
      <CardFooter>
        <Button size="sm" variant="outline">
          Dismiss
        </Button>
      </CardFooter>
    </Card>
  ),
};

const deployments = [
  { id: 'a1f3c9e', message: 'Add the gift card checkout step', state: 'Live', tone: 'success', when: '2 min ago' },
  { id: '7b20d14', message: 'Raise the search index batch size', state: 'Superseded', tone: 'neutral', when: '1 hour ago' },
  { id: 'e94a0b2', message: 'Fix the tax zone fallback', state: 'Failed', tone: 'critical', when: 'Yesterday' },
] as const;

/**
 * A card whose body is a list: the title carries a CardCount, and CardRows runs
 * the rows edge to edge. Each row draws its own top border, so the header needs
 * no border-b, and the last row takes the card's bottom corners.
 */
export const WithRows: Story = {
  render: () => (
    <Card className="w-[520px]">
      <CardHeader>
        <CardTitle>
          Deployments <CardCount>{deployments.length}</CardCount>
        </CardTitle>
        <CardAction>
          <Button variant="outline" size="sm">
            View all
          </Button>
        </CardAction>
      </CardHeader>
      <CardRows role="list">
        {deployments.map((deployment) => (
          <CardRow key={deployment.id} role="listitem" className="hover:bg-accent">
            <span className="text-muted-foreground font-mono text-xs">{deployment.id}</span>
            <span className="min-w-0 flex-1 truncate">{deployment.message}</span>
            <StatusBadge tone={deployment.tone}>{deployment.state}</StatusBadge>
            <span className="text-muted-foreground w-20 text-right text-xs">{deployment.when}</span>
            <ChevronRightIcon aria-hidden="true" className="text-muted-foreground size-4" />
          </CardRow>
        ))}
      </CardRows>
    </Card>
  ),
  // The one-line header is one 48px row: the first row starts 48px below the
  // card's inner top edge, and the title sits on the row's centre line.
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>('[data-slot="card"]');
    const title = canvasElement.querySelector<HTMLElement>('[data-slot="card-title"]');
    const firstRow = canvasElement.querySelector<HTMLElement>('[data-slot="card-row"]');
    if (!card || !title || !firstRow) throw new Error('Card parts not rendered');
    const top = card.getBoundingClientRect().top + card.clientTop;
    const titleBox = title.getBoundingClientRect();
    await expectPx(firstRow.getBoundingClientRect().top - top, 48);
    await expectPx((titleBox.top + titleBox.bottom) / 2 - top, 24);
    // The count sits 10px after the last glyph of the title, also with the
    // space the JSX puts between them.
    const count = title.querySelector<HTMLElement>('[data-slot="card-count"]');
    const text = title.firstChild;
    if (!count || !text?.textContent) throw new Error('Title text or count not rendered');
    const glyphs = document.createRange();
    glyphs.setStart(text, 0);
    glyphs.setEnd(text, text.textContent.trimEnd().length);
    await expectPx(count.getBoundingClientRect().left - glyphs.getBoundingClientRect().right, 10, 'title to count');
  },
};

/** CardRows as the first child: no top padding, and the first row drops its border. */
export const RowsOnly: Story = {
  render: () => (
    <Card className="w-[360px]">
      <CardRows>
        <CardRow className="justify-between">
          <span>Region</span>
          <span className="text-foreground-secondary">Frankfurt</span>
        </CardRow>
        <CardRow className="justify-between">
          <span>Plan</span>
          <span className="text-foreground-secondary">Growth</span>
        </CardRow>
        <CardRow className="justify-between">
          <span>Replicas</span>
          <span className="text-foreground-secondary tabular-nums">3</span>
        </CardRow>
      </CardRows>
    </Card>
  ),
};

/** Rows followed by a footer: the footer carries its band border-t. */
export const RowsWithFooter: Story = {
  render: () => (
    <Card className="w-[360px]">
      <CardHeader>
        <CardTitle>
          Members <CardCount>2</CardCount>
        </CardTitle>
      </CardHeader>
      <CardRows>
        <CardRow>Ada Lovelace</CardRow>
        <CardRow>Grace Hopper</CardRow>
      </CardRows>
      <CardFooter className="border-t">
        <Button variant="outline" size="sm">
          Invite member
        </Button>
      </CardFooter>
    </Card>
  ),
};

// variant="accent" marks the one card that holds the live subject of the page,
// here the deployment that is building. The brand stays faint: a tinted border
// and a wash that fades out down the card. State inside it is a bare badge,
// not a chip, and every other card stays neutral.
export const Accent: Story = {
  render: () => (
    <div className="flex w-[560px] flex-col gap-4">
      <Card variant="accent">
        <CardHeader>
          <CardTitle>Current deployment</CardTitle>
          <CardAction>
            <StatusBadge tone="progress" appearance="bare">
              Building
            </StatusBadge>
          </CardAction>
        </CardHeader>
        <CardContent>
          <p className="text-foreground-secondary">Add the gift card checkout step · started 2 min ago</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Previous deployment</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-foreground-secondary">Fix the tax zone fallback · yesterday</p>
        </CardContent>
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [accent, plain] = canvasElement.querySelectorAll<HTMLElement>('[data-slot=card]');
    expect(getComputedStyle(accent!).backgroundImage).toContain('linear-gradient');
    expect(getComputedStyle(accent!).borderTopColor).not.toBe(getComputedStyle(plain!).borderTopColor);
    expect(getComputedStyle(plain!).backgroundImage).toBe('none');
  },
};

/**
 * A count that needs action takes a tone: `critical` for failures, `warning`
 * for rows that wait on the user. The count sits 10px after the title. The
 * card stays neutral; only the count is coloured.
 */
export const CountTone: Story = {
  render: () => (
    <div className="flex w-[520px] flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>
            Failed pushes <CardCount tone="critical">2</CardCount>
          </CardTitle>
        </CardHeader>
        <CardRows role="list">
          <CardRow role="listitem">Read the gift card prefix from the environment</CardRow>
          <CardRow role="listitem">Add the gift card balance to the customer account page</CardRow>
        </CardRows>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            Payments to review <CardCount tone="warning">1</CardCount>
          </CardTitle>
        </CardHeader>
        <CardRows role="list">
          <CardRow role="listitem">Order SB-2041 · flagged by the fraud check</CardRow>
        </CardRows>
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [critical, warning] = canvasElement.querySelectorAll<HTMLElement>('[data-slot=card-count]');
    const title = canvasElement.querySelector<HTMLElement>('[data-slot=card-title]');
    expect(getComputedStyle(critical!).color).not.toBe(getComputedStyle(warning!).color);
    expect(getComputedStyle(critical!).color).not.toBe(getComputedStyle(title!).color);
    // The title row's gap puts the count 10px after the title.
    expect(getComputedStyle(title!).columnGap).toBe('10px');
  },
};

const insightsHeader = (
  <CardHeader>
    <CardTitle>Order insights</CardTitle>
    <CardDescription>Revenue and orders for the selected period.</CardDescription>
    <CardAction>
      <Button size="sm" variant="outline">
        Last 30 days
      </Button>
      <Button size="sm" variant="outline">
        Export
      </Button>
    </CardAction>
  </CardHeader>
);

const insightsBody = (
  <CardContent>
    <p className="text-foreground-secondary">1,284 orders · 82,410 revenue</p>
  </CardContent>
);

/**
 * A header narrower than 20rem moves the action under the title and
 * description. The query runs on the card header, so it follows the card width
 * and not the viewport. A wide card keeps the action beside the title.
 */
export const NarrowAction: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      <Card className="w-[280px]" data-testid="narrow">
        {insightsHeader}
        {insightsBody}
      </Card>
      <Card className="w-[520px]" data-testid="wide">
        {insightsHeader}
        {insightsBody}
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const action = (testId: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-testid=${testId}] [data-slot=card-action]`)!;
    const title = (testId: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-testid=${testId}] [data-slot=card-title]`)!;
    const header = (testId: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-testid=${testId}] [data-slot=card-header]`)!;

    // Narrow: the action sits under the title and stays inside the header.
    const narrowAction = action('narrow').getBoundingClientRect();
    const narrowHeader = header('narrow').getBoundingClientRect();
    expect(narrowAction.top).toBeGreaterThanOrEqual(title('narrow').getBoundingClientRect().bottom);
    expect(narrowAction.left).toBeGreaterThanOrEqual(narrowHeader.left);
    expect(narrowAction.right).toBeLessThanOrEqual(narrowHeader.right + 0.5);

    // Wide: the action stays in the second column, level with the title.
    const wideAction = action('wide').getBoundingClientRect();
    const wideTitle = title('wide').getBoundingClientRect();
    expect(wideAction.left).toBeGreaterThan(wideTitle.right);
    expect(wideAction.top).toBeLessThan(wideTitle.bottom);
  },
};

/** The narrow layout follows the writing direction: the action starts at the right edge in RTL. */
export const NarrowActionRtl: Story = {
  render: () => (
    <div dir="rtl" className="flex flex-wrap items-start gap-6">
      <Card className="w-[280px]" data-testid="narrow">
        <CardHeader>
          <CardTitle>رؤى الطلبات</CardTitle>
          <CardDescription>الإيرادات والطلبات للفترة المحددة.</CardDescription>
          <CardAction>
            <Button size="sm" variant="outline">
              آخر 30 يومًا
            </Button>
            <Button size="sm" variant="outline">
              تصدير
            </Button>
          </CardAction>
        </CardHeader>
        {insightsBody}
      </Card>
      <Card className="w-[520px]" data-testid="wide">
        <CardHeader>
          <CardTitle>رؤى الطلبات</CardTitle>
          <CardDescription>الإيرادات والطلبات للفترة المحددة.</CardDescription>
          <CardAction>
            <Button size="sm" variant="outline">
              آخر 30 يومًا
            </Button>
          </CardAction>
        </CardHeader>
        {insightsBody}
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const rect = (testId: string, slot: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-testid=${testId}] [data-slot=${slot}]`)!.getBoundingClientRect();

    // Narrow: under the title, flush with the right (inline start) edge of the header.
    const narrowAction = rect('narrow', 'card-action');
    const narrowHeader = rect('narrow', 'card-header');
    expect(narrowAction.top).toBeGreaterThanOrEqual(rect('narrow', 'card-title').bottom);
    expect(Math.abs(narrowAction.right - (narrowHeader.right - 16))).toBeLessThanOrEqual(2);
    expect(narrowAction.left).toBeGreaterThanOrEqual(narrowHeader.left);

    // Wide: the action sits at the left (inline end), level with the title.
    const wideAction = rect('wide', 'card-action');
    const wideTitle = rect('wide', 'card-title');
    expect(wideAction.right).toBeLessThan(wideTitle.left);
    expect(wideAction.top).toBeLessThan(wideTitle.bottom);
  },
};

const LONG_TITLE = 'Deployments of the storefront and the worker in every production region';

function OneLineCard({
  testId,
  width,
  title = 'Deployments',
  size,
  border,
  action = true,
}: {
  testId: string;
  width: number;
  title?: string;
  size?: 'sm';
  border?: boolean;
  action?: boolean;
}) {
  return (
    <Card size={size} style={{ width }} data-testid={testId}>
      <CardHeader className={border ? 'border-b' : undefined}>
        <CardTitle>{title}</CardTitle>
        {action && (
          <CardAction>
            <Button size="sm" variant="outline">
              View all
            </Button>
          </CardAction>
        )}
      </CardHeader>
      {insightsBody}
    </Card>
  );
}

/**
 * A header with only a title and an action is one 48px line (44px in the sm
 * size) while the action fits beside the title. Below 20rem the action moves
 * 8px under the title, and the header keeps the full card padding. A header
 * with only a title stays one line at every width.
 */
export const NarrowActionOneLine: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      <OneLineCard testId="narrow" width={280} />
      <OneLineCard testId="narrow-border" width={280} border />
      <OneLineCard testId="narrow-long" width={280} title={LONG_TITLE} />
      <OneLineCard testId="narrow-long-border" width={280} title={LONG_TITLE} border />
      <OneLineCard testId="narrow-sm" width={280} size="sm" />
      <OneLineCard testId="narrow-sm-border" width={280} size="sm" border />
      <OneLineCard testId="narrow-title" width={280} action={false} />
      <OneLineCard testId="narrow-title-border" width={280} action={false} border />
      <OneLineCard testId="below-breakpoint" width={355} />
      <OneLineCard testId="at-breakpoint" width={356} />
      <OneLineCard testId="wide" width={520} />
      <OneLineCard testId="wide-border" width={520} border />
      <OneLineCard testId="wide-sm" width={520} size="sm" />
      <OneLineCard testId="wide-sm-border" width={520} size="sm" border />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const measure = (testId: string) => {
      const card = canvasElement.querySelector<HTMLElement>(`[data-testid=${testId}]`);
      if (!card) throw new Error(`${testId} not rendered`);
      const rect = (slot: string) => card.querySelector(`[data-slot=${slot}]`)?.getBoundingClientRect();
      const title = rect('card-title');
      const header = rect('card-header');
      const content = rect('card-content');
      if (!title || !header || !content) throw new Error(`${testId} parts not rendered`);
      const bordered = testId.endsWith('-border');
      return {
        top: card.getBoundingClientRect().top + card.clientTop,
        title,
        action: rect('card-action'),
        // The end of the header row: its border, or the start of the content.
        end: bordered ? header.bottom : content.top,
        border: bordered ? 1 : 0,
      };
    };

    const stacked = {
      narrow: 16,
      'narrow-border': 16,
      'narrow-long': 16,
      'narrow-long-border': 16,
      'narrow-sm': 12,
      'narrow-sm-border': 12,
      'below-breakpoint': 16,
    };
    for (const [testId, padding] of Object.entries(stacked)) {
      await step(`${testId}: the action sits 8px under the title`, async () => {
        const { top, title, action, end, border } = measure(testId);
        await expectPx(action && action.top - title.bottom, 8, `${testId}: title to action`);
        await expectPx(title.top - top, padding, `${testId}: padding above the title`);
        await expectPx(action && end - border - action.bottom, padding, `${testId}: padding below the action`);
      });
    }

    const oneLine = {
      'narrow-title': 48,
      'narrow-title-border': 48,
      'at-breakpoint': 48,
      wide: 48,
      'wide-border': 48,
      'wide-sm': 44,
      'wide-sm-border': 44,
    };
    for (const [testId, height] of Object.entries(oneLine)) {
      await step(`${testId}: the header is one ${height}px line`, async () => {
        const { top, title, action, end } = measure(testId);
        await expectPx(end - top, height, `${testId}: header height`);
        const middle = (title.top + title.bottom) / 2;
        await expectPx(middle - top, height / 2, `${testId}: title centre`);
        if (action) {
          await expectPx((action.top + action.bottom) / 2, middle, `${testId}: action centre`);
          await expect(action.left).toBeGreaterThanOrEqual(title.right);
        }
      });
    }
  },
};
