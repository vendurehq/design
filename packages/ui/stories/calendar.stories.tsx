import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { fr } from 'react-day-picker/locale/fr';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Calendar } from '../src/components/atoms/calendar.tsx';
import { DirectionProvider } from '../src/components/atoms/direction.tsx';
import { FormatProvider } from '../src/components/molecules/format-provider.tsx';

const meta = {
  title: 'Atoms/Forms/Calendar',
  component: Calendar,
  tags: ['autodocs'],
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <Calendar mode="single" className="rounded-md border" />,
};

export const Range: Story = {
  render: () => <Calendar mode="range" className="rounded-md border" />,
};

export const MultiMonth: Story = {
  render: () => (
    <Calendar mode="single" numberOfMonths={2} className="rounded-md border" />
  ),
};

/**
 * `FormatProvider`'s `calendarLocale` sets the language: caption, weekdays,
 * first day of the week, the month dropdown and screen-reader labels. Import
 * one language from `react-day-picker/locale/<lang>`, never the barrel.
 */
export const French: Story = {
  render: () => (
    <FormatProvider locale="fr-FR" calendarLocale={fr}>
      <Calendar
        mode="single"
        captionLayout="dropdown"
        defaultMonth={new Date(2026, 2, 1)}
        className="rounded-md border"
      />
    </FormatProvider>
  ),
};

/** A single-date calendar on 10 March 2026, for the keyboard checks. */
function KeyboardCalendar() {
  const [selected, setSelected] = React.useState<Date | undefined>(new Date(2026, 2, 10));
  return (
    <Calendar
      mode="single"
      selected={selected}
      onSelect={setSelected}
      defaultMonth={new Date(2026, 2, 1)}
      className="rounded-md border"
    />
  );
}

/** The ISO date of the day that holds the keyboard focus. */
const focusedDay = () => document.activeElement?.closest('td')?.getAttribute('data-day');

/** Tabs from the month buttons into the grid, onto the selected day. */
async function tabIntoGrid() {
  for (let i = 0; i < 4 && !focusedDay(); i++) await userEvent.tab();
  await expect(focusedDay()).toBe('2026-03-10');
}

/** Presses a key and checks that the focus moved to the expected day. */
async function press(key: string, day: string) {
  await userEvent.keyboard(key);
  await waitFor(() => expect(focusedDay()).toBe(day));
}

const keyboardStory = (play: Story['play']): Story => ({
  render: () => <KeyboardCalendar />,
  tags: ['!autodocs'],
  play,
});

/** ArrowRight moves the focus to the next day. */
export const KeyboardArrowRight = keyboardStory(async () => {
  await tabIntoGrid();
  await press('{ArrowRight}', '2026-03-11');
  await press('{ArrowLeft}', '2026-03-10');
});

/** ArrowDown moves the focus one week on; ArrowUp one week back. */
export const KeyboardArrowDown = keyboardStory(async () => {
  await tabIntoGrid();
  await press('{ArrowDown}', '2026-03-17');
  await press('{ArrowUp}', '2026-03-10');
});

/** Home and End move the focus to the start and the end of the week. */
export const KeyboardHomeEnd = keyboardStory(async () => {
  await tabIntoGrid();
  await press('{Home}', '2026-03-08');
  await press('{End}', '2026-03-14');
});

/** PageDown moves the focus one month on; with Shift, one year on. */
export const KeyboardPageDown = keyboardStory(async ({ canvasElement }) => {
  await tabIntoGrid();
  await press('{PageDown}', '2026-04-10');
  await expect(within(canvasElement).getByText('April 2026')).toBeVisible();
  await press('{Shift>}{PageDown}{/Shift}', '2027-04-10');
});

/** PageUp moves the focus one month back; with Shift, one year back. */
export const KeyboardPageUp = keyboardStory(async ({ canvasElement }) => {
  await tabIntoGrid();
  await press('{PageUp}', '2026-02-10');
  await expect(within(canvasElement).getByText('February 2026')).toBeVisible();
  await press('{Shift>}{PageUp}{/Shift}', '2025-02-10');
});

/** Enter selects the focused day, also after a month change. */
export const KeyboardSelect = keyboardStory(async () => {
  await tabIntoGrid();
  await press('{PageDown}', '2026-04-10');
  await press('{ArrowRight}', '2026-04-11');
  await userEvent.keyboard('{Enter}');
  await waitFor(() =>
    expect(document.querySelector('td[aria-selected=true]')?.getAttribute('data-day')).toBe('2026-04-11'),
  );
  await expect(focusedDay()).toBe('2026-04-11');
});

export const SelectionKeepsDayButtonsMounted = keyboardStory(async ({ canvasElement }) => {
  const dayButtons = Array.from(canvasElement.querySelectorAll('button[data-day]'));
  const dayButton = (date: string) =>
    within(canvasElement.querySelector<HTMLTableCellElement>(`td[data-day="${date}"]`)!).getByRole(
      'button',
    );
  const expectSameDayButtons = () => {
    const currentButtons = canvasElement.querySelectorAll('button[data-day]');
    expect(currentButtons).toHaveLength(dayButtons.length);
    expect(dayButtons.every((button, index) => button === currentButtons[index])).toBe(true);
  };

  const clickedDay = dayButton('2026-03-11');
  await userEvent.click(clickedDay);
  await expect(dayButton('2026-03-11')).toHaveAttribute('data-selected-single', 'true');
  expectSameDayButtons();
  await expect(clickedDay).toHaveFocus();

  await press('{ArrowRight}', '2026-03-12');
  const keyboardDay = dayButton('2026-03-12');
  await userEvent.keyboard('{Enter}');
  await expect(dayButton('2026-03-12')).toHaveAttribute('data-selected-single', 'true');
  expectSameDayButtons();
  await expect(keyboardDay).toHaveFocus();
});

/** The horizontal centre of the day that holds the keyboard focus. */
const focusedX = () => {
  const box = document.activeElement!.getBoundingClientRect();
  return box.left + box.width / 2;
};

const rightToLeftStory = (play: Story['play']): Story => ({
  render: () => (
    <DirectionProvider direction="rtl">
      <div dir="rtl">
        <KeyboardCalendar />
      </div>
    </DirectionProvider>
  ),
  tags: ['!autodocs'],
  play,
});

/** Right to left: ArrowLeft moves to the next day, which sits on the left. */
export const KeyboardArrowLeftRightToLeft = rightToLeftStory(async () => {
  await tabIntoGrid();
  const before = focusedX();
  await press('{ArrowLeft}', '2026-03-11');
  await expect(focusedX()).toBeLessThan(before);
});

/** Right to left: ArrowRight moves to the previous day, which sits on the right. */
export const KeyboardArrowRightRightToLeft = rightToLeftStory(async () => {
  await tabIntoGrid();
  const before = focusedX();
  await press('{ArrowRight}', '2026-03-09');
  await expect(focusedX()).toBeGreaterThan(before);
});

/**
 * Right to left: Home goes to the start of the week on the right, End to its
 * end on the left, and PageDown and PageUp change the month.
 */
export const KeyboardHomeEndPagesRightToLeft = rightToLeftStory(async ({ canvasElement }) => {
  await tabIntoGrid();
  const tenth = focusedX();
  await press('{Home}', '2026-03-08');
  await expect(focusedX()).toBeGreaterThan(tenth);
  await press('{End}', '2026-03-14');
  await expect(focusedX()).toBeLessThan(tenth);
  await press('{PageDown}', '2026-04-14');
  await expect(within(canvasElement).getByText('April 2026')).toBeVisible();
  await press('{PageUp}', '2026-03-14');
});
