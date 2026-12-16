import { describe, expect, test } from 'bun:test';
import { Input } from '@vendure-io/ui/components/atoms/input';
import { InputGroup, InputGroupInput } from '@vendure-io/ui/components/atoms/input-group';
import { renderToStaticMarkup } from 'react-dom/server';
import { slotTag, slotTokens } from '../../test/slot-tokens';

const noSpinButtons = [
  '[appearance:textfield]',
  '[&::-webkit-inner-spin-button]:appearance-none',
  '[&::-webkit-outer-spin-button]:appearance-none',
];

describe('number Input', () => {
  test('hides the browser arrows', () => {
    expect(slotTokens(renderToStaticMarkup(<Input type="number" />), 'input')).toEqual(
      expect.arrayContaining(noSpinButtons),
    );
  });

  test('hides them inside an InputGroup and next to a className', () => {
    const html = renderToStaticMarkup(
      <InputGroup>
        <InputGroupInput type="number" className="text-right" />
      </InputGroup>,
    );
    expect(slotTokens(html, 'input-group-control')).toEqual(expect.arrayContaining([...noSpinButtons, 'text-right']));
  });

  test('stays a native number input with its limits', () => {
    const tag = slotTag(renderToStaticMarkup(<Input type="number" min={0} max={500} step={5} />), 'input');
    for (const attribute of ['type="number"', 'min="0"', 'max="500"', 'step="5"']) expect(tag).toContain(attribute);
  });

  test('other types keep their native appearance', () => {
    for (const type of [undefined, 'text', 'search', 'date', 'file']) {
      const tokens = slotTokens(renderToStaticMarkup(<Input type={type} />), 'input');
      expect({ type, found: tokens.filter((token) => noSpinButtons.includes(token)) }).toEqual({ type, found: [] });
    }
  });
});
