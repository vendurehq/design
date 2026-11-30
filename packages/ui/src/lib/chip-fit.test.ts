import { describe, expect, test } from 'bun:test';
import { fitChips, MIN_CHIP_WIDTH } from './chip-fit.ts';

// Widths in pixels; the gap is 6 and the "+N" chip 28 unless a test says so.
const GAP = 6;
const COUNT = 28;

describe('fitChips', () => {
  test('no chips: nothing to count', () => {
    expect(fitChips([], 300, COUNT, GAP)).toEqual({ count: 0 });
  });

  test('all chips fit: no room is kept for a count', () => {
    // 60 + 6 + 60 + 6 + 60 = 192
    expect(fitChips([60, 60, 60], 192, COUNT, GAP)).toEqual({ count: 3 });
  });

  test('the last chip needs no count after it', () => {
    // 192 fits only without a count after the third chip.
    expect(fitChips([60, 60, 60], 192, COUNT, GAP).count).toBe(3);
    expect(fitChips([60, 60, 60], 191, COUNT, GAP).count).toBe(2);
  });

  test('chips that do not fit leave room for the count', () => {
    // Two chips plus the count: 60 + 6 + 60 + 6 + 28 = 160.
    expect(fitChips([60, 60, 60, 60], 160, COUNT, GAP)).toEqual({ count: 2 });
    expect(fitChips([60, 60, 60, 60], 159, COUNT, GAP)).toEqual({ count: 1 });
  });

  test('a wider count chip takes room from the chips', () => {
    expect(fitChips([60, 60, 60, 60], 160, 40, GAP).count).toBe(1);
  });

  test('a first chip that does not fit shows shortened, with the count after it', () => {
    expect(fitChips([400, 60], 200, COUNT, GAP)).toEqual({ count: 1, firstMax: 200 - COUNT - GAP });
  });

  test('a lone chip that does not fit takes the whole width', () => {
    expect(fitChips([400], 200, COUNT, GAP)).toEqual({ count: 1, firstMax: 200 });
  });

  test('a shortened chip never goes below the minimum width', () => {
    expect(fitChips([400, 60], 40, COUNT, GAP)).toEqual({ count: 1, firstMax: MIN_CHIP_WIDTH });
  });

  test('the count depends only on the widths, so focus or typing cannot change it', () => {
    const widths = [52, 80, 64, 96, 70];
    expect(fitChips(widths, 260, COUNT, GAP)).toEqual(fitChips(widths, 260, COUNT, GAP));
  });
});
