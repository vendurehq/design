import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from 'storybook/test';
import { useState } from 'react';
import { DirectionProvider } from '../src/components/atoms/direction.tsx';
import {
  Tabs,
  TabsContent,
  TabsLink,
  TabsList,
  TabsNav,
  TabsTrigger,
} from '../src/components/atoms/tabs.tsx';

const meta = {
  title: 'Atoms/Data Display/Tabs',
  component: Tabs,
  tags: ['autodocs'],
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="account">
      <TabsList>
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
      </TabsList>
      <TabsContent value="account">
        <p className="text-sm text-muted-foreground pt-2">
          Update your account settings. Set your preferred language and timezone.
        </p>
      </TabsContent>
      <TabsContent value="password">
        <p className="text-sm text-muted-foreground pt-2">
          Change your password here. We recommend using a strong, unique password.
        </p>
      </TabsContent>
      <TabsContent value="notifications">
        <p className="text-sm text-muted-foreground pt-2">
          Configure how you receive notifications. Choose email, push, or both.
        </p>
      </TabsContent>
    </Tabs>
  ),
};

export const LineTabs: Story = {
  render: () => (
    <Tabs defaultValue="overview">
      <TabsList variant="line">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="analytics">Analytics</TabsTrigger>
        <TabsTrigger value="reports">Reports</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        <p className="text-sm text-muted-foreground pt-4">
          A high-level summary of your store performance this month.
        </p>
      </TabsContent>
      <TabsContent value="analytics">
        <p className="text-sm text-muted-foreground pt-4">
          Detailed analytics including traffic sources and conversion rates.
        </p>
      </TabsContent>
      <TabsContent value="reports">
        <p className="text-sm text-muted-foreground pt-4">
          Download and schedule automated reports for your team.
        </p>
      </TabsContent>
    </Tabs>
  ),
};

export const Vertical: Story = {
  render: () => (
    <Tabs defaultValue="general" orientation="vertical">
      <TabsList>
        <TabsTrigger value="general">General</TabsTrigger>
        <TabsTrigger value="security">Security</TabsTrigger>
        <TabsTrigger value="billing">Billing</TabsTrigger>
      </TabsList>
      <TabsContent value="general">
        <p className="text-sm text-muted-foreground pl-4">
          Manage your general account preferences and display name.
        </p>
      </TabsContent>
      <TabsContent value="security">
        <p className="text-sm text-muted-foreground pl-4">
          Two-factor authentication and session management.
        </p>
      </TabsContent>
      <TabsContent value="billing">
        <p className="text-sm text-muted-foreground pl-4">
          View invoices and update your payment method.
        </p>
      </TabsContent>
    </Tabs>
  ),
};

// Link tabs: each tab is a route, so this is a <nav> of links with
// aria-current="page" on the current one, not a tablist. Compose a router link
// with `render`, for example `render={<Link to="/billing/invoices" />}`. A
// router that sets aria-current itself does not need `active`.
export const LinkTabs: Story = {
  render: function LinkTabsStory() {
    const sections = ['Overview', 'Invoices', 'Payment methods', 'Tax details'];
    const [current, setCurrent] = useState(sections[0]);
    return (
      <TabsNav aria-label="Account sections">
        {sections.map((section) => (
          <TabsLink
            key={section}
            href={`#${section.toLowerCase().replace(/ /g, '-')}`}
            active={section === current}
            onClick={(event) => {
              event.preventDefault();
              setCurrent(section);
            }}
          >
            {section}
          </TabsLink>
        ))}
      </TabsNav>
    );
  },
};

const thresholds = [5, 10, 20, 50];

/**
 * Tabs in a parent that scrolls sideways, like a Dashboard widget header in a
 * narrow column. Such a parent also scrolls vertically, so nothing in the list
 * may stick out below it: the triggers fit, and the parent must not scroll up
 * or down. Both variants.
 */
export const InAScrollingParent: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {(['default', 'line'] as const).map((variant) => (
        <div key={variant} data-testid={`${variant}-parent`} className="w-fit max-w-full overflow-x-auto">
          <Tabs defaultValue="5">
            <TabsList variant={variant} aria-label={`${variant} tabs`}>
              {thresholds.map((threshold) => (
                <TabsTrigger key={threshold} value={String(threshold)}>
                  {`≤ ${threshold}`}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const variant of ['default', 'line']) {
      const parent = canvas.getByTestId(`${variant}-parent`);
      await expect(parent.scrollHeight, `${variant}: the parent scrolls vertically`).toBe(parent.clientHeight);
      await expect(parent.scrollWidth).toBe(parent.clientWidth);
    }
  },
};

const sections = [
  'Overview',
  'Orders',
  'Customers',
  'Products',
  'Collections',
  'Promotions',
  'Shipping',
  'Payments',
  'Taxes',
  'Settings',
];

function OverflowingTabs() {
  return (
    <div className="flex flex-col gap-6">
      <TabsNav aria-label="Store sections">
        {sections.map((section, index) => (
          <TabsLink key={section} href={`#${section.toLowerCase()}`} active={index === 0}>
            {section}
          </TabsLink>
        ))}
      </TabsNav>
      {(['default', 'line'] as const).map((variant) => (
        <Tabs key={variant} defaultValue="Overview">
          <TabsList variant={variant} aria-label={`${variant} tabs`}>
            {sections.map((section) => (
              <TabsTrigger key={section} value={section}>
                {section}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ))}
    </div>
  );
}

/**
 * Tabs wider than their room scroll sideways. The edge that hides tabs fades;
 * with a mouse, hover the row for a scroll button. The row has no scrollbar.
 * Arrow keys move through the tabs, and the focused tab stops clear of the
 * fade.
 */
export const Overflowing: Story = {
  render: () => (
    <div className="w-80 max-w-full">
      <OverflowingTabs />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const viewports = canvasElement.querySelectorAll('[data-slot="scroll-row-viewport"]');
    await expect(viewports).toHaveLength(3);
    for (const viewport of viewports) {
      await expect(viewport).toHaveAttribute('data-overflow-end');
      // No vertical scroll: nothing sticks out below the row.
      await expect(viewport.scrollHeight).toBe(viewport.clientHeight);
    }
  },
};

/** The same tabs right to left: the row starts at the right and fades on the left. */
export const OverflowingRightToLeft: Story = {
  render: () => (
    <DirectionProvider direction="rtl">
      <div dir="rtl" className="w-80 max-w-full">
        <OverflowingTabs />
      </div>
    </DirectionProvider>
  ),
};
