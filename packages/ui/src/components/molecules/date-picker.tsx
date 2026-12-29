'use client';

import { Button } from '@vendure-io/ui/components/atoms/button';
import { Calendar } from '@vendure-io/ui/components/atoms/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@vendure-io/ui/components/atoms/popover';
import { useFormatSettings } from '@vendure-io/ui/components/molecules/format-provider';
import {
  formatCalendarDate,
  formatDateLabel,
  parseCalendarDate,
} from '@vendure-io/ui/lib/date-value';
import { cn } from '@vendure-io/ui/lib/utils';
import { CalendarIcon, XIcon } from 'lucide-react';
import * as React from 'react';
import { fieldButton } from '../../lib/field-surface.ts';
import { useMessages } from '../../lib/format-messages.ts';

type CalendarProps = Omit<
  React.ComponentProps<typeof Calendar>,
  'mode' | 'selected' | 'onSelect' | 'disabled' | 'defaultMonth'
>;

interface DatePickerProps extends Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /**
   * Local calendar date (`YYYY-MM-DD`), never an instant. Pass `value` to
   * control the picker. Leave the prop out and it keeps its own state.
   */
  value?: string;
  /** Initial date when `value` is not passed. */
  defaultValue?: string;
  onValueChange?: (value: string | undefined) => void;
  min?: string;
  max?: string;
  /** @default `messages.datePicker.placeholder`, "Pick a date" */
  placeholder?: React.ReactNode;
  clearable?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  /** `sm` is 28px tall, for dense rows, like `Input size="sm"`. */
  size?: 'sm' | 'default';
  name?: string;
  id?: string;
  calendarProps?: CalendarProps;
  /** Accessible name of the clear button. @default `messages.datePicker.clear`, "Clear date" */
  clearLabel?: string;
}

/** Date-only picker whose value cannot shift when serialized across time zones. */
function DatePicker(allProps: DatePickerProps) {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    min,
    max,
    placeholder,
    clearable = true,
    disabled,
    invalid,
    size = 'default',
    name,
    id,
    calendarProps,
    clearLabel,
    className,
    ...props
  } = allProps;
  // Controlled when the `value` prop is passed, even as `undefined` (no value).
  const controlled = 'value' in allProps;
  const [open, setOpen] = React.useState(false);
  const [own, setOwn] = React.useState(defaultValue);
  const value = controlled ? valueProp : own;
  function commit(next: string | undefined) {
    if (!controlled) setOwn(next);
    onValueChange?.(next);
  }
  // The calendar popup is a dialog, named by its trigger.
  const generatedId = React.useId();
  const triggerId = id ?? generatedId;
  const { locale } = useFormatSettings();
  const t = useMessages('datePicker', { clear: clearLabel });
  const placeholderText = placeholder !== undefined ? placeholder : t.placeholder;
  const selected = parseCalendarDate(value);
  const minDate = parseCalendarDate(min);
  const maxDate = parseCalendarDate(max);
  const disabledMatchers = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
  ];

  return (
    <div
      data-slot="date-picker"
      data-size={size}
      // max-w-62 is the calendar: 7 cells of 2rem plus p-3. Pass max-w-none to fill the column.
      className={cn('flex min-w-0 max-w-62 items-center gap-1', className)}
      {...props}
    >
      {name ? <input type="hidden" name={name} value={value ?? ''} /> : null}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              id={triggerId}
              type="button"
              variant="ghost"
              disabled={disabled}
              aria-invalid={invalid || undefined}
              // Pickers sit in forms next to Inputs, so they take the field look.
              className={cn(fieldButton, size === 'sm' && 'h-7')}
            />
          }
        >
          <CalendarIcon />
          <span
            data-placeholder={selected ? undefined : ''}
            className={cn('truncate', !selected && 'text-faint-foreground')}
          >
            {selected ? formatDateLabel(selected, locale) : placeholderText}
          </span>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto min-w-(--anchor-width) p-0"
          align="start"
          aria-labelledby={triggerId}
        >
          <Calendar
            {...calendarProps}
            // In a popup wider than the grid, the month sits centred with even padding.
            className={cn('mx-auto', calendarProps?.className)}
            mode="single"
            // Always set: without `strictNullChecks`, an optional `required` matches no selection mode.
            required={calendarProps?.required}
            selected={selected}
            defaultMonth={selected ?? minDate}
            disabled={disabledMatchers}
            onSelect={(date: Date | undefined) => {
              commit(date ? formatCalendarDate(date) : undefined);
              if (date) setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {clearable && selected ? (
        <Button
          type="button"
          variant="ghost"
          size={size === 'sm' ? 'icon-xs' : 'icon-sm'}
          disabled={disabled}
          aria-label={t.clear}
          onClick={() => commit(undefined)}
        >
          <XIcon />
        </Button>
      ) : null}
    </div>
  );
}

export { DatePicker, type DatePickerProps };
