import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from 'storybook/test';
import {
  Combobox,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from '../src/components/atoms/combobox.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../src/components/atoms/select.tsx';
import { DatePicker } from '../src/components/molecules/date-picker.tsx';
import { DateRangePicker } from '../src/components/molecules/date-range-picker.tsx';
import { DateTimePicker } from '../src/components/molecules/date-time-picker.tsx';
import { contrast, paint } from './contrast.ts';

const surfaces = ['bg-background', 'bg-surface', 'bg-card', 'bg-popover'];

const meta = {
  title: 'Atoms/Forms/PickerPrompt',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * An empty picker shows its prompt in the muted text color, so the prompt reads
 * on every surface in both themes. The play function measures it.
 */
export const Contrast: Story = {
  globals: { theme: 'light' },
  render: () => (
    <div className="grid grid-cols-4">
      {surfaces.map((surface) => (
        <div key={surface} data-surface={surface} className={`${surface} flex flex-col gap-3 p-4`}>
          <p className="text-muted-foreground text-xs">{surface}</p>
          <DatePicker />
          <DateRangePicker />
          <DateTimePicker />
          <Select items={[{ value: 'eur', label: 'Euro' }]}>
            <SelectTrigger aria-label={`Currency on ${surface}`} className="w-full">
              <SelectValue placeholder="Choose a currency" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="eur">Euro</SelectItem>
            </SelectContent>
          </Select>
          <Combobox items={['Austria']}>
            <ComboboxTrigger aria-label={`Country on ${surface}`} className="w-full">
              <ComboboxValue placeholder="Choose a country" />
            </ComboboxTrigger>
            <ComboboxContent>
              <ComboboxList>
                {(country: string) => (
                  <ComboboxItem key={country} value={country}>
                    {country}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const prompts = [
      'Pick a date',
      'Pick a date range',
      'Pick a date and time',
      'Choose a currency',
      'Choose a country',
    ];
    // The fills from the page down to the element, then its text color.
    const ratio = (element: Element) => {
      const fills: string[] = [];
      for (let node: Element | null = element; node; node = node.parentElement) {
        fills.unshift(getComputedStyle(node).backgroundColor);
      }
      return contrast(paint([...fills, getComputedStyle(element).color]), paint(fills));
    };

    const root = document.documentElement;
    const startsDark = root.classList.contains('dark');
    const tooFaint: string[] = [];
    try {
      for (const theme of ['light', 'dark']) {
        root.classList.toggle('dark', theme === 'dark');
        // The fields have color transitions, so read them once these finish.
        await Promise.all(document.getAnimations().map((animation) => animation.finished));
        for (const surface of canvasElement.querySelectorAll<HTMLElement>('[data-surface]')) {
          for (const prompt of prompts) {
            const value = ratio(within(surface).getByText(prompt));
            if (value < 4.5) {
              tooFaint.push(`${theme} ${surface.dataset.surface} "${prompt}" ${value.toFixed(2)}`);
            }
          }
        }
      }
    } finally {
      root.classList.toggle('dark', startsDark);
    }
    await expect(tooFaint.join('\n')).toBe('');
  },
};
