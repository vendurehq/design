import type { Meta, StoryObj } from '@storybook/react';
import { BarChart3, Package, Settings, ShoppingCart, Users } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../src/components/atoms/button.tsx';
import { Card, CardContent, CardHeader, CardTitle } from '../src/components/atoms/card.tsx';
import { Field, FieldDescription, FieldLabel } from '../src/components/atoms/field.tsx';
import { Input } from '../src/components/atoms/input.tsx';
import { Separator } from '../src/components/atoms/separator.tsx';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '../src/components/atoms/sidebar.tsx';
import {
  AppShell,
  AppShellContent,
  AppShellHeader,
  AppShellMain,
  AppShellPage,
  AppShellSidebar,
} from '../src/components/molecules/app-shell.tsx';
import { SearchTrigger } from '../src/components/molecules/search-trigger.tsx';
import { SkipLink } from '../src/components/molecules/skip-link.tsx';

const meta = {
  title: 'Molecules/AppShell',
  component: AppShell,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

const nav = [
  { icon: ShoppingCart, label: 'Orders', active: true },
  { icon: Package, label: 'Products', active: false },
  { icon: Users, label: 'Customers', active: false },
  { icon: BarChart3, label: 'Analytics', active: false },
  { icon: Settings, label: 'Settings', active: false },
];

const orders = [
  {
    id: '#10432',
    customer: 'Nordic Supply Co',
    total: '€1,240.00',
    status: 'Paid',
    tone: 'success',
  },
  { id: '#10431', customer: 'Lumen Studio', total: '€320.50', status: 'Fulfilled', tone: 'info' },
  {
    id: '#10430',
    customer: 'Atlas Freight',
    total: '€8,900.00',
    status: 'Pending',
    tone: 'warning',
  },
  { id: '#10429', customer: 'Verde Market', total: '€76.20', status: 'Refunded', tone: 'muted' },
];

const toneDot: Record<string, string> = {
  success: 'bg-success',
  info: 'bg-info',
  warning: 'bg-warning',
  muted: 'bg-muted-foreground',
};

function Nav() {
  return (
    <AppShellSidebar>
      <div className="mb-3 flex items-center gap-2 px-2 py-1">
        <div className="bg-brand size-5 rounded-md" />
        <span className="text-sm font-semibold">Vendure</span>
      </div>
      {nav.map(({ icon: Icon, label, active }) => (
        <div
          key={label}
          data-active={active}
          className="text-sidebar-foreground data-[active=true]:bg-surface-raised data-[active=true]:border-sidebar-border data-[active=true]:shadow-control data-[active=true]:text-sidebar-accent-foreground flex h-8 items-center gap-2.5 rounded-lg border border-transparent px-2.5 text-sm data-[active=true]:font-medium"
        >
          <Icon className="size-4 in-data-[active=true]:text-brand-indicator" strokeWidth={1.75} />
          {label}
        </div>
      ))}
    </AppShellSidebar>
  );
}

// The divider between the sidebar toggle and the breadcrumb, as the Console
// and the Dashboard compose it.
function HeaderDivider() {
  return <Separator orientation="vertical" className="me-2 h-4 data-vertical:self-center" />;
}

// The end of the top bar: the search field that opens the command palette
// (the consumer's handler). Below 768px it shrinks to an icon button.
function TopBarActions() {
  return (
    <div className="ml-auto flex items-center gap-1">
      <SearchTrigger />
    </div>
  );
}

function Dashboard({ title = 'Orders' }: { title?: string }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">{title}</h1>
          <p className="text-muted-foreground text-sm">Everything sold across your channels.</p>
        </div>
        <Button size="sm">New order</Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Revenue (30d)', value: '€48,210' },
          { label: 'Orders', value: '1,204' },
          { label: 'Refund rate', value: '1.8%' },
        ].map((stat) => (
          <Card key={stat.label} size="sm">
            <CardContent>
              <p className="text-muted-foreground text-xs">{stat.label}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent orders</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          <div className="text-sm">
            {orders.map((o, i) => (
              <div
                key={o.id}
                className="flex items-center gap-3 px-6 py-2.5"
                style={{ borderTop: i === 0 ? undefined : '1px solid var(--border)' }}
              >
                <span className="w-16 font-medium tabular-nums">{o.id}</span>
                <span className="flex-1 truncate">{o.customer}</span>
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <span className={`size-1.5 rounded-full ${toneDot[o.tone]}`} />
                  {o.status}
                </span>
                <span className="w-24 text-right font-medium tabular-nums">{o.total}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// The flat page: one background, a sidebar split off by a 1px border, and
// content that is not inset. Cards are the one step up from the page.
export const Default: Story = {
  render: () => (
    <div className="p-6">
      <SkipLink href="#storybook-shell-main" />
      <AppShell className="h-[620px] min-h-0 overflow-hidden rounded-xl border border-border/60">
        <Nav />
        <AppShellContent>
          <AppShellHeader>
            <span className="text-muted-foreground text-sm">Marketing / Orders</span>
            <TopBarActions />
          </AppShellHeader>
          <AppShellMain id="storybook-shell-main">
            <AppShellPage>
              <Dashboard />
            </AppShellPage>
          </AppShellMain>
        </AppShellContent>
      </AppShell>
    </div>
  ),
};

// Same layout, with each surface labelled.
export const Anatomy: Story = {
  render: () => (
    <div className="p-6">
      <AppShell className="h-[620px] min-h-0 overflow-hidden rounded-xl border border-border/60">
        <div className="relative">
          <Nav />
          <span className="text-muted-foreground pointer-events-none absolute bottom-3 left-3 font-mono text-2xs tracking-wide">
            sidebar · --sidebar
          </span>
        </div>
        <AppShellContent className="relative">
          <span className="text-muted-foreground pointer-events-none absolute right-4 top-3 z-10 font-mono text-2xs tracking-wide">
            content · --background
          </span>
          <AppShellHeader>
            <span className="text-muted-foreground text-sm">Marketing / Orders</span>
          </AppShellHeader>
          <AppShellMain>
            <AppShellPage>
              <Dashboard />
            </AppShellPage>
          </AppShellMain>
        </AppShellContent>
      </AppShell>
    </div>
  ),
};

// A page with one narrow column, such as a settings form at max-w-4xl. The
// column goes inside the page frame and stays left-aligned there, so the room
// to its end stays empty on a wide window.
export const NarrowColumn: Story = {
  name: 'Narrow column in the page frame',
  render: () => (
    <AppShell>
      <Nav />
      <AppShellContent>
        <AppShellHeader>
          <span className="text-muted-foreground text-sm">Settings / Store</span>
          <TopBarActions />
        </AppShellHeader>
        <AppShellMain>
          <AppShellPage>
            <form className="flex max-w-4xl flex-col gap-5">
              <h1 className="text-lg font-semibold">Store settings</h1>
              <Card>
                <CardHeader>
                  <CardTitle>Details</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <Field>
                    <FieldLabel htmlFor="store-name">Store name</FieldLabel>
                    <Input id="store-name" defaultValue="Nordic Supply Co" />
                    <FieldDescription>Shown on invoices and order emails.</FieldDescription>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="store-email">Contact email</FieldLabel>
                    <Input id="store-email" type="email" defaultValue="orders@example.com" />
                    <FieldDescription>Customers reply to this address.</FieldDescription>
                  </Field>
                </CardContent>
              </Card>
              <div className="flex justify-end">
                <Button type="button">Save changes</Button>
              </div>
            </form>
          </AppShellPage>
        </AppShellMain>
      </AppShellContent>
    </AppShell>
  ),
};

// How a real app wires the same flat page, using the production Sidebar atom
// (collapsible to a 60px icon rail, keyboard toggle, mobile sheet) in its
// default variant, with the sliding active pill. The sidebar has a 1px right
// border, SidebarInset fills the rest on --background, cards are --surface-raised.
export const WithSidebarAtom: Story = {
  name: 'With the Sidebar atom (production shell)',
  render: function Render() {
    const [current, setCurrent] = useState('Orders');
    return (
    <>
      <SkipLink />
      <AppShell className="h-[620px] min-h-0 overflow-hidden">
        <SidebarProvider className="min-h-0">
          <Sidebar collapsible="icon">
            <SidebarHeader>
              <div className="flex items-center gap-2 px-2 py-1.5">
                <div className="bg-brand size-6 rounded-md" />
                <span className="text-sm font-semibold">Vendure</span>
              </div>
            </SidebarHeader>
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {nav.map(({ icon: Icon, label }) => (
                      <SidebarMenuItem key={label}>
                        <SidebarMenuButton
                          active={label === current}
                          onClick={() => setCurrent(label)}
                          tooltip={label}
                        >
                          <Icon />
                          <span>{label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
          <SidebarInset render={<div />}>
            <AppShellHeader>
              <SidebarTrigger />
              <HeaderDivider />
              <span className="text-muted-foreground text-sm">Marketing / Orders</span>
              <TopBarActions />
            </AppShellHeader>
            <AppShellMain>
              <AppShellPage>
                <Dashboard />
              </AppShellPage>
            </AppShellMain>
          </SidebarInset>
        </SidebarProvider>
      </AppShell>
    </>
    );
  },
};

// The header sticks to the top of the element that scrolls. With
// scrollOwner="container" the page scrolls under it: the header is opaque in
// the page's colour, so nothing shows through. Scroll the pane to see it.
export const StickyHeader: Story = {
  name: 'Sticky header over scrolling content',
  render: () => (
    <div className="p-6">
      <AppShell className="h-[620px] min-h-0 overflow-hidden rounded-xl border border-border/60">
        <Nav />
        <AppShellContent className="overflow-auto">
          <AppShellHeader>
            <span className="text-muted-foreground text-sm">Marketing / Orders</span>
          </AppShellHeader>
          <AppShellMain scrollOwner="container">
            <AppShellPage className="flex flex-col gap-5">
              <Dashboard />
              <Dashboard />
            </AppShellPage>
          </AppShellMain>
        </AppShellContent>
      </AppShell>
    </div>
  ),
};

// Page enter. Pick another item in the sidebar: the new page fades in and rises
// 6px into place, while the sidebar and the header stay still. AppShellPage is
// keyed to the current page (in an app: the route's pathname), so only a page
// change mounts it again; a re-render does not replay the motion. With reduced
// motion the page only fades.
export const PageEnter: Story = {
  name: 'Page enter on navigation',
  render: function Render() {
    const [current, setCurrent] = useState('Orders');
    return (
      <AppShell className="h-[620px] min-h-0 overflow-hidden">
        <SidebarProvider className="min-h-0">
          <Sidebar collapsible="icon">
            <SidebarHeader>
              <div className="flex items-center gap-2 px-2 py-1.5">
                <div className="bg-brand size-6 rounded-md" />
                <span className="text-sm font-semibold">Vendure</span>
              </div>
            </SidebarHeader>
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {nav.map(({ icon: Icon, label }) => (
                      <SidebarMenuItem key={label}>
                        <SidebarMenuButton
                          active={label === current}
                          onClick={() => setCurrent(label)}
                          tooltip={label}
                        >
                          <Icon />
                          <span>{label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
          <SidebarInset render={<div />}>
            <AppShellHeader>
              <SidebarTrigger />
              <HeaderDivider />
              <span className="text-muted-foreground text-sm">Marketing / {current}</span>
            </AppShellHeader>
            <AppShellMain>
              <AppShellPage key={current} className="flex min-h-full flex-col">
                <Dashboard title={current} />
              </AppShellPage>
            </AppShellMain>
          </SidebarInset>
        </SidebarProvider>
      </AppShell>
    );
  },
};
