import type { Meta, StoryObj } from '@storybook/react';
import type * as React from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { TextLink } from '../src/components/atoms/text-link.tsx';

const meta = {
  title: 'Atoms/General/TextLink',
  component: TextLink,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  args: { href: '#', children: 'payment handlers' },
} satisfies Meta<typeof TextLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', { name: 'payment handlers' });
    await expect(link).toHaveAttribute('data-slot', 'text-link');
    await expect(link).toHaveAttribute('data-tone', 'default');
  },
};

/**
 * A link inside running text. It takes the size, weight and line height of
 * the paragraph, wraps with it, and stays underlined so it reads as a link
 * without relying on colour.
 */
export const InAParagraph: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-4">
      <p className="text-foreground text-sm">
        Orders are captured when they ship. To capture them at checkout, change the capture setting
        of your <TextLink href="#payment-handlers">payment handlers</TextLink>, or read{' '}
        <TextLink href="#capture">how payment capture works</TextLink> first.
      </p>
      <p className="text-muted-foreground text-xs">
        Need a hand? <TextLink href="#support">Contact support</TextLink> and quote your project ID.
      </p>
      <p className="text-foreground text-base font-medium">
        A link in larger, heavier text keeps that size and weight:{' '}
        <TextLink href="#channels">manage channels</TextLink>.
      </p>
    </div>
  ),
};

/**
 * A small standalone link that must not compete with the actions next to it.
 * Muted at rest, foreground and underlined on hover. Not for
 * running text: there it has no underline to mark it as a link.
 */
export const Quiet: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4 text-sm">
      <TextLink href="#forgot" tone="quiet">
        Forgot password?
      </TextLink>
      <nav aria-label="Legal" className="flex gap-4 text-xs">
        <TextLink href="#terms" tone="quiet">
          Terms
        </TextLink>
        <TextLink href="#privacy" tone="quiet">
          Privacy
        </TextLink>
        <TextLink href="#status" tone="quiet" external>
          Status
        </TextLink>
      </nav>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', { name: 'Forgot password?' });
    await expect(link).toHaveAttribute('data-tone', 'quiet');
  },
};

/**
 * A link to another site opens a new tab. It ends with an up-right arrow
 * sized to the text, and screen readers hear "(opens in a new tab)".
 */
export const External: Story = {
  render: () => (
    <p className="text-foreground max-w-md text-sm">
      Builds run on the region you picked. See the{' '}
      <TextLink href="https://example.com/status" external>
        platform status page
      </TextLink>{' '}
      when a build is slow to start.
    </p>
  ),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', {
      name: 'platform status page (opens in a new tab)',
    });
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  },
};

/** Punctuation follows the arrow in both writing directions, including at the end of a line. */
export const ExternalPunctuation: Story = {
  render: () => (
    <div className="text-foreground flex max-w-md flex-col gap-6 text-sm">
      <div dir="ltr" className="flex flex-col gap-2">
        <p>
          Read the <TextLink href="#terms" external>terms of service</TextLink>, then continue.
        </p>
        <p>
          See <TextLink href="#licensing" external>how licensing works</TextLink>.
        </p>
        <p>
          Check the <TextLink href="#status" external>status page</TextLink> for updates.
        </p>
        <p>
          Read the <TextLink href="#refunds">refund policy</TextLink>.
        </p>
      </div>
      <div dir="rtl" lang="ar" className="flex flex-col gap-2">
        <p>
          اقرأ <TextLink href="#terms" external>شروط الخدمة</TextLink>، ثم تابع.
        </p>
        <p>
          راجع <TextLink href="#licensing" external>طريقة الترخيص</TextLink>.
        </p>
        <p>
          تحقق من <TextLink href="#status" external>صفحة الحالة</TextLink> لمعرفة المستجدات.
        </p>
        <p>
          اقرأ <TextLink href="#refunds">سياسة الاسترداد</TextLink>.
        </p>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const links = Array.from(canvasElement.querySelectorAll('a')).filter((link) =>
      /^[.,،]/.test(link.nextSibling?.textContent ?? ''),
    );
    const externalLinks = links.filter((link) => link.hasAttribute('target'));
    await expect(externalLinks).toHaveLength(4);
    const fixture = canvasElement.querySelector<HTMLElement>('div')!;
    const rtlFixture = fixture.querySelector<HTMLElement>('[dir=rtl]')!;
    await document.fonts.ready;
    try {
      for (const { fontSize, maxWidth } of [
        { fontSize: 14, maxWidth: '' },
        { fontSize: 12, maxWidth: '' },
        { fontSize: 14, maxWidth: '158px' },
      ]) {
        fixture.style.fontSize = `${fontSize}px`;
        fixture.style.maxWidth = maxWidth;
        rtlFixture.style.maxWidth = maxWidth ? '85px' : '';
        for (const link of externalLinks) {
          await checkExternalPunctuation(link, fontSize);
        }
        if (maxWidth) {
          const wrappedDirections = externalLinks
            .filter((link) => link.getClientRects().length > 1)
            .map((link) => getComputedStyle(link).direction);
          await expect(wrappedDirections).toContain('ltr');
          await expect(wrappedDirections).toContain('rtl');
        }
      }
    } finally {
      fixture.style.fontSize = '';
      fixture.style.maxWidth = '';
      rtlFixture.style.maxWidth = '';
    }
  },
};

