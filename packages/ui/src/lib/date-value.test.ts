import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { formatCalendarDate, parseCalendarDate, parseInstant } from './date-value.ts';

// Calendar dates are local, so run them in UTC and in zones on both sides of it.
describe.each(['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati'])(
  'calendar-date values in %s',
  (zone) => {
    const originalZone = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = zone;
    });
    afterAll(() => {
      if (originalZone === undefined) delete process.env.TZ;
      else process.env.TZ = originalZone;
    });

    test('round-trips without converting through UTC', () => {
      const parsed = parseCalendarDate('2026-07-09');
      expect(parsed).toBeDefined();
      expect(formatCalendarDate(parsed as Date)).toBe('2026-07-09');
    });

    test('rejects impossible and malformed dates', () => {
      expect(parseCalendarDate('2026-02-30')).toBeUndefined();
      expect(parseCalendarDate('09/07/2026')).toBeUndefined();
      expect(parseCalendarDate(undefined)).toBeUndefined();
    });

    test.each(['0001-01-01', '0099-12-31', '0100-01-01', '0999-06-15', '1900-01-01', '9999-12-31'])(
      'round-trips four-digit year %s with its leading zeroes',
      (value) => {
        expect(formatCalendarDate(parseCalendarDate(value) as Date)).toBe(value);
      },
    );

    test('keeps the parsed local calendar fields for early years', () => {
      const parsed = parseCalendarDate('0001-01-01') as Date;
      expect(parsed.getFullYear()).toBe(1);
      expect(parsed.getMonth()).toBe(0);
      expect(parsed.getDate()).toBe(1);
      expect(parsed.getHours()).toBe(0);
    });

    test('validates leap days by the proleptic Gregorian rule', () => {
      expect(formatCalendarDate(parseCalendarDate('0004-02-29') as Date)).toBe('0004-02-29');
      expect(formatCalendarDate(parseCalendarDate('0400-02-29') as Date)).toBe('0400-02-29');
      expect(formatCalendarDate(parseCalendarDate('2000-02-29') as Date)).toBe('2000-02-29');
      expect(parseCalendarDate('0001-02-29')).toBeUndefined();
      expect(parseCalendarDate('0100-02-29')).toBeUndefined();
      expect(parseCalendarDate('1900-02-29')).toBeUndefined();
      expect(parseCalendarDate('2026-02-29')).toBeUndefined();
    });

    test('rejects year zero and other malformed shapes', () => {
      expect(parseCalendarDate('0000-01-01')).toBeUndefined();
      expect(parseCalendarDate('0000-12-31')).toBeUndefined();
      expect(parseCalendarDate('1-01-01')).toBeUndefined();
      expect(parseCalendarDate('001-01-01')).toBeUndefined();
      expect(parseCalendarDate('10000-01-01')).toBeUndefined();
      expect(parseCalendarDate('-001-01-01')).toBeUndefined();
      expect(parseCalendarDate('0001-13-01')).toBeUndefined();
      expect(parseCalendarDate('0001-00-01')).toBeUndefined();
      expect(parseCalendarDate('0001-01-00')).toBeUndefined();
      expect(parseCalendarDate('0001-04-31')).toBeUndefined();
      expect(parseCalendarDate('')).toBeUndefined();
    });

    test('formats years below 1000 with four digits', () => {
      const early = new Date(2000, 0, 1);
      early.setFullYear(99, 11, 31);
      expect(formatCalendarDate(early)).toBe('0099-12-31');
    });

    test('keeps instant parsing separate', () => {
      expect(parseInstant('2026-07-09T12:30:00.000Z')?.toISOString()).toBe(
        '2026-07-09T12:30:00.000Z',
      );
      expect(parseInstant('not-a-date')).toBeUndefined();
    });
  },
);
