import { describe, expect, test } from 'bun:test';
import { type MultiSelectKeyState, multiSelectKeyAction } from './multi-select-keys.ts';

const base: MultiSelectKeyState = {
  key: 'a',
  inputEmpty: true,
  open: true,
  quiet: false,
  hasHighlight: true,
  stale: false,
  valueCount: 0,
  armed: null,
};
const action = (state: Partial<MultiSelectKeyState>) => multiSelectKeyAction({ ...base, ...state });

describe('Enter', () => {
  test('picks the highlighted result of the current search', () => {
    expect(action({ key: 'Enter', inputEmpty: false })).toEqual({ type: 'pass' });
  });

  test('does nothing while the highlight is hidden (empty search, after an open or a pick)', () => {
    expect(action({ key: 'Enter', quiet: true })).toEqual({ type: 'block' });
  });

  test('twice after a pick removes nothing', () => {
    const afterPick = { key: 'Enter', quiet: true, valueCount: 3 };
    expect(action(afterPick)).toEqual({ type: 'block' });
    expect(action(afterPick)).toEqual({ type: 'block' });
  });

  test('does nothing with no results, and keeps the list open', () => {
    expect(action({ key: 'Enter', inputEmpty: false, hasHighlight: false })).toEqual({
      type: 'block',
    });
  });

  test('does nothing while a new search loads', () => {
    expect(action({ key: 'Enter', inputEmpty: false, stale: true })).toEqual({ type: 'block' });
  });

  test('with the list closed, Base UI handles it', () => {
    expect(action({ key: 'Enter', open: false, quiet: true })).toEqual({ type: 'pass' });
  });
});

describe('arrow keys', () => {
  test('the first arrow shows the row Base UI holds instead of moving past it', () => {
    expect(action({ key: 'ArrowDown', quiet: true })).toEqual({ type: 'reveal' });
    expect(action({ key: 'ArrowUp', quiet: true })).toEqual({ type: 'reveal' });
  });

  test('once the highlight shows, Base UI moves it', () => {
    expect(action({ key: 'ArrowDown' })).toEqual({ type: 'pass' });
  });

  test('with no held row, Base UI moves the highlight', () => {
    expect(action({ key: 'ArrowDown', quiet: true, hasHighlight: false })).toEqual({
      type: 'pass',
    });
  });
});

describe('Backspace in an empty search', () => {
  test('the first press marks the last value', () => {
    expect(action({ key: 'Backspace', valueCount: 5 })).toEqual({ type: 'arm', index: 4 });
  });

  test('the second press removes it', () => {
    expect(action({ key: 'Backspace', valueCount: 5, armed: 4 })).toEqual({
      type: 'remove',
      index: 4,
    });
  });

  test('with typed text, it deletes a character', () => {
    expect(action({ key: 'Backspace', inputEmpty: false, valueCount: 5 })).toEqual({
      type: 'pass',
    });
  });

  test('with nothing picked, Base UI handles it', () => {
    expect(action({ key: 'Backspace' })).toEqual({ type: 'pass' });
  });

  test('works with the list closed', () => {
    expect(action({ key: 'Backspace', open: false, valueCount: 2 })).toEqual({
      type: 'arm',
      index: 1,
    });
  });
});

describe('other keys', () => {
  test('Escape with the list closed keeps the values and drops the mark', () => {
    expect(action({ key: 'Escape', open: false, valueCount: 3, armed: 2 })).toEqual({
      type: 'escape',
    });
  });

  test('Escape with the list open closes it (Base UI)', () => {
    expect(action({ key: 'Escape' })).toEqual({ type: 'pass' });
  });

  test('typing drops the mark', () => {
    expect(action({ key: 'a', valueCount: 3, armed: 2 })).toEqual({ type: 'disarm' });
  });

  test('Shift keeps the mark', () => {
    expect(action({ key: 'Shift', valueCount: 3, armed: 2 })).toEqual({ type: 'pass' });
  });
});