async function checkExternalPunctuation(link: HTMLAnchorElement, fontSize: number) {
  link.scrollIntoView({ block: 'nearest' });
  const arrow = link.querySelector<SVGSVGElement>('[data-slot=text-link-external-icon]')!;
  const rtl = getComputedStyle(link).direction === 'rtl';
  const punctuation = document.createRange();
  punctuation.setStart(link.nextSibling!, 0);
  punctuation.setEnd(link.nextSibling!, 1);
  const glyph = punctuation.getBoundingClientRect();
  const label = document.createRange();
  label.selectNodeContents(link.firstChild!);
  const labelRects = Array.from(label.getClientRects());
  const labelEnd = labelRects.at(-1)!;
  const bounds = arrow.getBBox();
  const matrix = arrow.getScreenCTM()!;
  const tip = new DOMPoint(bounds.x + bounds.width, bounds.y).matrixTransform(matrix);
  const tail = new DOMPoint(bounds.x, bounds.y).matrixTransform(matrix);
  const stroke = (Number.parseFloat(getComputedStyle(arrow).strokeWidth) * Math.abs(matrix.a)) / 2;
  const punctuationGap = (rtl ? tip.x - glyph.right : glyph.left - tip.x) - stroke;
  const labelGap = (rtl ? labelEnd.left - tail.x : tail.x - labelEnd.right) - stroke;
  const restingFragments = Array.from(link.getClientRects());
  const arrowIsClickable = () => link.contains(document.elementFromPoint(tip.x, tip.y));
  const punctuationIsClickable = () =>
    link.contains(document.elementFromPoint(glyph.x + glyph.width / 2, tip.y));
  await expect(arrowIsClickable()).toBe(true);
  await expect(punctuationIsClickable()).toBe(false);

  link.focus({ preventScroll: true });
  try {
    await expect(link.matches(':focus-visible')).toBe(true);
    const style = getComputedStyle(link);
    await expect(style.outlineStyle).toBe('solid');
    const outlineWidth = Number.parseFloat(style.outlineWidth);
    const outlineOffset = Number.parseFloat(style.outlineOffset);
    await expect(outlineWidth).toBe(2);
    // The outline must stay outside the label's line boxes.
    await expect(outlineOffset).toBeGreaterThanOrEqual(0);
    const focusedFragments = Array.from(link.getClientRects());
    await expect(focusedFragments.map((rect) => rect.toJSON())).toEqual(
      restingFragments.map((rect) => rect.toJSON()),
    );
    for (const rect of labelRects) {
      await expect(
        focusedFragments.some(
          (fragment) =>
            fragment.left <= rect.left &&
            fragment.right >= rect.right &&
            fragment.top <= rect.top &&
            fragment.bottom >= rect.bottom,
        ),
      ).toBe(true);
    }

    const lastFragment = focusedFragments.at(-1)!;
    const arrowClearance = (rtl ? tip.x - lastFragment.left : lastFragment.right - tip.x) - stroke;
    const punctuationClearance = rtl
      ? lastFragment.left - glyph.right
      : glyph.left - lastFragment.right;
    await expect(arrowClearance).toBeGreaterThan(0.3);
    await expect(punctuationClearance).toBeGreaterThanOrEqual(outlineWidth + outlineOffset - 0.1);
    await expect(arrowIsClickable()).toBe(true);
    await expect(punctuationIsClickable()).toBe(false);
  } finally {
    link.blur();
  }

  await expect(punctuationGap).toBeLessThan(fontSize === 14 ? 2.65 : 2.55);
  await expect(labelGap).toBeCloseTo(fontSize === 14 ? 5.13 : 4.68, 1);
  await expect(glyph.top).toBeLessThan(tip.y);
  await expect(glyph.bottom).toBeGreaterThan(tip.y);
}

/** Stands in for a router's link component, such as TanStack Router's `Link`. */
function RouterLink({ to, ...props }: React.ComponentProps<'a'> & { to: string }) {
  return <a data-router-link="" href={`#${to}`} {...props} />;
}

/**
 * `render` swaps the anchor for a router link. The look and the link role
 * stay; the router link handles navigation.
 */
export const AsRouterLink: Story = {
  render: () => (
    <p className="text-foreground max-w-md text-sm">
      This customer has two open orders. <TextLink render={<RouterLink to="/orders" />}>View orders</TextLink>
    </p>
  ),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', { name: 'View orders' });
    await expect(link).toHaveAttribute('data-router-link');
    await expect(link).toHaveAttribute('href', '#/orders');
    await expect(link).toHaveAttribute('data-slot', 'text-link');
  },
};

/**
 * Keyboard focus turns the text to the hover colour and draws the focus ring
 * at offset 0, so it clears the next word. The underline is hidden while the
 * ring shows. The ring closes on each line of a wrapped link. The play
 * function tabs to the first link.
 */
export const FocusState: Story = {
  render: () => (
    <div className="flex max-w-60 flex-col gap-6 text-sm">
      <p className="text-foreground">
        Read <TextLink href="#a">the guide to tax zones and tax categories</TextLink> before you add
        a channel.
      </p>
      <TextLink href="#b" tone="quiet">
        Forgot password?
      </TextLink>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', {
      name: 'the guide to tax zones and tax categories',
    });
    await userEvent.tab();
    await expect(link).toHaveFocus();
    const style = getComputedStyle(link);
    await expect(style.outlineStyle).toBe('solid');
    await expect(style.outlineWidth).toBe('2px');
    await expect(style.outlineOffset).toBe('0px');
  },
};
