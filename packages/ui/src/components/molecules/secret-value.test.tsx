import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { slotTokens } from '../../test/slot-tokens.ts';
import { IdChip } from './id-chip.tsx';
import { chipIconButtonClass } from './id-chip-chrome.tsx';
import { SecretValue } from './secret-value.tsx';

const html = (node: React.ReactElement) => renderToStaticMarkup(node);

describe('SecretValue', () => {
  const loadValue = async () => 'postgres://user:secret@db.internal/shop';

  test('renders a fixed mask at rest, not a prefix or suffix', () => {
    const markup = html(<SecretValue loadValue={loadValue} />);

    expect(markup).toContain('data-slot="secret-value"');
    expect(markup).toContain('••••••••');
    expect(markup).toContain('data-state="hidden"');
    expect(markup).not.toContain('postgres');
  });

  test('names the hidden value and offers a reveal button and copy', () => {
    const markup = html(<SecretValue loadValue={loadValue} />);

    expect(markup).toContain('<span class="sr-only">Hidden value</span>');
    expect(markup).toContain('aria-label="Show value"');
    expect(markup).toContain('aria-label="Copy value"');
  });

  test('labels are configurable for host i18n', () => {
    const markup = html(
      <SecretValue
        loadValue={loadValue}
        hiddenLabel="Verborgen"
        showLabel="Anzeigen"
        copyLabel="Kopieren"
      />,
    );

    expect(markup).toContain('Verborgen');
    expect(markup).toContain('aria-label="Anzeigen"');
    expect(markup).toContain('aria-label="Kopieren"');
  });

  test('copy can be turned off; reveal stays', () => {
    const markup = html(<SecretValue loadValue={loadValue} copyable={false} />);

    expect(markup).not.toContain('data-slot="copy-button"');
    expect(markup).toContain('data-slot="secret-value-reveal"');
  });

  test('the buttons lead and the mask follows, so the chip opens towards its end', () => {
    const markup = html(<SecretValue loadValue={loadValue} />);
    const reveal = markup.indexOf('data-slot="secret-value-reveal"');
    const copy = markup.indexOf('data-slot="copy-button"');
    const mask = markup.indexOf('data-slot="secret-value-mask"');

    expect(reveal).toBeGreaterThan(-1);
    expect(reveal).toBeLessThan(copy);
    expect(copy).toBeLessThan(mask);
  });

  test('the mask reads left to right and is hidden from screen readers', () => {
    const markup = html(<SecretValue loadValue={loadValue} />);

    expect(markup).toMatch(
      /<code[^>]*data-slot="secret-value-mask"[^>]*dir="ltr"[^>]*aria-hidden="true"/,
    );
  });

  test('at rest nothing is laid over the row: no value layer, no scrolling value', () => {
    const markup = html(<SecretValue loadValue={loadValue} />);

    expect(markup).not.toContain('data-slot="secret-value-layer"');
    expect(markup).not.toContain('data-scrolls');
  });

  test('the eye is the animated reveal icon, not a spinner', () => {
    const markup = html(<SecretValue loadValue={loadValue} />);

    expect(markup).toContain('data-slot="secret-value-eye"');
    expect(markup).toContain('data-lids="open"');
    expect(markup).not.toContain('data-slot="spinner"');
  });

  test('never puts a value in a title', () => {
    expect(html(<SecretValue loadValue={loadValue} />)).not.toContain('title=');
  });

  test('its buttons and the IdChip copy button share one look: 13px icon at 55%, 6px end', () => {
    const shared = chipIconButtonClass.split(' ');
    const buttons = [
      slotTokens(html(<IdChip value="9f2c4e1a" />), 'copy-button'),
      slotTokens(html(<SecretValue loadValue={loadValue} />), 'copy-button'),
      slotTokens(html(<SecretValue loadValue={loadValue} />), 'secret-value-reveal'),
    ];
    for (const button of buttons) expect(button).toEqual(expect.arrayContaining(shared));
    expect(slotTokens(html(<SecretValue loadValue={loadValue} />), 'secret-value')).toContain(
      'pe-1.5',
    );
  });
});
